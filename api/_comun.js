/**
 * Utilidades compartidas de las funciones /api (los archivos que empiezan con "_"
 * no se publican como rutas en Vercel).
 *
 * Variables en Vercel (Settings > Environment Variables), ninguna con prefijo VITE_:
 *   SESSION_SECRET    obligatoria. Texto largo al azar (40+ caracteres) para firmar sesiones.
 *   DEEPSEEK_API_KEY  proveedor principal de IA.
 *   GEMINI_API_KEY    respaldo (Google AI Studio). Opcional, pero recomendado.
 *   GROQ_API_KEY      segundo respaldo (console.groq.com). Opcional.
 *   CLOUDFLARE_ACCOUNT_ID  obligatoria. Account ID de Cloudflare.
 *   CLOUDFLARE_D1_ID       obligatoria. Database ID de la base D1 "tu-paes-ia".
 *   CLOUDFLARE_API_TOKEN   obligatoria. Token con permiso "D1: Edit" (nunca con VITE_).
 *   GOOGLE_CLIENT_ID  opcional. Por defecto el de la app.
 *   DEEPSEEK_MODEL, GEMINI_MODEL, GROQ_MODEL, LIMITE_POR_HORA: opcionales.
 */
import crypto from "node:crypto";
import { ESQUEMA } from "./_esquema.js";

export const ADMIN_EMAIL = "mevs1900@gmail.com";

export const GOOGLE_CLIENT_ID =
  process.env.GOOGLE_CLIENT_ID ||
  "182651786815-fkh4u6tpr743b2nhe19g1lihmpnk63v7.apps.googleusercontent.com";

const DURACION_SESION_S = 30 * 24 * 3600; // 30 días

export class ErrorApi extends Error {
  constructor(mensaje, status = 500) {
    super(mensaje);
    this.status = status;
  }
}

export function leerCuerpo(req) {
  if (typeof req.body === "string") {
    try {
      return JSON.parse(req.body || "{}");
    } catch {
      throw new ErrorApi("Cuerpo inválido", 400);
    }
  }
  return req.body || {};
}

export function responderError(res, e) {
  const status = e instanceof ErrorApi ? e.status : 500;
  if (status >= 500) console.error("API:", e && e.message);
  res.status(status).json({ error: e instanceof ErrorApi ? e.message : "Error interno" });
}

// ---------------------------------------------------------------------------
// Google: verificar el token del botón "Iniciar sesión con Google"
// ---------------------------------------------------------------------------
export async function verificarGoogle(credencial) {
  if (typeof credencial !== "string" || credencial.length < 20 || credencial.length > 4096) return null;
  const r = await fetch(
    "https://oauth2.googleapis.com/tokeninfo?id_token=" + encodeURIComponent(credencial)
  );
  if (!r.ok) return null;
  const info = await r.json();
  if (info.aud !== GOOGLE_CLIENT_ID) return null;
  if (!["accounts.google.com", "https://accounts.google.com"].includes(info.iss)) return null;
  if (String(info.email_verified) !== "true" || !info.email) return null;
  if (Number(info.exp) * 1000 < Date.now()) return null;
  return {
    email: String(info.email).toLowerCase(),
    nombre: String(info.given_name || info.name || "").slice(0, 60),
    foto: typeof info.picture === "string" ? info.picture : "",
  };
}

// ---------------------------------------------------------------------------
// Sesión propia firmada (HMAC), dura 30 días
// ---------------------------------------------------------------------------
function secreto() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new ErrorApi("Falta SESSION_SECRET (32+ caracteres) en Vercel", 500);
  return s;
}
const b64 = (buf) => Buffer.from(buf).toString("base64url");

export function firmarSesion(email) {
  const datos = b64(JSON.stringify({ e: email, x: Math.floor(Date.now() / 1000) + DURACION_SESION_S }));
  const firma = b64(crypto.createHmac("sha256", secreto()).update(datos).digest());
  return { token: `${datos}.${firma}`, expira: Date.now() + DURACION_SESION_S * 1000 };
}

