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
# ENDPOINT: MÉTODO GRÁFICO
# ============================
@app.route("/resolver_grafico", methods=["POST"])
def resolver_grafico():
    try:
        datos = request.json
        c1, c2 = datos["coef_obj"]
        restricciones = datos["restricciones"]

        puntos = [(0, 0)]

        for a1, a2, signo, b in restricciones:
            if a1 != 0:
                puntos.append((b / a1, 0))
            if a2 != 0:
                puntos.append((0, b / a2))

        intersecciones = []
        for i in range(len(restricciones)):
            for j in range(i + 1, len(restricciones)):
                a1, a2, s1, b1 = restricciones[i]
                a3, a4, s2, b2 = restricciones[j]
                A = np.array([[a1, a2], [a3, a4]], dtype=float)
                B = np.array([b1, b2], dtype=float)
                if np.linalg.det(A) != 0:
                    x, y = np.linalg.solve(A, B)
                    intersecciones.append((x, y))

        puntos += intersecciones

        factibles = []
        for x, y in puntos:
            if x < -1e-9 or y < -1e-9:
                continue
            ok = True
            for a1, a2, signo, b in restricciones:
                val = a1 * x + a2 * y
                if signo == "<=" and val - b > 1e-9:
                    ok = False
                    break
                if signo == ">=" and b - val > 1e-9:
                    ok = False
                    break
                if signo == "=" and abs(val - b) > 1e-9:
                    ok = False
                    break
            if ok:
                factibles.append((x, y))

        if not factibles:
            return jsonify({
                "vertices": [],
                "z": [],
                "optimo": [0, 0],
                "valor_optimo": 0,
                "tipo": "Sin solución factible",
                "grafico": ""
            })

        z_vals = [c1 * x + c2 * y for x, y in factibles]
        idx_opt = int(np.argmax(z_vals))
        optimo = factibles[idx_opt]
        valor_optimo = z_vals[idx_opt]

        xs = [p[0] for p in factibles]
        ys = [p[1] for p in factibles]

        fig, ax = plt.subplots(figsize=(8, 6))
        ax.scatter(xs, ys, c="blue", s=50)
        ax.scatter([optimo[0]], [optimo[1]], c="red", s=100)
        ax.set_xlabel("X", fontsize=12)
        ax.set_ylabel("Y", fontsize=12)
        ax.set_title("Región factible y punto óptimo", fontsize=14)
        ax.grid(True, alpha=0.3)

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
            "tipo": "Óptima única",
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
# ENDPOINT: SIMPLEX (con tipo)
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
# ENDPOINT: DOS FASES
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

# ============================
# EJECUCIÓN LOCAL
# ============================
if __name__ == "__main__":
    app.run(debug=True, host="0.0.0.0", port=5000)