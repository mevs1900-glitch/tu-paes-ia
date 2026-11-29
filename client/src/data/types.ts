// Tipos compartidos del banco de preguntas y de la IA

/** Pruebas PAES. "lenguaje" = Competencia Lectora y "matematicas" = M1 (nombres heredados). */
export type Subject = "lenguaje" | "matematicas" | "m2" | "ciencias" | "historia";
/** Nivel 1 a 4 (en egresados se usan 1 a 3). */
export type Level = 1 | 2 | 3 | 4;

/** Unidad del temario oficial DEMRE que evalúa la pregunta */
export interface Fuente {
  eje: string;
  unidad: string;
  documento: string;
  url: string;
}

export interface Question {
  id: string;
  subject: Subject;
  level: Level;
  text: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
  /** "manual" = banco escrito a mano, "ai" = generada por IA */
  source?: "manual" | "ai";
  /** Eje o habilidad (ej. "álgebra y funciones", "interpretar") */
  topic?: string;
  /** Unidad del temario oficial que respalda la pregunta */
  fuente?: Fuente;
  /** true si una segunda revisión independiente confirmó la respuesta */
  verificada?: boolean;
}
