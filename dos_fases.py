import numpy as np


# ============================================================
# MÉTODO DE LAS DOS FASES
# ============================================================
def dos_fases(coef_obj, restricciones, tipo="min", tol=1e-9, max_iters=200):
    """
    Resuelve un problema de Programación Lineal con el Método de las Dos Fases.

    Soporta restricciones "<=", ">=" y "=" (a diferencia de `simplex()`, que
    solo admite "<="), agregando variables de holgura, exceso y artificiales
    según corresponda.

    Parámetros
    ----------
    coef_obj : list[float]     Coeficientes de la función objetivo (n variables).
    restricciones : list       Cada restricción es [a1, ..., an, signo, b]
                                con signo ∈ {"<=", ">=", "="}.
    tipo : str                 "min" o "max".

    Retorna un diccionario serializable con toda la información necesaria
    para reconstruir la Fase 1 y la Fase 2 en el frontend (tablas, pivotes,
    variables básicas por iteración, y el resultado final).
    """
    n = len(coef_obj)
    m = len(restricciones)

    # --- Normalizar: aseguramos b >= 0 en cada fila ---
    filas = []
    for r in restricciones:
        *a, signo, b = r
        a = [float(x) for x in a]
        b = float(b)
        if b < 0:
            a = [-x for x in a]
            b = -b
            if signo == "<=":
                signo = ">="
            elif signo == ">=":
                signo = "<="
        filas.append((a, signo, b))

    # --- Contar variables adicionales necesarias ---
    n_slack = sum(1 for _, s, _ in filas if s == "<=")
    n_surplus = sum(1 for _, s, _ in filas if s == ">=")
    n_artificial = sum(1 for _, s, _ in filas if s in (">=", "="))
    n_total = n + n_slack + n_surplus + n_artificial

    A = np.zeros((m, n_total))
    b_vec = np.zeros(m)
    basis = [None] * m

    # --- Construir matriz A y asignar base inicial ---
    si, ei, ai = n, n + n_slack, n + n_slack + n_surplus
    for i, (a, s, b) in enumerate(filas):
        A[i, :n] = a
        b_vec[i] = b
        if s == "<=":
            A[i, si] = 1
            basis[i] = si
            si += 1
        elif s == ">=":
            A[i, ei] = -1
            ei += 1
            A[i, ai] = 1
            basis[i] = ai
            ai += 1
        else:  # "="
            A[i, ai] = 1
            basis[i] = ai
            ai += 1

    # --- Nombres de columnas (segunda pasada, en el orden correcto) ---
    nombres = [None] * n_total
    for i in range(n):
        nombres[i] = f"X{i+1}"
    si, ei, ai = n, n + n_slack, n + n_slack + n_surplus
    for (a, s, b) in filas:
        if s == "<=":
            nombres[si] = f"S{si - n + 1}"
            si += 1
        elif s == ">=":
            nombres[ei] = f"E{ei - (n + n_slack) + 1}"
            ei += 1
            nombres[ai] = f"A{ai - (n + n_slack + n_surplus) + 1}"
            ai += 1
        else:
            nombres[ai] = f"A{ai - (n + n_slack + n_surplus) + 1}"
            ai += 1

    # --- Vectores de costo ---
    cost1 = np.zeros(n_total)
    cost1[n + n_slack + n_surplus:] = 1.0  # Fase 1: minimizar suma de artificiales

    signo_max = -1.0 if tipo == "max" else 1.0
    cost2 = np.zeros(n_total)
    cost2[:n] = np.array(coef_obj, dtype=float) * signo_max  # Fase 2: objetivo real

    tiene_fase1 = n_artificial > 0

    def obj_row_inicial(cost, tableau, basis_):
        """Construye la fila de objetivo en forma canónica (costos reducidos)."""
        nt = len(cost)
        row = np.zeros(nt + 1)
        row[:nt] = cost
        for i in range(m):
            if cost[basis_[i]] != 0:
                row = row - cost[basis_[i]] * tableau[i]
        return row

    def correr_simplex(tableau, obj_row, basis_, nombres_):
        """Itera el método Simplex (convención de minimización) sobre un tableau."""
        iteraciones = [tableau.copy()]
        filas_objetivo = [obj_row.copy()]          # <-- NUEVO
        bases_iter = [[nombres_[b] for b in basis_]]
        pivotes = []
        no_acotada = False
        while True:
            if len(iteraciones) > max_iters:
                break
            cand = obj_row[:-1]
            if np.all(cand >= -tol):
                break  # óptimo alcanzado

            col = int(np.argmin(cand))

            ratios = []
            for i in range(m):
                coef = tableau[i, col]
                ratios.append(tableau[i, -1] / coef if coef > tol else np.inf)

            if all(r == np.inf for r in ratios):
                no_acotada = True
                break

            row = int(np.argmin(ratios))
            pivotes.append((row, col))

            piv = tableau[row, col]
            tableau[row, :] = tableau[row, :] / piv
            for i in range(m):
                if i != row:
                    tableau[i, :] = tableau[i, :] - tableau[i, col] * tableau[row, :]
            obj_row -= obj_row[col] * tableau[row, :]

            basis_[row] = col
            iteraciones.append(tableau.copy())
            filas_objetivo.append(obj_row.copy())   # <-- NUEVO
            bases_iter.append([nombres_[b] for b in basis_])

        return iteraciones, filas_objetivo, bases_iter, pivotes, no_acotada

    tableau = np.hstack([A, b_vec.reshape(-1, 1)])

    resultado = {
        "tipo": tipo,
        "n": n,
        "column_names_fase1": nombres + ["b"],
        "column_names_fase2": None,
        "fase1_iteraciones": [], "fase1_pivotes": [], "fase1_bases": [],
        "fase1_filas_objetivo": [],                                        # <-- NUEVO
        "fase2_iteraciones": [], "fase2_pivotes": [], "fase2_bases": [],
        "fase2_filas_objetivo": [],                                        # <-- NUEVO
        "w_optimo": 0.0,
        "infactible": False,
        "no_acotada": False,
        "degenerada": False,
        "multiple_optima": False,
        "optimo": None,
        "valor_optimo": None,
        "tiene_fase1": tiene_fase1
    }

    # ============================
    # FASE 1
    # ============================
    if tiene_fase1:
        obj_row1 = obj_row_inicial(cost1, tableau, basis)
        it1, of1, bs1, pv1, _ = correr_simplex(tableau, obj_row1, basis, nombres)
        w_optimo = float(-obj_row1[-1])          

        resultado.update({
            "fase1_iteraciones": it1,
            "fase1_filas_objetivo": of1,
            "fase1_pivotes": pv1,
            "fase1_bases": bs1,
            "w_optimo": w_optimo
        })

        # Si W > 0 al terminar la Fase 1, el problema original es infactible
        if w_optimo > 1e-6:
            resultado["infactible"] = True
            return _finalizar_dos_fases(resultado)

        # Si alguna artificial degenerada (valor 0) sigue en la base, la sacamos
        art_cols = set(range(n + n_slack + n_surplus, n_total))
        for i in range(m):
            if basis[i] in art_cols:
                for j in range(n + n_slack + n_surplus):
                    if abs(tableau[i, j]) > tol:
                        piv = tableau[i, j]
                        tableau[i, :] /= piv
                        for k in range(m):
                            if k != i:
                                tableau[k, :] -= tableau[k, j] * tableau[i, :]
                        basis[i] = j
                        break

        # Eliminamos las columnas de variables artificiales para la Fase 2
        keep = list(range(n + n_slack + n_surplus)) + [n_total]
        tableau2 = tableau[:, keep]
        nombres2 = nombres[:n + n_slack + n_surplus]
        cost2b = cost2[:n + n_slack + n_surplus]
    else:
        tableau2 = tableau
        nombres2 = nombres
        cost2b = cost2

    # ============================
    # FASE 2
    # ============================
    resultado["column_names_fase2"] = nombres2 + ["b"]
    obj_row2 = obj_row_inicial(cost2b, tableau2, basis)
    it2, of2, bs2, pv2, no_acot = correr_simplex(tableau2, obj_row2, basis, nombres2)   

    resultado.update({
        "fase2_iteraciones": it2,
        "fase2_filas_objetivo": of2,      
        "fase2_pivotes": pv2,
        "fase2_bases": bs2,
        "no_acotada": no_acot
    })

    if no_acot:
        return _finalizar_dos_fases(resultado)

    # --- Extraer solución ---
    x = np.zeros(n)
    for i in range(m):
        if basis[i] < n:
            x[basis[i]] = tableau2[i, -1]

    # --- Degeneración: alguna variable básica vale 0 ---
    for i in range(m):
        if abs(tableau2[i, -1]) <= tol:
            resultado["degenerada"] = True
            break

    # --- Múltiples óptimos: variable no básica con costo reducido ~ 0 ---
    n_total2 = len(cost2b)
    for j in range(n_total2):
        if j not in basis and abs(obj_row2[j]) <= tol:
            resultado["multiple_optima"] = True
            break

    z_val = float(np.dot(coef_obj, x))  # se recalcula directo para evitar errores de signo
    resultado["optimo"] = [float(v) for v in x]
    resultado["valor_optimo"] = z_val

    return _finalizar_dos_fases(resultado)


def _finalizar_dos_fases(resultado):
    """Determina el texto de 'tipo_solucion' final según las banderas detectadas."""
    if resultado["infactible"]:
        resultado["tipo_solucion"] = "Sin solución factible"
    elif resultado["no_acotada"]:
        resultado["tipo_solucion"] = "No acotada"
    elif resultado["multiple_optima"]:
        resultado["tipo_solucion"] = "Múltiples óptimos"
    elif resultado["degenerada"]:
        resultado["tipo_solucion"] = "Óptima degenerada"
    else:
        resultado["tipo_solucion"] = "Óptima única"
    return resultado