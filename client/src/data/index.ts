import type { Question, Subject, Level } from "./types";
import { LENGUAJE_QUESTIONS } from "./lenguaje";
import { MATEMATICAS_QUESTIONS } from "./matematicas";
import { OTRAS_QUESTIONS } from "./otras";
import { conFuente, TEMAS_M2 } from "./fuentes";

/** Banco manual completo (respaldo cuando la IA no responde) */
export const QUESTION_BANK: Question[] = [
  ...LENGUAJE_QUESTIONS,
  // Las de logaritmos y exponenciales pasan a M2, como indica el temario oficial
  ...MATEMATICAS_QUESTIONS.map((q) => (TEMAS_M2.includes(q.topic || "") ? { ...q, subject: "m2" as const } : q)),
  ...OTRAS_QUESTIONS,
].map(conFuente);

export function shuffle<T>(arr: T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Elige hasta N preguntas del banco: primero las del nivel pedido y,
 * si faltan, las de niveles cercanos. Nunca repite.
 */
export function pickQuestions(subject: Subject, level: number, requested: number, excluir: string[] = []): Question[] {
  const pool = QUESTION_BANK.filter((q) => q.subject === subject && !excluir.includes(q.text));
  const porCercania = [0, 1, 2, 3].flatMap((d) =>
    shuffle(pool.filter((q) => Math.abs(q.level - level) === d))
  );
  return porCercania.slice(0, Math.min(requested, porCercania.length));
}

export type { Question, Subject, Level };
