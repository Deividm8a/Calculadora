import numpy as np
import matplotlib.pyplot as plt
from itertools import combinations

def resolver_metodo_grafico(coef_obj, restricciones):
    fig, ax = plt.subplots(figsize=(7, 7))

    x = np.linspace(0, 200, 400)

    vertices = []

    # ---------------------------
    # DIBUJAR RESTRICCIONES
    # ---------------------------
    for r in restricciones:
        a1, a2, signo, b = r

        if a2 != 0:
            y = (b - a1 * x) / a2
            ax.plot(x, y, label=f"{a1}x + {a2}y {signo} {b}")
        else:
            x_line = b / a1
            ax.axvline(x_line, label=f"{a1}x {signo} {b}")

    # ---------------------------
    # INTERSECCIONES ENTRE RESTRICCIONES
    # ---------------------------
    for r1, r2 in combinations(restricciones, 2):
        a1, b1, s1, c1 = r1
        a2, b2, s2, c2 = r2

        A = np.array([[a1, b1], [a2, b2]])
        B = np.array([c1, c2])

        try:
            punto = np.linalg.solve(A, B)
            x_int, y_int = punto
            if x_int >= 0 and y_int >= 0:
                vertices.append([x_int, y_int])
        except:
            pass

    # ---------------------------
    # INTERSECCIONES CON EJES
    # ---------------------------
    vertices.append([0, 0])

    for a1, a2, signo, b in restricciones:
        if a1 != 0:
            x_int = b / a1
            if x_int >= 0:
                vertices.append([x_int, 0])
        if a2 != 0:
            y_int = b / a2
            if y_int >= 0:
                vertices.append([0, y_int])

    # ---------------------------
    # FILTRAR PUNTOS FACTIBLES
    # ---------------------------
    puntos_validos = []
    for vx, vy in vertices:
        valido = True
        for a1, a2, signo, b in restricciones:
            if signo == "<=" and not (a1*vx + a2*vy <= b + 1e-6):
                valido = False
            if signo == ">=" and not (a1*vx + a2*vy >= b - 1e-6):
                valido = False
        if valido:
            puntos_validos.append([vx, vy])

    if len(puntos_validos) == 0:
        fig.savefig("grafico.png")
        plt.close(fig)
        return {
            "vertices": [],
            "optimo": None,
            "valor_optimo": None,
            "tipo": "Sin solución",
            "grafico": None
        }

    puntos_validos = np.array(puntos_validos)

    # ---------------------------
    # CALCULAR Z EN CADA VÉRTICE
    # ---------------------------
    c1, c2 = coef_obj
    valores = [c1*x + c2*y for x, y in puntos_validos]

    # ---------------------------
    # PUNTO ÓPTIMO
    # ---------------------------
    maximo = max(valores)
    idx = valores.index(maximo)
    optimo = puntos_validos[idx]

    # ---------------------------
    # TIPO DE SOLUCIÓN
    # ---------------------------
    tipo = "Óptima única"
    if valores.count(maximo) > 1:
        tipo = "Múltiples soluciones óptimas"

    # ---------------------------
    # DIBUJAR REGIÓN FACTIBLE
    # ---------------------------
    hull = puntos_validos[np.argsort(np.arctan2(puntos_validos[:,1], puntos_validos[:,0]))]
    ax.fill(hull[:,0], hull[:,1], color="lightgreen", alpha=0.4)

    # ---------------------------
    # MARCAR PUNTO ÓPTIMO
    # ---------------------------
    ax.scatter(optimo[0], optimo[1], color="red", s=80, label="Óptimo")

    ax.set_xlim(0, max(puntos_validos[:,0]) + 10)
    ax.set_ylim(0, max(puntos_validos[:,1]) + 10)

    ax.legend()
    ax.grid(True)

    # ---------------------------
    # GUARDAR GRÁFICO
    # ---------------------------
    fig.savefig("grafico.png")
    plt.close(fig)

    # ---------------------------
    # DEVOLVER RESULTADOS
    # ---------------------------
    return {
        "vertices": puntos_validos.tolist(),
        "z": valores,
        "optimo": optimo.tolist(),
        "valor_optimo": maximo,
        "tipo": tipo
    }
