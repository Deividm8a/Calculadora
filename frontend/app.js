// frontend/app.js - versión actualizada
let numVars = 0;
let numRestricciones = 0;

// ===============================
// SELECCIONAR MÉTODO
// ===============================
function seleccionarMetodo(metodo) {
    document.querySelectorAll(".metodo-btn").forEach(btn => btn.classList.remove("activo"));
    document.getElementById("btn-" + metodo).classList.add("activo");
    cambiarMetodo(metodo);
}

// ===============================
// CARGAR INTERFAZ SEGÚN MÉTODO
// ===============================
function cambiarMetodo(metodo) {
    const cont = document.getElementById("contenedor-metodo");
    document.getElementById("tablaResultados").innerHTML = "";
    document.getElementById("grafico").src = "";

    if (metodo === "grafico") {
        cont.innerHTML = `
            <section class="card">
                <h2>Función Objetivo (Gráfico)</h2>
                <div class="row">
                    <input id="c1" type="number" placeholder="Ej: 3" oninput="actualizarFOGrafico()">
                    <span class="fo-var">X</span>
                    <span class="fo-plus">+</span>
                    <input id="c2" type="number" placeholder="Ej: 5" oninput="actualizarFOGrafico()">
                    <span class="fo-var">Y</span>
                </div>
                <p id="fo-preview" class="fo-preview">Z = 0X + 0Y</p>
            </section>

            <section class="card">
                <h2>Restricciones</h2>
                <div id="restricciones"></div>
                <button class="peligro" onclick="agregarRestriccionGrafico()">Agregar restricción</button>
                <button id="btn-elim-rest" class="peligro" onclick="eliminarUltimaRestriccion()" style="display:none;">Eliminar última restricción</button>
            </section>

            <button class="principal" onclick="resolver('grafico')">Resolver</button>
        `;
        numRestricciones = 0;
        agregarRestriccionGrafico(); // una por defecto
    } else if (metodo === "simplex") {
        cont.innerHTML = `
            <section class="card">
                <h2>Función Objetivo (Simplex)</h2>
                <div id="fo-vars" class="row"></div>
                <button class="peligro" onclick="agregarVariable()">Agregar variable</button>
                <button id="btn-elim-var" class="peligro" onclick="eliminarVariable()" style="display:none;">Eliminar variable</button>
                <p id="fo-preview" class="fo-preview">Z = 0</p>
            </section>

            <section class="card">
                <h2>Restricciones</h2>
                <div id="restricciones"></div>
                <button class="peligro" onclick="agregarRestriccionSimplex()">Agregar restricción</button>
                <button id="btn-elim-rest" class="peligro" onclick="eliminarUltimaRestriccion()" style="display:none;">Eliminar última restricción</button>
            </section>

            <button class="principal" onclick="resolver('simplex')">Resolver</button>
        `;
        numVars = 0;
        numRestricciones = 0;
        agregarVariable();
        agregarVariable();      // 2 variables por defecto
        agregarRestriccionSimplex(); // 1 restricción por defecto
    }
}

// ===============================
// FUNCIÓN OBJETIVO GRÁFICO
// ===============================
function actualizarFOGrafico() {
    const c1 = document.getElementById("c1").value || 0;
    const c2 = document.getElementById("c2").value || 0;
    document.getElementById("fo-preview").innerHTML = `Z = ${c1}X + ${c2}Y`;
}

// ===============================
// RESTRICCIONES GRÁFICO
// ===============================
function agregarRestriccionGrafico() {
    const cont = document.getElementById("restricciones");

    const div = document.createElement("div");
    div.className = "restriccion-retro";

    div.innerHTML = `
        <input class="r-a1" type="number" placeholder="a1" oninput="actualizarRestriccionGrafico(this)">
        <span class="fo-var">X</span>
        <span class="fo-plus">+</span>
        <input class="r-a2" type="number" placeholder="a2" oninput="actualizarRestriccionGrafico(this)">
        <span class="fo-var">Y</span>
        <select class="r-signo" onchange="actualizarRestriccionGrafico(this)">
            <option value="<=">≤</option>
            <option value=">=">≥</option>
            <option value="=">=</option>
        </select>
        <input class="r-b" type="number" placeholder="b" oninput="actualizarRestriccionGrafico(this)">
        <p class="restriccion-preview">0X + 0Y ≤ 0</p>
    `;

    cont.appendChild(div);
    numRestricciones++;
    actualizarBotonEliminarRestriccion();
}

