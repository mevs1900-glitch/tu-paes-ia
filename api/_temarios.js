/**
 * Temarios oficiales PAES Regular 2026 (Admisión 2027), publicados por el DEMRE el 19-03-2026.
 * Cada pregunta generada debe indicar una de estas unidades; el servidor valida que exista
 * y adjunta la fuente oficial. Copiado textualmente de los PDF del DEMRE.
 */
const URL = (t) => `https://demre.cl/publicaciones/pdf/2027-26-03-19-temario-paes-regular-${t}.pdf`;

const u = (eje, unidades) => unidades.map((unidad) => ({ eje, unidad }));

export const TEMARIOS = {
  lenguaje: {
    documento: "Temario PAES Regular 2026 · Competencia Lectora (DEMRE)",
    url: URL("competencia-lectora"),
    unidades: u("Habilidad", ["Localizar", "Interpretar", "Evaluar"]),
  },
  matematicas: {
    documento: "Temario PAES Regular 2026 · Competencia Matemática 1 (DEMRE)",
    url: URL("m1"),
    unidades: [
      ...u("Números", ["Conjunto de los números enteros y racionales", "Porcentaje", "Potencias y raíces enésimas"]),
      ...u("Álgebra y funciones", ["Expresiones algebraicas", "Proporcionalidad", "Ecuaciones e inecuaciones de primer grado", "Sistemas de ecuaciones lineales (2x2)", "Función lineal y afín", "Función cuadrática"]),
      ...u("Geometría", ["Figuras geométricas", "Cuerpos geométricos", "Transformaciones isométricas", "Semejanza y proporcionalidad de figuras"]),
      ...u("Probabilidad y estadística", ["Representación de datos a través de tablas y gráficos", "Medidas de posición", "Reglas de las probabilidades"]),
    ],
  },
  m2: {
    documento: "Temario PAES Regular 2026 · Competencia Matemática 2 (DEMRE)",
    url: URL("m2"),
    unidades: [
      ...u("Números", ["Conjunto de los números reales", "Matemática financiera", "Logaritmos"]),
      ...u("Álgebra y funciones", ["Sistemas de ecuaciones lineales (2x2)", "Función potencia, exponencial y logarítmica", "Funciones Trigonométricas"]),
      ...u("Geometría", ["Homotecia de figuras planas", "Razones trigonométricas en triángulos rectángulos", "Relaciones métricas en la circunferencia", "Esferas, superficie y volumen", "Rectas en el plano"]),
      ...u("Probabilidad y estadística", ["Medidas de dispersión", "Probabilidad condicional", "Permutación y combinatoria", "Modelos probabilísticos"]),
    ],
  },
  ciencias: {
    documento: "Temario PAES Regular 2026 · Ciencias (DEMRE)",
    url: URL("ciencias"),
    unidades: [
      ...u("Biología", ["Organización, estructura y actividad celular", "Procesos y funciones biológicas", "Herencia y evolución", "Organismo y ambiente"]),
      ...u("Física", ["Ondas", "Mecánica", "Energía – Tierra", "Electricidad"]),
      ...u("Química", ["Estructura atómica", "Química orgánica", "Reacciones químicas y estequiometría"]),
    ],
  },
  historia: {
    documento: "Temario PAES Regular 2026 · Historia y Ciencias Sociales (DEMRE)",
    url: URL("historia"),
    unidades: [
      ...u("Historia: Mundo, América y Chile", [
        "Cambios políticos, económicos, sociales y culturales del siglo XIX en Europa, América y Chile",
        "Europa, América y Chile durante la primera mitad del siglo XX",
        "Segunda mitad del siglo XX y el nuevo orden internacional después de la Segunda Guerra Mundial (Europa, América y Chile)",
      ]),
      ...u("Formación ciudadana", ["Sociedad democrática"]),
      ...u("Sistema económico", ["Funcionamiento del sistema económico", "Derechos laborales"]),
    ],
  },
};

/** Lista numerada para el prompt, filtrada por módulo en Ciencias */
export function listaUnidades(prueba, modulo) {
  const ejeCiencias = { biologia: "Biología", fisica: "Física", quimica: "Química" }[modulo];
  return TEMARIOS[prueba].unidades
    .map((x, i) => ({ ...x, n: i + 1 }))
    .filter((x) => prueba !== "ciencias" || !ejeCiencias || x.eje === ejeCiencias);
}

/** Convierte el número de unidad que eligió la IA en una fuente oficial, o null si no existe */
export function fuenteDe(prueba, n, permitidas) {
  const x = permitidas.find((p) => p.n === Number(n));
  if (!x) return null;
  const t = TEMARIOS[prueba];
  return { eje: x.eje, unidad: x.unidad, documento: t.documento, url: t.url };
}
