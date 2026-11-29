import type { Question, Subject } from "@/data/types";
import type { Audiencia } from "./pruebas";
import { api } from "./sesion";

export interface Intento {
  id: string;
  fecha: number;
  prueba: Subject;
  modulo?: string;
  audiencia: Audiencia;
  nivel: number;
  modo: "practica" | "ensayo";
  total: number;
  correctas: number;
  omitidas: number;
  puntaje: number;
  segundos: number;
  ejes: Record<string, { ok: number; total: number }>;
}

export interface Preferencias {
  audiencia: Audiencia;
  nivel: number;
}

const clave = (email: string, k: string) => `tu_paes_ia:${email}:${k}`;

function leer<T>(k: string, defecto: T): T {
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : defecto;
  } catch {
    return defecto;
  }
}
function guardar(k: string, v: unknown) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* almacenamiento lleno o bloqueado: no es crítico */
  }
}

export const historial = (email: string) => leer<Intento[]>(clave(email, "historial"), []);

export function guardarIntento(email: string, i: Intento) {
  guardar(clave(email, "historial"), [i, ...historial(email)].slice(0, 200));
}

export const preferencias = (email: string) =>
  leer<Preferencias | null>(clave(email, "preferencias"), null);
export const guardarPreferencias = (email: string, p: Preferencias) =>
  guardar(clave(email, "preferencias"), p);

/** Textos de preguntas ya vistas por prueba, para pedir a la IA que no repita */
export const vistas = (email: string, prueba: Subject) =>
  leer<string[]>(clave(email, `vistas_${prueba}`), []);
export function agregarVistas(email: string, prueba: Subject, textos: string[]) {
  guardar(clave(email, `vistas_${prueba}`), [...vistas(email, prueba), ...textos].slice(-60));
}

/** Preguntas falladas, para el repaso */
export const errores = (email: string) => leer<Question[]>(clave(email, "errores"), []);
export function agregarErrores(email: string, qs: Question[]) {
  const actuales = errores(email).filter((e) => !qs.some((q) => q.text === e.text));
  guardar(clave(email, "errores"), [...qs, ...actuales].slice(0, 80));
}
export function quitarError(email: string, texto: string) {
  guardar(clave(email, "errores"), errores(email).filter((e) => e.text !== texto));
}

export function reportar(email: string, q: Question, motivo: string) {
  api("progreso", { method: "POST", body: { tipo: "reporte", prueba: q.subject, motivo, pregunta: q } }).catch(() => {});
  const k = clave(email, "reportadas");
  guardar(k, [{ ...q, motivo, fecha: Date.now() }, ...leer<unknown[]>(k, [])].slice(0, 100));
}

/** Copia descargable de todo el progreso (respaldo, regla 12 del manual) */
export function exportar(email: string) {
  const datos = {
    email,
    exportado: new Date().toISOString(),
    historial: historial(email),
    errores: errores(email),
  };
  const blob = new Blob([JSON.stringify(datos, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `tu-paes-ia-progreso-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
}

/** Historial desde la base de datos (todos los equipos). Si falla, usa el del navegador. */
export async function historialServidor(email: string): Promise<Intento[]> {
  try {
    const d = await api<{ intentos: any[] }>("progreso");
    const lista: Intento[] = d.intentos.map((i) => ({
      id: i.id, fecha: new Date(i.fecha).getTime(), prueba: i.prueba, modulo: i.modulo ?? undefined,
      audiencia: i.audiencia, nivel: i.nivel, modo: i.modo, total: i.total, correctas: i.correctas,
      omitidas: i.omitidas, puntaje: i.puntaje, segundos: i.segundos, ejes: i.ejes || {},
    }));
    guardar(clave(email, "historial"), lista);
    return lista;
  } catch {
    return historial(email);
  }
}