function actualizarRestriccionGrafico(elem) {
    const div = elem.parentElement;

    const a1 = div.querySelector(".r-a1").value || 0;
    const a2 = div.querySelector(".r-a2").value || 0;
    const signo = div.querySelector(".r-signo").value;
    const b = div.querySelector(".r-b").value || 0;

    div.querySelector(".restriccion-preview").innerHTML =
        `${a1}X + ${a2}Y ${signo} ${b}`;
}

// -----------------------------
// Añadir variable (sin checkbox)
// -----------------------------
function agregarVariable() {
    numVars++;

    const cont = document.getElementById("fo-vars");

    const div = document.createElement("div");
    div.className = "var-item";

    div.innerHTML = `
        <input class="c-var" type="number" placeholder="c${numVars}" oninput="actualizarFOSimplex()">
        <span class="fo-var">X${numVars}</span>
    `;

    cont.appendChild(div);

    // sincroniza todas las restricciones existentes para incluir la nueva variable
    sincronizarRestriccionesConVars();
    actualizarFOSimplex();
    actualizarBotonEliminarVariable();
}

// -----------------------------
// Eliminar variable (sin checkbox)
// -----------------------------
function eliminarVariable() {
    const cont = document.getElementById("fo-vars");
    if (cont.lastElementChild && numVars > 2) {
        cont.removeChild(cont.lastElementChild);
        numVars = Math.max(0, numVars - 1);

        // sincroniza restricciones para quitar el coeficiente correspondiente
        sincronizarRestriccionesConVars();
        actualizarFOSimplex();
        actualizarBotonEliminarVariable();
    }
}

// -----------------------------
// Actualizar función objetivo (sin checkbox)
// -----------------------------
function actualizarFOSimplex() {
    const vars = document.querySelectorAll(".c-var");

    if (vars.length === 0) {
        document.getElementById("fo-preview").innerHTML = "Z = 0";
        return;
    }

    // Mostrar coeficientes tal como los escribe el usuario (incluyendo negativos)
    let compacta = "Z = ";
    vars.forEach((v, i) => {
        let valRaw = v.value;
        let val = (valRaw === "" || valRaw === null || typeof valRaw === "undefined") ? 0 : Number(valRaw);

        if (val === 0) {
            compacta += `0X${i+1}`;
        } else {
            const signStr = val < 0 ? "-" : "";
            const absVal = Math.abs(val);
            if (absVal === 1) {
                compacta += `${signStr}X${i+1}`;
            } else {
                compacta += `${signStr}${absVal}X${i+1}`;
            }
        }

        if (i < vars.length - 1) compacta += " + ";
    });

    document.getElementById("fo-preview").innerHTML = compacta;
}

function actualizarBotonEliminarVariable() {
    const btn = document.getElementById("btn-elim-var");
    if (!btn) return;
    btn.style.display = numVars > 2 ? "inline-block" : "none";
}

// ===============================
// RESTRICCIONES SIMPLEX (N VARS)
// ===============================
function agregarRestriccionSimplex() {
    if (numVars === 0) return;

    const cont = document.getElementById("restricciones");

    const div = document.createElement("div");
    div.className = "restriccion-retro";

    let html = "";
    for (let i = 1; i <= numVars; i++) {
        html += `
            <input class="r-a" data-var="${i}" type="number" placeholder="a${i}" oninput="actualizarRestriccionSimplex(this)">
            <span class="fo-var">X${i}</span>
            ${i < numVars ? '<span class="fo-plus">+</span>' : ''}
        `;
    }

    html += `
        <select class="r-signo" onchange="actualizarRestriccionSimplex(this)">
            <option value="<=">≤</option>
            <option value=">=">≥</option>
            <option value="=">=</option>
        </select>
        <input class="r-b" type="number" placeholder="b" oninput="actualizarRestriccionSimplex(this)">
        <p class="restriccion-preview"></p>
    `;

    div.innerHTML = html;
    cont.appendChild(div);
    numRestricciones++;
    actualizarRestriccionSimplex(div.querySelector(".r-a"));
    actualizarBotonEliminarRestriccion();
}

