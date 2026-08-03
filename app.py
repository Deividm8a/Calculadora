from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from simplex import simplex
from dos_fases import dos_fases
import io
import base64
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np

app = Flask(__name__)
CORS(app)

# ============================
# ENDPOINT: MÉTODO GRÁFICO (CORREGIDO)
# ============================
@app.route("/resolver_grafico", methods=["POST"])
def resolver_grafico():
    try:
        datos = request.json
        c1, c2 = datos["coef_obj"]
        restricciones = datos["restricciones"]

        # Generar puntos para dibujar las rectas
        x_vals = np.linspace(0, 100, 500)
        
        fig, ax = plt.subplots(figsize=(10, 8))
        
        # Dibujar cada restricción como una línea
        for a1, a2, signo, b in restricciones:
            if abs(a2) > 1e-9:
                # y = (b - a1*x) / a2
                y_vals = (b - a1 * x_vals) / a2
                ax.plot(x_vals, y_vals, label=f"{a1}X + {a2}Y {signo} {b}", linewidth=2)
            else:
                # Línea vertical: x = b/a1
                x_line = b / a1
                ax.axvline(x=x_line, label=f"{a1}X {signo} {b}", linewidth=2)

        # Encontrar todos los puntos de intersección
        puntos = [(0, 0)]
        
        for a1, a2, signo, b in restricciones:
            if a1 != 0:
                puntos.append((b / a1, 0))
            if a2 != 0:
                puntos.append((0, b / a2))

        # Intersecciones entre restricciones
        for i in range(len(restricciones)):
            for j in range(i + 1, len(restricciones)):
                a1, a2, s1, b1 = restricciones[i]
                a3, a4, s2, b2 = restricciones[j]
                A = np.array([[a1, a2], [a3, a4]], dtype=float)
                B = np.array([b1, b2], dtype=float)
                if abs(np.linalg.det(A)) > 1e-9:
                    try:
                        x, y = np.linalg.solve(A, B)
                        if x >= -1e-9 and y >= -1e-9:
                            puntos.append((x, y))
                    except:
                        pass

        # Filtrar puntos factibles
        factibles = []
        for x, y in puntos:
            if x < -1e-9 or y < -1e-9:
                continue
            ok = True
            for a1, a2, signo, b in restricciones:
                val = a1 * x + a2 * y
                if signo == "<=" and val - b > 1e-6:
                    ok = False
                    break
                if signo == ">=" and b - val > 1e-6:
                    ok = False
                    break
                if signo == "=" and abs(val - b) > 1e-6:
                    ok = False
                    break
            if ok:
                factibles.append((x, y))

        if not factibles:
            ax.set_title("Sin región factible", fontsize=14)
            ax.grid(True, alpha=0.3)
            ax.set_xlabel("X", fontsize=12)
            ax.set_ylabel("Y", fontsize=12)
            
            buf = io.BytesIO()
            plt.savefig(buf, format="png", bbox_inches="tight", dpi=100)
            plt.close(fig)
            buf.seek(0)
            img_base64 = base64.b64encode(buf.read()).decode("utf-8")
            
            return jsonify({
                "vertices": [],
                "z": [],
                "optimo": [0, 0],
                "valor_optimo": 0,
                "tipo": "Sin solución factible",
                "grafico": img_base64
            })

        # Calcular Z en cada vértice factible
        z_vals = [c1 * x + c2 * y for x, y in factibles]
        idx_opt = int(np.argmax(z_vals))
        optimo = factibles[idx_opt]
        valor_optimo = z_vals[idx_opt]

        # Dibujar región factible (polígono)
        if len(factibles) >= 3:
            # Ordenar puntos para formar un polígono
            centro = np.mean(factibles, axis=0)
            angulos = np.arctan2([p[1] - centro[1] for p in factibles], 
                                 [p[0] - centro[0] for p in factibles])
            puntos_ordenados = [p for _, p in sorted(zip(angulos, factibles))]
            px, py = zip(*puntos_ordenados)
            ax.fill(px, py, alpha=0.3, color='lightgreen', label='Región factible')

        # Marcar puntos
        xs = [p[0] for p in factibles]
        ys = [p[1] for p in factibles]
        ax.scatter(xs, ys, c="blue", s=60, label="Vértices factibles", zorder=5)
        ax.scatter([optimo[0]], [optimo[1]], c="red", s=120, label="Punto óptimo", zorder=6)

        # Configurar gráfico
        ax.set_xlabel("X", fontsize=12)
        ax.set_ylabel("Y", fontsize=12)
        ax.set_title("Región factible y punto óptimo", fontsize=14)
        ax.grid(True, alpha=0.3)
        ax.legend(loc='best')
        
        # Ajustar límites
        max_x = max([p[0] for p in factibles]) + 2
        max_y = max([p[1] for p in factibles]) + 2
        ax.set_xlim(-1, max_x)
        ax.set_ylim(-1, max_y)

        buf = io.BytesIO()
        plt.savefig(buf, format="png", bbox_inches="tight", dpi=100)
        plt.close(fig)
        buf.seek(0)
        img_base64 = base64.b64encode(buf.read()).decode("utf-8")

        return jsonify({
            "vertices": factibles,
            "z": z_vals,
            "optimo": optimo,
            "valor_optimo": valor_optimo,
            "tipo": "Óptima única" if z_vals.count(valor_optimo) == 1 else "Múltiples óptimos",
            "grafico": img_base64
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# ============================
# FUNCIÓN: SERIALIZAR NUMPY
# ============================
def to_serializable(obj):
    if isinstance(obj, np.generic):
        return obj.item()
    if isinstance(obj, np.ndarray):
        return obj.tolist()
    if isinstance(obj, dict):
        return {k: to_serializable(v) for k, v in obj.items()}
    if isinstance(obj, (list, tuple)):
        return [to_serializable(v) for v in obj]
    return obj

# ============================
# ENDPOINT: SIMPLEX (CORREGIDO)
# ============================
@app.route("/resolver_simplex", methods=["POST"])
def resolver_simplex_route():
    try:
        datos = request.json
        coef = datos.get("coef_obj", [])
        restricciones = datos.get("restricciones", [])
        tipo = datos.get("tipo", "max")
        permitir_neg = datos.get("permitirNeg", [False] * len(coef))
        
        permitir_neg = [bool(x) for x in list(permitir_neg)]
        if len(permitir_neg) < len(coef):
            permitir_neg += [False] * (len(coef) - len(permitir_neg))
        elif len(permitir_neg) > len(coef):
            permitir_neg = permitir_neg[:len(coef)]

        resultado = simplex(coef, restricciones, permitir_neg, tipo=tipo)
        return jsonify(to_serializable(resultado))
    except Exception as e:
        return jsonify({"error": str(e)}), 400

# ============================
# ENDPOINT: DOS FASES (CORREGIDO)
# ============================
@app.route("/resolver_dosfases", methods=["POST"])
def resolver_dosfases_route():
    try:
        datos = request.json
        coef = datos.get("coef_obj", [])
        restricciones = datos.get("restricciones", [])
        tipo = datos.get("tipo", "min")

        if not coef or not restricciones:
            return jsonify({"error": "Debe indicar coeficientes y al menos una restricción."}), 400

        resultado = dos_fases(coef, restricciones, tipo=tipo)
        return jsonify(to_serializable(resultado))
    except Exception as e:
        return jsonify({"error": str(e)}), 400

# ============================
# SERVIR FRONTEND
# ============================
@app.route("/")
def home():
    return send_from_directory("frontend", "index.html")

@app.route("/<path:path>")
def static_files(path):
    return send_from_directory("frontend", path)

if __name__ == "__main__":
    app.run(debug=True, host="0.0.0.0", port=5000)