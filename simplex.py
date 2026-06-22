import numpy as np

def expandir_problema(coef_obj, restricciones, permitir_neg):
    """
    Expande el problema original para manejar variables que pueden ser negativas.
    Si permitir_neg[i] es True, la variable Xi se representa como Xi⁺ - Xi⁻.
    Devuelve A_exp (m x n_exp), b (m,), c_exp (n_exp,).
    """
    n = len(coef_obj)
    m = len(restricciones)

    A_exp = []
    b = []
    for r in restricciones:
        *a, signo, bi = r
        if signo != "<=":
            raise ValueError("Solo se soportan restricciones <= en esta versión.")
        fila = []
        for i in range(n):
            ai = a[i]
            if permitir_neg[i]:
                fila.append(ai)   # X+
                fila.append(-ai)  # X-
            else:
                fila.append(ai)
        A_exp.append(fila)
        b.append(bi)

    c_exp = []
    for i in range(n):
        ci = coef_obj[i]
        if permitir_neg[i]:
            c_exp.append(ci)   # coef para X+
            c_exp.append(-ci)  # coef para X-
        else:
            c_exp.append(ci)

    return np.array(A_exp, dtype=float), np.array(b, dtype=float), np.array(c_exp, dtype=float)


def simplex(coef_obj, restricciones, permitir_neg, tol=1e-9, max_iters=5000):

    # Validaciones básicas
    if len(coef_obj) != len(permitir_neg):
        raise ValueError("La longitud de coef_obj y permitir_neg debe coincidir.")

    # Expandir problema (variables negativas -> dos columnas)
    A, b, c = expandir_problema(coef_obj, restricciones, permitir_neg)

    m, n_exp = A.shape  # m restricciones, n_exp columnas expandidas

    # Construir nombres de columnas (variables expandidas)
    col_names = []
    for i, neg in enumerate(permitir_neg, start=1):
        if neg:
            col_names.append(f"X{i}⁺")
            col_names.append(f"X{i}⁻")
        else:
            col_names.append(f"X{i}")
    # variables de holgura s1..sm
    for j in range(1, m + 1):
        col_names.append(f"s{j}")
    # RHS
    col_names.append("b")

    # Comprobación rápida de factibilidad inicial: si algún b < 0, sin Fase I no lo manejamos
    infactible = False
    if np.any(b < -tol):
        infactible = True
        return {
            "tipo": "Sin solución factible",
            "iteraciones": [],
            "pivotes": [],
            "optimo": None,
            "valor_optimo": None,
            "column_names": col_names,
            "degenerada": False,
            "multiple_optima": False,
            "no_acotada": False,
            "infactible": True,
            "ciclica": False
        }

    # Construir tableau inicial: [A | I | b]
    I = np.eye(m)
    tableau = np.hstack([A, I, b.reshape(-1, 1)])

    # fila z (última fila): [-c | 0..0 | 0]
    z_row = np.hstack([-c, np.zeros(m + 1)])
    tableau = np.vstack([tableau, z_row])

    iteraciones = []
    pivotes = []

    # Guardar la primera iteración (estado inicial)
    iteraciones.append(tableau.copy())

    # Variables para detecciones
    no_acotada = False
    ciclica = False

    # Simplex iterativo (maximización)
    while True:
        # límite de iteraciones para evitar ciclaje infinito
        if len(iteraciones) > max_iters:
            ciclica = True
            break

        last_row = tableau[-1, :-1]
        # criterio de optimalidad: todos >= 0
        if np.all(last_row >= -tol):
            break

        # columna entrante: más negativo en la fila z
        col = int(np.argmin(last_row))

        # razón mínima (RHS / coef en columna)
        ratios = []
        for i in range(m):
            coef = tableau[i, col]
            if coef > tol:
                ratios.append(tableau[i, -1] / coef)
            else:
                ratios.append(np.inf)

        if all(r == np.inf for r in ratios):
            # problema no acotado (no hay razón finita)
            no_acotada = True
            break

        row = int(np.argmin(ratios))
        pivotes.append((row, col))

        # pivoteo (normalización de fila y eliminación)
        pivote = tableau[row, col]
        tableau[row, :] = tableau[row, :] / pivote

        for i in range(m + 1):
            if i != row:
                tableau[i, :] = tableau[i, :] - tableau[i, col] * tableau[row, :]

        # guardar iteración
        iteraciones.append(tableau.copy())

    # Si detectamos no acotada o ciclica, preparamos la salida correspondiente
    if no_acotada:
        iteraciones_nativas = []
        for tab in iteraciones:
            iteraciones_nativas.append([[float(cell) for cell in row] for row in tab.tolist()])
        pivotes_nativos = [(int(r), int(c)) for (r, c) in pivotes]

        return {
            "tipo": "No acotada",
            "iteraciones": iteraciones_nativas,
            "pivotes": pivotes_nativos,
            "optimo": None,
            "valor_optimo": None,
            "column_names": col_names,
            "degenerada": False,
            "multiple_optima": False,
            "no_acotada": True,
            "infactible": False,
            "ciclica": False
        }

    if ciclica:
        iteraciones_nativas = []
        for tab in iteraciones:
            iteraciones_nativas.append([[float(cell) for cell in row] for row in tab.tolist()])
        pivotes_nativos = [(int(r), int(c)) for (r, c) in pivotes]

        return {
            "tipo": "Cíclica",
            "iteraciones": iteraciones_nativas,
            "pivotes": pivotes_nativos,
            "optimo": None,
            "valor_optimo": None,
            "column_names": col_names,
            "degenerada": False,
            "multiple_optima": False,
            "no_acotada": False,
            "infactible": False,
            "ciclica": True
        }

    # Extraer solución básica para las columnas de variables expandidas
    x_exp = np.zeros(n_exp, dtype=float)
    basic_cols = []
    for j in range(n_exp):
        col_vec = tableau[:, j]
        col_body = col_vec[:-1]
        ones = np.isclose(col_body, 1.0, atol=tol)
        zeros = np.isclose(col_body, 0.0, atol=tol)
        if ones.sum() == 1 and np.all(zeros | ones):
            fila = int(np.where(ones)[0][0])
            x_exp[j] = float(tableau[fila, -1])
            basic_cols.append(j)
        else:
            x_exp[j] = 0.0

    # Reconstruir variables originales (convertir a floats nativos)
    x_orig = []
    idx = 0
    for neg in permitir_neg:
        if neg:
            x_plus = float(x_exp[idx])
            x_minus = float(x_exp[idx + 1])
            x_orig.append(x_plus - x_minus)
            idx += 2
        else:
            x_orig.append(float(x_exp[idx]))
            idx += 1

    valor_optimo = float(tableau[-1, -1])

    # Detectar degeneración: si alguna variable básica tiene valor 0
    degenerada = False
    for j in basic_cols:
        col_vec = tableau[:, j]
        col_body = col_vec[:-1]
        ones = np.isclose(col_body, 1.0, atol=tol)
        if ones.sum() == 1:
            fila = int(np.where(ones)[0][0])
            val = tableau[fila, -1]
            if abs(val) <= tol:
                degenerada = True
                break

    # Detectar múltiples óptimos: columna no básica (entre variables expandidas) con reduced cost ~ 0
    multiple_optima = False
    last_row = tableau[-1, :-1]
    for j in range(n_exp):
        if j not in basic_cols and abs(last_row[j]) <= tol:
            multiple_optima = True
            break

    # Convertir iteraciones a listas de floats nativos
    iteraciones_nativas = []
    for tab in iteraciones:
        iteraciones_nativas.append([[float(cell) for cell in row] for row in tab.tolist()])

    pivotes_nativos = [(int(r), int(c)) for (r, c) in pivotes]

    # Determinar tipo final
    tipo = "Óptima única"
    if multiple_optima:
        tipo = "Múltiples óptimos"
    if degenerada and tipo == "Óptima única":
        tipo = "Óptima degenerada"

    return {
        "tipo": tipo,
        "iteraciones": iteraciones_nativas,
        "pivotes": pivotes_nativos,
        "optimo": [float(x) for x in x_orig],
        "valor_optimo": valor_optimo,
        "column_names": col_names,
        "degenerada": bool(degenerada),
        "multiple_optima": bool(multiple_optima),
        "no_acotada": bool(no_acotada),
        "infactible": bool(infactible),
        "ciclica": bool(ciclica)
    }
