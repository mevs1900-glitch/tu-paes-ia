/**
 * Cliente de IA de Tu PAES IA. El navegador no conoce ninguna clave:
 * pide las preguntas a /api/preguntas con la sesión propia del alumno.
 */
import type { Question, Subject } from "@/data/types";
import type { Audiencia } from "./pruebas";
import { cerrarSesion, leerUsuario } from "./sesion";

export class AIError extends Error {
  constructor(message: string, public readonly code: "auth" | "limite" | "red" | "servidor") {
    super(message);
    this.name = "AIError";
  }
}

export interface Pedido {
  prueba: Subject;
  modulo?: string;
  audiencia: Audiencia;
  nivel: number;
  cantidad: number;
  vistas: string[];
}

export async function pedirPreguntas(p: Pedido): Promise<{ questions: Question[]; model: string }> {
  const u = leerUsuario();
  if (!u) throw new AIError("Tu sesión venció. Vuelve a entrar con Google.", "auth");
  const control = new AbortController();
  const reloj = setTimeout(() => control.abort(), 100000);
  let r: Response;
  try {
    r = await fetch("/api/preguntas", {
      method: "POST",
      signal: control.signal,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${u.token}` },
      body: JSON.stringify(p),
    });
  } catch {
    throw new AIError("Sin conexión con el servidor de preguntas.", "red");
  } finally {
    clearTimeout(reloj);
  }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) {
    if (r.status === 403) throw new AIError(d.error || "Tu cuenta aún no está aprobada.", "auth");
    if (r.status === 401) {
      cerrarSesion();
      throw new AIError(d.error || "Tu sesión venció.", "auth");
    }
    throw new AIError(d.error || `Error del servidor (${r.status})`, r.status === 429 ? "limite" : "servidor");
  }
  if (!Array.isArray(d.questions) || !d.questions.length) throw new AIError("La IA no entregó preguntas.", "servidor");
  return { questions: d.questions as Question[], model: String(d.model || "IA") };
}
