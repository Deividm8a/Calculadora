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
    } else if (metodo === "dosfases") {
        cont.innerHTML = `
        <section class="card">
            <h2>Función Objetivo (Dos Fases)</h2>
            <div class="row">
                <select id="df-tipo" onchange="actualizarFODF()">
                    <option value="min">Minimizar</option>
                    <option value="max">Maximizar</option>
                </select>
            </div>
            <div id="df-fo-vars" class="row"></div>
            <button class="peligro" onclick="agregarVariableDF()">Agregar variable</button>
            <button id="btn-elim-var-df" class="peligro" onclick="eliminarVariableDF()" style="display:none;">Eliminar variable</button>
            <p id="df-fo-preview" class="fo-preview">Z = 0</p>
        </section>

        <section class="card">
            <h2>Restricciones</h2>
            <div id="df-restricciones"></div>
            <button class="peligro" onclick="agregarRestriccionDF()">Agregar restricción</button>
            <button id="btn-elim-rest-df" class="peligro" onclick="eliminarUltimaRestriccionDF()" style="display:none;">Eliminar última restricción</button>
        </section>

        <button class="principal" onclick="resolver('dosfases')">Resolver</button>
    `;
        numVarsDF = 0;
        numRestriccionesDF = 0;
        agregarVariableDF();
        agregarVariableDF();       // 2 variables por defecto
        agregarRestriccionDF();    // 1 restricción por defecto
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
            compacta += `0X${i + 1}`;
        } else {
            const signStr = val < 0 ? "-" : "";
            const absVal = Math.abs(val);
            if (absVal === 1) {
                compacta += `${signStr}X${i + 1}`;
            } else {
                compacta += `${signStr}${absVal}X${i + 1}`;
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
            input.oninput = function () { actualizarRestriccionSimplex(this); };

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
    if (metodo === "dosfases") resolverDosFases();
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

// ===============================
// CONVERTIR DECIMAL A FRACCIÓN
// ===============================
function decimalAFraccion(valor, tol = 1e-6, maxDen = 10000) {
    if (typeof valor !== "number" || !isFinite(valor)) return String(valor);

    const signo = valor < 0 ? "-" : "";
    const x = Math.abs(valor);

    if (x < tol) return "0";

    const entero = Math.floor(x);
    const resto = x - entero;

    if (resto < tol) {
        return `${signo}${entero}`;
    }

    // Algoritmo de fracciones continuas para aproximar x = num/den
    let h1 = 1, h0 = 0, k1 = 0, k0 = 1;
    let b = x;
    let a;
    do {
        a = Math.floor(b);
        [h1, h0] = [a * h1 + h0, h1];
        [k1, k0] = [a * k1 + k0, k1];
        if (Math.abs(b - a) < tol) break;
        b = 1 / (b - a);
    } while (k1 <= maxDen);

    const num = h1;
    const den = k1;

    if (den === 1) return `${signo}${num}`;
    return `${signo}${num}/${den}`;
}

function mostrarTablaSimplex(data) {
    let html = `<h3>Tipo de solución: ${data.tipo}</h3>`;

    if (data.optimo) {
        html += `
            <p><strong>Punto óptimo:</strong> (${data.optimo.map(v => decimalAFraccion(v)).join(", ")})</p>
            <p><strong>Valor óptimo Z:</strong> ${decimalAFraccion(data.valor_optimo)}</p>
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
                const cellText = (typeof v === "number") ? decimalAFraccion(v) : v;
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
// DOS FASES: VARIABLES
// ===============================
function agregarVariableDF() {
    numVarsDF++;
    const cont = document.getElementById("df-fo-vars");

    const div = document.createElement("div");
    div.className = "var-item";
    div.innerHTML = `
        <input class="df-c-var" type="number" placeholder="c${numVarsDF}" oninput="actualizarFODF()">
        <span class="fo-var">X${numVarsDF}</span>
    `;
    cont.appendChild(div);

    sincronizarRestriccionesDF();
    actualizarFODF();
    actualizarBotonEliminarVariableDF();
}

function eliminarVariableDF() {
    const cont = document.getElementById("df-fo-vars");
    if (cont.lastElementChild && numVarsDF > 2) {
        cont.removeChild(cont.lastElementChild);
        numVarsDF = Math.max(0, numVarsDF - 1);
        sincronizarRestriccionesDF();
        actualizarFODF();
        actualizarBotonEliminarVariableDF();
    }
}

function actualizarFODF() {
    const vars = document.querySelectorAll(".df-c-var");
    const tipoSel = document.getElementById("df-tipo");
    const tipo = tipoSel && tipoSel.value === "max" ? "Maximizar" : "Minimizar";

    if (vars.length === 0) {
        document.getElementById("df-fo-preview").innerHTML = `${tipo}: Z = 0`;
        return;
    }

    let compacta = `${tipo}: Z = `;
    vars.forEach((v, i) => {
        const valRaw = v.value;
        const val = (valRaw === "" || valRaw === null) ? 0 : Number(valRaw);
        if (val === 0) {
            compacta += `0X${i + 1}`;
        } else {
            const signStr = val < 0 ? "-" : "";
            const absVal = Math.abs(val);
            compacta += absVal === 1 ? `${signStr}X${i + 1}` : `${signStr}${absVal}X${i + 1}`;
        }
        if (i < vars.length - 1) compacta += " + ";
    });
    document.getElementById("df-fo-preview").innerHTML = compacta;
}

function actualizarBotonEliminarVariableDF() {
    const btn = document.getElementById("btn-elim-var-df");
    if (!btn) return;
    btn.style.display = numVarsDF > 2 ? "inline-block" : "none";
}

// ===============================
// DOS FASES: RESTRICCIONES (soporta <=, >=, =)
// ===============================
function agregarRestriccionDF() {
    if (numVarsDF === 0) return;
    const cont = document.getElementById("df-restricciones");

    const div = document.createElement("div");
    div.className = "restriccion-retro";

    let html = "";
    for (let i = 1; i <= numVarsDF; i++) {
        html += `
            <input class="df-r-a" data-var="${i}" type="number" placeholder="a${i}" oninput="actualizarRestriccionDF(this)">
            <span class="fo-var">X${i}</span>
            ${i < numVarsDF ? '<span class="fo-plus">+</span>' : ''}
        `;
    }
    html += `
        <select class="df-r-signo" onchange="actualizarRestriccionDF(this)">
            <option value="<=">≤</option>
            <option value=">=">≥</option>
            <option value="=">=</option>
        </select>
        <input class="df-r-b" type="number" placeholder="b" oninput="actualizarRestriccionDF(this)">
        <p class="restriccion-preview"></p>
    `;
    div.innerHTML = html;
    cont.appendChild(div);

    numRestriccionesDF++;
    actualizarRestriccionDF(div.querySelector(".df-r-a"));
    actualizarBotonEliminarRestriccionDF();
}

function eliminarUltimaRestriccionDF() {
    const cont = document.getElementById("df-restricciones");
    if (cont.lastElementChild && numRestriccionesDF > 1) {
        cont.removeChild(cont.lastElementChild);
        numRestriccionesDF--;
        actualizarBotonEliminarRestriccionDF();
    }
}

function actualizarBotonEliminarRestriccionDF() {
    const btn = document.getElementById("btn-elim-rest-df");
    if (!btn) return;
    btn.style.display = numRestriccionesDF > 1 ? "inline-block" : "none";
}

function actualizarRestriccionDF(elem) {
    const div = elem.closest(".restriccion-retro");
    const a = [...div.querySelectorAll(".df-r-a")].map(x => Number(x.value) || 0);
    const signo = div.querySelector(".df-r-signo").value;
    const b = Number(div.querySelector(".df-r-b").value) || 0;

    let texto = a.map((val, i) => `${val}X${i + 1}`).join(" + ");
    div.querySelector(".restriccion-preview").innerHTML = `${texto} ${signo} ${b}`;
}

// Mantiene sincronizado el número de coeficientes de cada restricción con numVarsDF
function sincronizarRestriccionesDF() {
    const filas = document.getElementById("df-restricciones").children;
    for (const fila of filas) {
        const select = fila.querySelector(".df-r-signo");
        let actuales = fila.querySelectorAll(".df-r-a").length;

        while (actuales > numVarsDF) {
            const inputs = fila.querySelectorAll(".df-r-a");
            const spans = fila.querySelectorAll(".fo-var");
            const plus = fila.querySelectorAll(".fo-plus");
            inputs[inputs.length - 1].remove();
            spans[spans.length - 1].remove();
            if (plus.length) plus[plus.length - 1].remove();
            actuales--;
        }
        while (actuales < numVarsDF) {
            actuales++;
            const input = document.createElement("input");
            input.className = "df-r-a";
            input.type = "number";
            input.placeholder = `a${actuales}`;
            input.oninput = function () { actualizarRestriccionDF(this); };

            const spanVar = document.createElement("span");
            spanVar.className = "fo-var";
            spanVar.textContent = `X${actuales}`;

            const plus = document.createElement("span");
            plus.className = "fo-plus";
            plus.textContent = actuales < numVarsDF ? "+" : "";

            fila.insertBefore(input, select);
            fila.insertBefore(spanVar, select);
            if (actuales < numVarsDF) fila.insertBefore(plus, select);
        }
        const firstInput = fila.querySelector(".df-r-a");
        if (firstInput) actualizarRestriccionDF(firstInput);
    }
}

// ===============================
// DOS FASES: OBTENER DATOS
// ===============================
function obtenerDatosDF() {
    const coef = [...document.querySelectorAll(".df-c-var")].map(x => Number(x.value) || 0);
    const tipo = document.getElementById("df-tipo").value;

    const restricciones = [];
    const filas = document.getElementById("df-restricciones").children;
    for (const fila of filas) {
        const a = [...fila.querySelectorAll(".df-r-a")].map(x => Number(x.value) || 0);
        const signo = fila.querySelector(".df-r-signo").value;
        const b = Number(fila.querySelector(".df-r-b").value) || 0;
        restricciones.push([...a, signo, b]);
    }
    return { coef_obj: coef, restricciones, tipo };
}

// ===============================
// DOS FASES: RESOLVER
// ===============================
async function resolverDosFases() {
    const datos = obtenerDatosDF();

    const res = await fetch("http://127.0.0.1:5000/resolver_dosfases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datos)
    });

    const data = await res.json();

    if (data.error) {
        document.getElementById("tablaResultados").innerHTML = `<p><strong>Error:</strong> ${data.error}</p>`;
        return;
    }
    mostrarTablaDosFases(data);
}

function mostrarTablaDosFases(data) {
    let html = `<h3>Tipo de solución: ${data.tipo_solucion}</h3>`;

    const renderFase = (titulo, iteraciones, pivotes, bases, colNames, filasObjetivo, etiquetaObjetivo) => {
        if (!iteraciones || iteraciones.length === 0) return "";
        let h = `<h3>${titulo}</h3>`;
        iteraciones.forEach((it, idx) => {
            h += `<p><strong>Iteración ${idx + 1}</strong></p><table>`;
            h += "<tr><th>Base</th>";
            colNames.forEach(name => { h += `<th>${name}</th>`; });
            h += "</tr>";

            const pivote = pivotes[idx] || null;
            const baseFila = bases[idx] || [];

            it.forEach((row, r) => {
                h += `<tr><td>${baseFila[r] || ""}</td>`;
                row.forEach((v, c) => {
                    const esPivote = pivote && pivote[0] === r && pivote[1] === c;
                    const cellText = (typeof v === "number") ? decimalAFraccion(v) : v;
                    h += `<td class="${esPivote ? "pivote" : ""}">${cellText}</td>`;
                });
                h += "</tr>";
            });

            // Fila del objetivo (W en Fase 1, Z en Fase 2)
            const filaObj = (filasObjetivo && filasObjetivo[idx]) || null;
            if (filaObj) {
                h += `<tr class="fila-objetivo"><td><strong>${etiquetaObjetivo}</strong></td>`;
                filaObj.forEach(v => {
                    const cellText = (typeof v === "number") ? decimalAFraccion(v) : v;
                    h += `<td><strong>${cellText}</strong></td>`;
                });
                h += "</tr>";
            }

            h += "</table><br>";
        });
        return h;
    };

    if (data.tiene_fase1) {
        html += `<p><strong>Valor óptimo de W (Fase 1):</strong> ${decimalAFraccion(data.w_optimo)}</p>`;
        html += renderFase("Fase 1: Eliminar variables artificiales",
            data.fase1_iteraciones, data.fase1_pivotes, data.fase1_bases, data.column_names_fase1,
            data.fase1_filas_objetivo, "W");
    } else {
        html += `<p>No se requirieron variables artificiales (todas las restricciones son ≤).</p>`;
    }

    if (data.infactible) {
        html += `<p><strong>El problema original no tiene solución factible.</strong></p>`;
        document.getElementById("tablaResultados").innerHTML = html;
        return;
    }

    html += renderFase("Fase 2: Resolver el problema original",
        data.fase2_iteraciones, data.fase2_pivotes, data.fase2_bases, data.column_names_fase2,
        data.fase2_filas_objetivo, "Z");

    if (data.optimo) {
        html += `
            <p><strong>Solución óptima:</strong> (${data.optimo.map(v => decimalAFraccion(v)).join(", ")})</p>
            <p><strong>Valor óptimo Z:</strong> ${decimalAFraccion(data.valor_optimo)}</p>
        `;
    }

    document.getElementById("tablaResultados").innerHTML = html;
}

// ===============================
// INICIALIZAR POR DEFECTO
// ===============================
window.onload = () => {
    seleccionarMetodo('grafico');
};
