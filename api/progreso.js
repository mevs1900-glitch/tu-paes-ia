/**
 * /api/progreso — guarda y lee el avance del alumno en la base de datos.
 *  GET                                  → mis últimos intentos
 *  POST { tipo: "intento", intento }    → guarda un intento terminado
 *  POST { tipo: "reporte", ... }        → reporta una pregunta con error
 */
import { leerCuerpo, nuevoId, responderError, sql, usuarioDe, ErrorApi } from "./_comun.js";

const PRUEBAS = ["lenguaje", "matematicas", "m2", "ciencias", "historia"];
const entero = (v, min, max) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) throw new ErrorApi("Datos de intento no válidos", 400);
  return n;
};

function limpiarEjes(ejes) {
  const out = {};
  if (!ejes || typeof ejes !== "object") return out;
  for (const [k, v] of Object.entries(ejes).slice(0, 20)) {
    const total = Number(v?.total);
    const ok = Number(v?.ok);
    if (Number.isInteger(total) && Number.isInteger(ok) && total > 0 && total <= 100 && ok >= 0 && ok <= total) {
      out[String(k).slice(0, 60)] = { ok, total };
    }
  }
  return out;
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  try {
    const u = await usuarioDe(req);
    if (req.method === "GET") {
      const filas = await sql("SELECT * FROM intentos WHERE email = ? ORDER BY fecha DESC LIMIT 200", [u.email]);
      return res.status(200).json({ intentos: filas.map((f) => ({ ...f, ejes: JSON.parse(f.ejes || "{}") })) });
    }
    if (req.method !== "POST") return res.status(405).json({ error: "Método no permitido" });
    const b = leerCuerpo(req);

    if (b.tipo === "reporte") {
      if (!PRUEBAS.includes(b.prueba)) throw new ErrorApi("Prueba no válida", 400);
      const p = b.pregunta || {};
      const pregunta = {
        text: String(p.text || "").slice(0, 3000),
        options: Array.isArray(p.options) ? p.options.slice(0, 4).map((o) => String(o).slice(0, 400)) : [],
        correctAnswer: Number(p.correctAnswer),
        explanation: String(p.explanation || "").slice(0, 800),
        source: p.source === "manual" ? "manual" : "ai",
        fuente: p.fuente && typeof p.fuente === "object" ? { eje: String(p.fuente.eje || "").slice(0, 120), unidad: String(p.fuente.unidad || "").slice(0, 200) } : null,
      };
      await sql("INSERT INTO reportes (id, email, prueba, motivo, pregunta) VALUES (?, ?, ?, ?, ?)", [
        nuevoId(), u.email, b.prueba, String(b.motivo || "").slice(0, 120), JSON.stringify(pregunta),
      ]);
      return res.status(200).json({ ok: true });
    }

    if (b.tipo === "intento") {
      const i = b.intento || {};
      if (!PRUEBAS.includes(i.prueba)) throw new ErrorApi("Prueba no válida", 400);
      const total = entero(i.total, 1, 100);
      const correctas = entero(i.correctas, 0, total);
      const fila = {
        email: u.email,
        prueba: i.prueba,
        modulo: ["comun", "biologia", "fisica", "quimica"].includes(i.modulo) ? i.modulo : null,
        audiencia: i.audiencia === "egresados" ? "egresados" : "media",
        nivel: entero(i.nivel, 1, 4),
        modo: i.modo === "ensayo" ? "ensayo" : "practica",
        total,
        correctas,
        omitidas: entero(i.omitidas ?? 0, 0, total),
        // El puntaje se recalcula aquí: no se confía en el que manda el navegador
        puntaje: Math.round(100 + (900 * correctas) / total),
        segundos: entero(Math.min(Number(i.segundos) || 0, 20000), 0, 20000),
        ejes: limpiarEjes(i.ejes),
      };
      const [guardado] = await sql(
        `INSERT INTO intentos (id, email, prueba, modulo, audiencia, nivel, modo, total, correctas, omitidas, puntaje, segundos, ejes)
         VALUES (?, ?, ?, NULLIF(?, ''), ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING *`,
        [nuevoId(), fila.email, fila.prueba, fila.modulo, fila.audiencia, fila.nivel, fila.modo, fila.total,
         fila.correctas, fila.omitidas, fila.puntaje, fila.segundos, JSON.stringify(fila.ejes)]
      );
      return res.status(200).json({ intento: { ...guardado, ejes: fila.ejes } });
    }
    throw new ErrorApi("Tipo no válido", 400);
  } catch (e) {
    return responderError(res, e);
  }
}
