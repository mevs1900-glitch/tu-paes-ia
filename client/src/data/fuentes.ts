import type { Fuente, Question, Subject } from "./types";

/** Temarios oficiales PAES Regular 2026 (DEMRE, publicados el 19-03-2026) */
const URL = (t: string) => `https://demre.cl/publicaciones/pdf/2027-26-03-19-temario-paes-regular-${t}.pdf`;
export const DOCUMENTOS: Record<Subject, { documento: string; url: string }> = {
  lenguaje: { documento: "Temario PAES Regular 2026 · Competencia Lectora (DEMRE)", url: URL("competencia-lectora") },
  matematicas: { documento: "Temario PAES Regular 2026 · Competencia Matemática 1 (DEMRE)", url: URL("m1") },
  m2: { documento: "Temario PAES Regular 2026 · Competencia Matemática 2 (DEMRE)", url: URL("m2") },
  ciencias: { documento: "Temario PAES Regular 2026 · Ciencias (DEMRE)", url: URL("ciencias") },
  historia: { documento: "Temario PAES Regular 2026 · Historia y Ciencias Sociales (DEMRE)", url: URL("historia") },
};

// Unidad oficial de cada tema del banco manual
const MAPA: Record<string, [string, string]> = {
  // Competencia Lectora (habilidades)
  "localizar informacion": ["Habilidad", "Localizar"],
  "tipo de texto": ["Habilidad", "Interpretar"],
  "idea principal": ["Habilidad", "Interpretar"],
  inferencia: ["Habilidad", "Interpretar"],
  sintesis: ["Habilidad", "Interpretar"],
  "vocabulario contextual": ["Habilidad", "Interpretar"],
  conectores: ["Habilidad", "Interpretar"],
  "figura literaria": ["Habilidad", "Interpretar"],
  "proposito del texto": ["Habilidad", "Interpretar"],
  "proposito del autor": ["Habilidad", "Evaluar"],
  "intencion del autor": ["Habilidad", "Evaluar"],
  "evaluacion argumentos": ["Habilidad", "Evaluar"],
  // M1
  "operaciones combinadas": ["Números", "Conjunto de los números enteros y racionales"],
  "numeros enteros": ["Números", "Conjunto de los números enteros y racionales"],
  fracciones: ["Números", "Conjunto de los números enteros y racionales"],
  porcentaje: ["Números", "Porcentaje"],
  "porcentaje contexto": ["Números", "Porcentaje"],
  "porcentaje compuesto": ["Números", "Porcentaje"],
  "interes simple": ["Números", "Porcentaje"],
  "contexto financiero": ["Números", "Porcentaje"],
  potencias: ["Números", "Potencias y raíces enésimas"],
  "productos notables": ["Álgebra y funciones", "Expresiones algebraicas"],
  proporciones: ["Álgebra y funciones", "Proporcionalidad"],
  "razones y proporciones": ["Álgebra y funciones", "Proporcionalidad"],
  "ecuacion lineal": ["Álgebra y funciones", "Ecuaciones e inecuaciones de primer grado"],
  "sistema ecuaciones": ["Álgebra y funciones", "Sistemas de ecuaciones lineales (2x2)"],
  "sistemas y contexto": ["Álgebra y funciones", "Sistemas de ecuaciones lineales (2x2)"],
  "funcion lineal": ["Álgebra y funciones", "Función lineal y afín"],
  pendiente: ["Álgebra y funciones", "Función lineal y afín"],
  "funcion contexto": ["Álgebra y funciones", "Función lineal y afín"],
  "funcion cuadratica": ["Álgebra y funciones", "Función cuadrática"],
  "ecuacion cuadratica": ["Álgebra y funciones", "Función cuadrática"],
  geometria: ["Geometría", "Figuras geométricas"],
  "geometria contexto": ["Geometría", "Figuras geométricas"],
  "interpretacion grafica": ["Probabilidad y estadística", "Representación de datos a través de tablas y gráficos"],
  "interpretacion datos": ["Probabilidad y estadística", "Representación de datos a través de tablas y gráficos"],
  estadistica: ["Probabilidad y estadística", "Medidas de posición"],
  promedio: ["Probabilidad y estadística", "Medidas de posición"],
  probabilidad: ["Probabilidad y estadística", "Reglas de las probabilidades"],
  // Temas de M2 que estaban en el banco de M1
  logaritmos: ["Números", "Logaritmos"],
  "ecuacion exponencial": ["Álgebra y funciones", "Función potencia, exponencial y logarítmica"],
};
/** Temas del banco antiguo de M1 que en el temario oficial son de M2 */
export const TEMAS_M2 = ["logaritmos", "ecuacion exponencial"];

export function conFuente(q: Question): Question {
  if (q.fuente) return q;
  const m = q.topic ? MAPA[q.topic] : undefined;
  if (!m) return q;
  const doc = DOCUMENTOS[q.subject];
  const fuente: Fuente = { eje: m[0], unidad: m[1], ...doc };
  return { ...q, fuente, topic: (m[0] === "Habilidad" ? m[1] : m[0]).toLowerCase() };
}