function actualizarRestriccionSimplex(elem) {
    const div = elem.parentElement;

    const coef = [...div.querySelectorAll(".r-a")].map(x => {
        const v = x.value;
        return (v === "" || v === null || typeof v === "undefined") ? 0 : Number(v);
    });
    const signo = div.querySelector(".r-signo").value;
    const b = div.querySelector(".r-b").value || 0;

    let texto = "";
    coef.forEach((c, i) => {
        // mostrar coeficientes negativos correctamente
        if (c === 0) {
            texto += `0X${i + 1}`;
        } else {
            const sign = c < 0 ? "-" : "";
            const absC = Math.abs(c);
            if (absC === 1) {
                texto += `${sign}X${i + 1}`;
            } else {
                texto += `${sign}${absC}X${i + 1}`;
            }
        }
        if (i < coef.length - 1) texto += " + ";
    });

    texto += ` ${signo} ${b}`;
    div.querySelector(".restriccion-preview").innerHTML = texto;
}

// ===============================
// ELIMINAR ÚLTIMA RESTRICCIÓN
// ===============================
function eliminarUltimaRestriccion() {
    const cont = document.getElementById("restricciones");
    if (cont.lastElementChild && numRestricciones > 1) {
        cont.removeChild(cont.lastElementChild);
        numRestricciones = Math.max(0, numRestricciones - 1);
        actualizarBotonEliminarRestriccion();
    }
}

function actualizarBotonEliminarRestriccion() {
    const btn = document.getElementById("btn-elim-rest");
    if (!btn) return;
    btn.style.display = numRestricciones > 1 ? "inline-block" : "none";
}

// ===============================
// SINCRONIZAR RESTRICCIONES CON VARIABLES
// ===============================
function sincronizarRestriccionesConVars() {
    const filas = document.getElementById("restricciones").children;
    for (let fila of filas) {
        const select = fila.querySelector(".r-signo");
        if (!select) continue;

        // eliminar todos los nodos anteriores al select
        while (fila.firstChild && fila.firstChild !== select) {
            fila.removeChild(fila.firstChild);
        }

        // re-agregar inputs según numVars
        for (let i = 1; i <= numVars; i++) {
            const input = document.createElement("input");
            input.className = "r-a";
            input.setAttribute("data-var", i);
            input.type = "number";
            input.placeholder = `a${i}`;
            input.oninput = function() { actualizarRestriccionSimplex(this); };

            const spanVar = document.createElement("span");
            spanVar.className = "fo-var";
            spanVar.textContent = `X${i}`;

            const plus = document.createElement("span");
            plus.className = "fo-plus";
            plus.textContent = i < numVars ? "+" : "";

            fila.insertBefore(input, select);
            fila.insertBefore(spanVar, select);
            if (i < numVars) fila.insertBefore(plus, select);
        }

        // actualizar preview
        const firstInput = fila.querySelector(".r-a");
        if (firstInput) actualizarRestriccionSimplex(firstInput);
    }
}

// ===============================
// OBTENER DATOS GRÁFICO
// ===============================
function obtenerDatosGrafico() {
    const c1 = parseFloat(document.getElementById("c1").value);
    const c2 = parseFloat(document.getElementById("c2").value);

    const restricciones = [];
    const filas = document.getElementById("restricciones").children;

    for (let fila of filas) {
        const a1 = parseFloat(fila.querySelector(".r-a1").value);
        const a2 = parseFloat(fila.querySelector(".r-a2").value);
        const signo = fila.querySelector(".r-signo").value;
        const b = parseFloat(fila.querySelector(".r-b").value);
        restricciones.push([a1, a2, signo, b]);
    }

    return { coef_obj: [c1, c2], restricciones };
}

// ===============================
// OBTENER DATOS SIMPLEX
// ===============================
function obtenerDatosSimplex() {
    const coef = [...document.querySelectorAll(".c-var")].map(x => {
        const v = x.value;
        return (v === "" || v === null || typeof v === "undefined") ? 0 : Number(v);
    });

    const restricciones = [];
    const filas = document.getElementById("restricciones").children;

    for (let fila of filas) {
        const a = [...fila.querySelectorAll(".r-a")].map(x => {
            const v = x.value;
            return (v === "" || v === null || typeof v === "undefined") ? 0 : Number(v);
        });
        const signo = fila.querySelector(".r-signo").value;
        const b = Number(fila.querySelector(".r-b").value || 0);
        restricciones.push([...a, signo, b]);
    }

    // No enviamos permitirNeg
    return { coef_obj: coef, restricciones };
}