export function leerSesion(req) {
  const auth = req.headers.authorization || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  const [datos, firma] = token.split(".");
  if (!datos || !firma || token.length > 1000) return null;
  const esperada = b64(crypto.createHmac("sha256", secreto()).update(datos).digest());
  const a = Buffer.from(firma);
  const b = Buffer.from(esperada);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const { e, x } = JSON.parse(Buffer.from(datos, "base64url").toString());
    if (typeof e !== "string" || x * 1000 < Date.now()) return null;
    return { email: e };
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Límite de uso en memoria (freno básico por instancia)
// ---------------------------------------------------------------------------
const usos = new Map();
export function dentroDelLimite(email) {
  const limite = Number(process.env.LIMITE_POR_HORA) || 40;
  const ahora = Date.now();
  const recientes = (usos.get(email) || []).filter((t) => ahora - t < 3600_000);
  if (recientes.length >= limite) {
    usos.set(email, recientes);
    return false;
  }
  recientes.push(ahora);
  usos.set(email, recientes);
  return true;
}

// ---------------------------------------------------------------------------
// IA: DeepSeek principal, Gemini de respaldo
// ---------------------------------------------------------------------------
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

async function conTiempo(url, opciones, ms) {
  const control = new AbortController();
  const reloj = setTimeout(() => control.abort(), ms);
  try {
    return await fetch(url, { ...opciones, signal: control.signal });
  } catch (e) {
    if (e.name === "AbortError") throw new ErrorApi("La IA tardó demasiado", 504);
    throw new ErrorApi("Sin conexión con la IA", 503);
  } finally {
    clearTimeout(reloj);
  }
}

async function deepseek(sistema, prompt, maxTokens) {
  const clave = process.env.DEEPSEEK_API_KEY;
  if (!clave) throw new ErrorApi("Sin clave de DeepSeek", 503);
  const modelo = process.env.DEEPSEEK_MODEL || "deepseek-flash";
  for (let intento = 1; intento <= 2; intento++) {
    const r = await conTiempo(
      "https://api.deepseek.com/chat/completions",
      {
        method: "POST",
        headers: { Authorization: `Bearer ${clave}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: modelo,
          messages: [
            { role: "system", content: sistema },
            { role: "user", content: prompt },
          ],
          response_format: { type: "json_object" },
          temperature: 0.7,
          max_tokens: maxTokens,
          stream: false,
        }),
      },
      45000
    );
    // Clasificar por código HTTP, no por palabras
    if (r.status === 401 || r.status === 402) throw new ErrorApi(`DeepSeek HTTP ${r.status}`, 503);
    if (r.status === 429 || r.status >= 500) {
      if (intento < 2) {
        await esperar(1500);
        continue;
      }
      throw new ErrorApi(`DeepSeek ocupado (HTTP ${r.status})`, 503);
    }
    if (!r.ok) throw new ErrorApi(`DeepSeek HTTP ${r.status}`, 502);
    const d = await r.json();
    const c = d.choices?.[0];
    if (c?.finish_reason === "length") throw new ErrorApi("Respuesta cortada", 502);
    if (typeof c?.message?.content === "string" && c.message.content.trim()) {
      return { texto: c.message.content, modelo };
    }
  }
  throw new ErrorApi("DeepSeek no entregó texto", 502);
}

async function gemini(sistema, prompt, maxTokens) {
  const clave = process.env.GEMINI_API_KEY;
  if (!clave) throw new ErrorApi("Sin clave de Gemini", 503);
  const modelo = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const r = await conTiempo(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelo)}:generateContent`,
    {
      method: "POST",
      headers: { "x-goog-api-key": clave, "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: sistema }] },
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.7,
          maxOutputTokens: maxTokens,
        },
      }),
    },
    45000
  );
  if (r.status === 429) throw new ErrorApi("Cupo de Gemini agotado", 503);
  if (!r.ok) throw new ErrorApi(`Gemini HTTP ${r.status}`, 503);
  const d = await r.json();
  const cand = d.candidates?.[0];
  if (cand?.finishReason === "MAX_TOKENS") throw new ErrorApi("Respuesta cortada", 502);
  const texto = (cand?.content?.parts || [])
    .filter((p) => !p.thought && typeof p.text === "string")
    .map((p) => p.text)
    .join("");
  if (!texto.trim()) throw new ErrorApi("Gemini no entregó texto", 502);
  return { texto, modelo };
}

async function groq(sistema, prompt, maxTokens) {
  const clave = process.env.GROQ_API_KEY;
  if (!clave) throw new ErrorApi("Sin clave de Groq", 503);
  const modelo = process.env.GROQ_MODEL || "llama-3.3-70b-versatile";
  const r = await conTiempo(
    "https://api.groq.com/openai/v1/chat/completions",
    {
      method: "POST",
      headers: { Authorization: `Bearer ${clave}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: modelo,
        messages: [
          { role: "system", content: sistema },
          { role: "user", content: prompt },
        ],
        response_format: { type: "json_object" },
        temperature: 0.7,
        max_tokens: Math.min(maxTokens, 32000),
      }),
    },
    45000
  );
  if (r.status === 429) throw new ErrorApi("Cupo de Groq agotado", 503);
  if (!r.ok) throw new ErrorApi(`Groq HTTP ${r.status}`, 503);
  const d = await r.json();
  const c = d.choices?.[0];
  if (c?.finish_reason === "length") throw new ErrorApi("Respuesta cortada", 502);
  if (typeof c?.message?.content !== "string" || !c.message.content.trim()) throw new ErrorApi("Groq no entregó texto", 502);
  return { texto: c.message.content, modelo };
}

/** Pide JSON a DeepSeek; si falla, a Gemini; si falla, a Groq. Devuelve { datos, modelo }. */
export async function pedirJSON(sistema, prompt, maxTokens) {
  const errores = [];
  for (const proveedor of [deepseek, gemini, groq]) {
    try {
      const { texto, modelo } = await proveedor(sistema, prompt, maxTokens);
      return { datos: extraerJSON(texto), modelo };
    } catch (e) {
      errores.push(e.message);
    }
  }
  console.error("IA sin respuesta:", errores.join(" | "));
  throw new ErrorApi("La IA no está disponible ahora. Sigue con el banco de preguntas.", 503);
}

function extraerJSON(texto) {
  const limpio = texto.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "").trim();
  const m = limpio.match(/\{[\s\S]*\}/);
  try {
    return JSON.parse(m ? m[0] : limpio);
  } catch {
    throw new ErrorApi("JSON inválido", 502);
  }
}

// ---------------------------------------------------------------------------
// Base de datos: Cloudflare D1 por su API HTTP (nunca desde el navegador)
// ---------------------------------------------------------------------------
let esquemaListo = null;

/** Ejecuta una consulta SQL con parámetros (?) y devuelve las filas. */
export async function sql(consulta, params = []) {
  // La primera vez que arranca la función, crea las tablas si no existen
  if (!esquemaListo) esquemaListo = consultar(ESQUEMA, []).catch((e) => { esquemaListo = null; throw e; });
  await esquemaListo;
  return consultar(consulta, params);
}

async function consultar(consulta, params) {
  const cuenta = process.env.CLOUDFLARE_ACCOUNT_ID;
  const base = process.env.CLOUDFLARE_D1_ID;
  const token = process.env.CLOUDFLARE_API_TOKEN;
  if (!cuenta || !base || !token) throw new ErrorApi("Falta configurar Cloudflare D1 en Vercel", 500);
  let r;
  try {
    r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${cuenta}/d1/database/${base}/query`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      // La API de D1 recibe los parámetros como texto; SQLite los convierte al tipo de cada columna.
      // Un null se manda como "" y la consulta usa NULLIF(?, '') donde la columna admite NULL.
      body: JSON.stringify({ sql: consulta, params: params.map((p) => (p === null || p === undefined ? "" : String(p))) }),
    });
  } catch {
    throw new ErrorApi("La base de datos no responde", 503);
  }
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.success) {
    console.error("D1", r.status, JSON.stringify(d.errors || d).slice(0, 300));
    throw new ErrorApi("Error de base de datos", 503);
  }
  return d.result?.[0]?.results || [];
}

export const ahora = () => new Date().toISOString();
export const nuevoId = () => crypto.randomUUID();

export async function registrar(email, tipo, detalle = "") {
  try {
    await sql("INSERT INTO actividad (email, tipo, detalle) VALUES (?, ?, ?)", [email, tipo, String(detalle).slice(0, 200)]);
  } catch {
    /* la bitácora no debe botar la acción principal */
  }
}

/** Sesión válida + fila del usuario. Con aprobado: exige estado "aprobado". Con admin: exige rol admin. */
export async function usuarioDe(req, { aprobado = true, admin = false } = {}) {
  const s = leerSesion(req);
  if (!s) throw new ErrorApi("Tu sesión venció. Vuelve a entrar con Google.", 401);
  const [u] = await sql("SELECT * FROM usuarios WHERE email = ?", [s.email]);
  if (!u) throw new ErrorApi("Tu cuenta no existe. Vuelve a entrar con Google.", 401);
  if (admin && !(u.rol === "admin" && u.estado === "aprobado")) throw new ErrorApi("Solo el administrador puede ver esto.", 403);
  if (aprobado && u.estado !== "aprobado") throw new ErrorApi("Tu cuenta aún no está aprobada.", 403);
  return u;
}
