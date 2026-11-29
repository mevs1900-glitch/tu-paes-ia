import type { Subject } from "@/data/types";

export interface Prueba {
  id: Subject;
  nombre: string;
  corto: string;
  tipo: string;
  preguntas: number;
  minutos: number;
  /** Color propio de la prueba dentro de la app (texto blanco encima, contraste AA) */
  color: string;
  /** Tono suave para fondos */
  suave: string;
}

// Datos oficiales de la PAES regular (DEMRE): preguntas y duración
export const PRUEBAS: Prueba[] = [
  { id: "lenguaje", nombre: "Competencia Lectora", corto: "Lectora", tipo: "Obligatoria", preguntas: 65, minutos: 150, color: "#1F3A93", suave: "#E6EAF6" },
  { id: "matematicas", nombre: "Matemática M1", corto: "M1", tipo: "Obligatoria", preguntas: 65, minutos: 140, color: "#0F6E5A", suave: "#E2F1ED" },
  { id: "m2", nombre: "Matemática M2", corto: "M2", tipo: "Según la carrera", preguntas: 55, minutos: 140, color: "#5B2A86", suave: "#EFE7F6" },
  { id: "ciencias", nombre: "Ciencias", corto: "Ciencias", tipo: "Electiva", preguntas: 80, minutos: 160, color: "#8A5A00", suave: "#F7EEDC" },
  { id: "historia", nombre: "Historia y Ciencias Sociales", corto: "Historia", tipo: "Electiva", preguntas: 65, minutos: 120, color: "#A23B2A", suave: "#F6E6E3" },
];

export const prueba = (id: string) => PRUEBAS.find((p) => p.id === id);

export const MODULOS_CIENCIAS = [
  { id: "comun", nombre: "Módulo común (las tres)" },
  { id: "biologia", nombre: "Biología" },
  { id: "fisica", nombre: "Física" },
  { id: "quimica", nombre: "Química" },
] as const;

export type Audiencia = "media" | "egresados";

export const NIVELES: Record<Audiencia, { nivel: number; nombre: string; texto: string }[]> = {
  media: [
    { nivel: 1, nombre: "1° medio", texto: "Base: textos breves, operaciones y proporciones." },
    { nivel: 2, nombre: "2° medio", texto: "Inferencias, ecuaciones y geometría." },
    { nivel: 3, nombre: "3° medio", texto: "Argumentos, funciones y probabilidad." },
    { nivel: 4, nombre: "4° medio", texto: "Nivel PAES real, con ensayos completos." },
  ],
  egresados: [
    { nivel: 1, nombre: "Retomar", texto: "Contenidos base con práctica guiada." },
    { nivel: 2, nombre: "Subir puntaje", texto: "Preguntas de nivel PAES y repaso de errores." },
    { nivel: 3, nombre: "Alto puntaje", texto: "Las preguntas más exigentes." },
  ],
};

export const nombreNivel = (a: Audiencia, n: number) =>
  NIVELES[a].find((x) => x.nivel === n)?.nombre ?? "";

/** Nivel equivalente del banco manual (1-4) cuando la IA no responde */
export const nivelBanco = (a: Audiencia, n: number) => (a === "egresados" ? Math.min(4, n + 1) : n);

/** Puntaje aproximado en escala 100–1000. El DEMRE usa tablas de conversión propias. */
export const puntajeAprox = (correctas: number, total: number) =>
  total ? Math.round(100 + (900 * correctas) / total) : 100;