// ===============================
// RESOLVER
// ===============================
function resolver(metodo) {
    if (metodo === "grafico") resolverGrafico();
    if (metodo === "simplex") resolverSimplex();
}

// ===============================
// MÉTODO GRÁFICO
// ===============================
async function resolverGrafico() {
    const datos = obtenerDatosGrafico();

    const res = await fetch("http://127.0.0.1:5000/resolver_grafico", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datos)
    });

    const data = await res.json();

    mostrarTablaGrafico(data.vertices, data.z);

    document.getElementById("tablaResultados").innerHTML += `
        <p><strong>Punto óptimo:</strong> (${data.optimo[0].toFixed(2)}, ${data.optimo[1].toFixed(2)})</p>
        <p><strong>Valor óptimo Z:</strong> ${data.valor_optimo.toFixed(2)}</p>
        <p><strong>Tipo de solución:</strong> ${data.tipo}</p>
    `;

    if (data.grafico) {
        document.getElementById("grafico").src = "data:image/png;base64," + data.grafico;
    }
}

function mostrarTablaGrafico(vertices, z) {
    let html = `
        <table>
            <tr><th>x</th><th>y</th><th>Z</th></tr>
    `;

    for (let i = 0; i < vertices.length; i++) {
        html += `
            <tr>
                <td>${vertices[i][0].toFixed(2)}</td>
                <td>${vertices[i][1].toFixed(2)}</td>
                <td>${z[i].toFixed(2)}</td>
            </tr>
        `;
    }

    html += "</table>";

    document.getElementById("tablaResultados").innerHTML = html;
}

// ===============================
// MÉTODO SIMPLEX
// ===============================
async function resolverSimplex() {
    const datos = obtenerDatosSimplex();

    const res = await fetch("http://127.0.0.1:5000/resolver_simplex", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datos)
    });

    const data = await res.json();

    if (data.error) {
        document.getElementById("tablaResultados").innerHTML = `<p><strong>Error:</strong> ${data.error}</p>`;
        return;
    }

    mostrarTablaSimplex(data);
}

function mostrarTablaSimplex(data) {
    let html = `<h3>Tipo de solución: ${data.tipo}</h3>`;

    if (data.optimo) {
        html += `
            <p><strong>Punto óptimo:</strong> (${data.optimo.map(v => v.toFixed(2)).join(", ")})</p>
            <p><strong>Valor óptimo Z:</strong> ${data.valor_optimo.toFixed(2)}</p>
        `;
    }

    html += `<h3>Iteraciones</h3>`;

    const colNames = data.column_names || [];

    data.iteraciones.forEach((it, idx) => {
        html += `<p><strong>Iteración ${idx + 1}</strong></p>`;
        html += `<table>`;

        // Cabecera con nombres de columnas (si existen)
        if (colNames.length > 0) {
            html += "<tr>";
            colNames.forEach(name => {
                html += `<th>${name}</th>`;
            });
            html += "</tr>";
        }

        const pivote = data.pivotes[idx] || null;

        it.forEach((row, r) => {
            html += "<tr>";
            row.forEach((v, c) => {
                const esPivote = pivote && pivote[0] === r && pivote[1] === c;
                // formateo: si es número lo mostramos con 2 decimales
                const cellText = (typeof v === "number") ? v.toFixed(2) : v;
                html += `<td class="${esPivote ? "pivote" : ""}">${cellText}</td>`;
            });
            html += "</tr>";
        });

        html += "</table><br>";
    });

    document.getElementById("tablaResultados").innerHTML = html;
}


// ===============================
// ZOOM EN EL GRÁFICO
// ===============================
document.getElementById("grafico").onclick = function () {
    if (this.style.maxHeight === "600px") {
        this.style.maxHeight = "90vh";
        this.style.cursor = "zoom-out";
    } else {
        this.style.maxHeight = "600px";
        this.style.cursor = "zoom-in";
    }
};

// ===============================
// MODO OSCURO
// ===============================
function toggleDarkMode() {
    const body = document.body;
    const btn = document.querySelector(".modo-btn");

    body.classList.toggle("dark-mode");

    if (body.classList.contains("dark-mode")) {
        btn.textContent = "🌙";
    } else {
        btn.textContent = "☀️";
    }
}

// ===============================
// INICIALIZAR POR DEFECTO
// ===============================
window.onload = () => {
    seleccionarMetodo('grafico');
};
