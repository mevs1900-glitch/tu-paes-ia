import type { Question } from "./types";
import { DOCUMENTOS } from "./fuentes";

/**
 * Banco de respaldo para M2, Ciencias e Historia (se usa si la IA no responde).
 * Preguntas originales, resueltas y verificadas a mano.
 */
const q = (
  id: string, subject: Question["subject"], level: Question["level"], topic: string,
  text: string, options: string[], correctAnswer: number, explanation: string
): Question => ({ id, subject, level, topic, text, options, correctAnswer, explanation, source: "manual" });

export const OTRAS_QUESTIONS: Question[] = [
  // ---------- M2 ----------
  q("m2_1", "m2", 3, "números", "¿Cuál es el valor de log₂(32)?", ["4", "5", "6", "16"], 1,
    "log₂(32) es el exponente al que hay que elevar 2 para obtener 32. Como 2⁵ = 32, el resultado es 5."),
  q("m2_2", "m2", 4, "números", "Depositas $100.000 a un interés compuesto de 10% anual. ¿Cuánto tienes al cabo de 2 años?",
    ["$120.000", "$121.000", "$110.000", "$122.100"], 1,
    "Con interés compuesto: 100.000 · 1,1 · 1,1 = 121.000. Los $120.000 corresponden a interés simple."),
  q("m2_3", "m2", 3, "geometría", "En un triángulo rectángulo los catetos miden 3 cm y 4 cm. Si α es el ángulo opuesto al cateto de 3 cm, ¿cuánto vale sen α?",
    ["3/4", "4/5", "3/5", "5/3"], 2,
    "La hipotenusa mide 5 cm (3² + 4² = 25). El seno es cateto opuesto sobre hipotenusa: 3/5."),
  q("m2_4", "m2", 3, "probabilidad y estadística", "¿Cuál es la desviación estándar del conjunto de datos 4, 4, 4, 4?",
    ["0", "1", "4", "16"], 0,
    "Todos los datos son iguales al promedio (4), así que no hay dispersión: la desviación estándar es 0."),
  q("m2_5", "m2", 4, "probabilidad y estadística", "En un curso, 12 estudiantes juegan fútbol y 4 de ellos también juegan básquetbol. Si eliges al azar a alguien que juega fútbol, ¿cuál es la probabilidad de que también juegue básquetbol?",
    ["4/30", "1/3", "2/15", "1/4"], 1,
    "Es una probabilidad condicional: entre los 12 que juegan fútbol, 4 juegan básquetbol. 4/12 = 1/3."),
  q("m2_6", "m2", 3, "álgebra y funciones", "Una población de bacterias empieza con 500 y se duplica cada hora. ¿Cuántas hay después de 3 horas?",
    ["1.500", "3.000", "4.000", "2.000"], 2,
    "500 · 2³ = 500 · 8 = 4.000. Se multiplica por 2 en cada hora, no se suma."),
  q("m2_7", "m2", 4, "geometría", "A un cuadrado de lado 3 cm se le aplica una homotecia de razón 2. ¿Cuál es el área del cuadrado resultante?",
    ["18 cm²", "36 cm²", "12 cm²", "81 cm²"], 1,
    "El lado pasa a 6 cm, así que el área es 36 cm². Con razón k, el área se multiplica por k² = 4."),
  q("m2_8", "m2", 4, "álgebra y funciones", "Se sabe que 2x + y = 10. ¿Se puede determinar el valor de x? (1) y = 4. (2) x + y = 7.",
    ["(1) por sí sola, pero no (2)", "(2) por sí sola, pero no (1)", "Cada una por sí sola", "Se requiere información adicional"], 2,
    "Con (1): 2x + 4 = 10, x = 3. Con (2): restando las ecuaciones, x = 3. Cada afirmación basta por sí sola."),

  // ---------- Ciencias ----------
  q("ci_1", "ciencias", 1, "biología", "¿En qué organelo de la célula vegetal ocurre la fotosíntesis?",
    ["Mitocondria", "Cloroplasto", "Ribosoma", "Núcleo"], 1,
    "Los cloroplastos contienen clorofila y captan la energía de la luz. La mitocondria realiza la respiración celular."),
  q("ci_2", "ciencias", 3, "biología", "Se cruzan dos plantas heterocigotas (Aa) para un rasgo con dominancia completa. ¿Qué proporción fenotípica se espera en la descendencia?",
    ["1:1", "3:1", "1:2:1", "9:3:3:1"], 1,
    "Aa × Aa da AA, Aa, Aa y aa: tres muestran el rasgo dominante y una el recesivo, 3:1. La 1:2:1 es la proporción genotípica."),
  q("ci_3", "ciencias", 1, "física", "Un bus recorre 120 km en 2 horas. ¿Cuál es su rapidez media?",
    ["240 km/h", "60 km/h", "30 km/h", "122 km/h"], 1,
    "Rapidez media = distancia / tiempo = 120 km / 2 h = 60 km/h."),
  q("ci_4", "ciencias", 1, "física", "¿En cuál de estos medios NO se propaga el sonido?",
    ["Agua", "Acero", "Aire", "Vacío"], 3,
    "El sonido es una onda mecánica: necesita un medio material. En el vacío no hay partículas que vibren."),
  q("ci_5", "ciencias", 2, "química", "¿Cuántos protones tiene un átomo de carbono? (número atómico Z = 6)",
    ["12", "6", "14", "8"], 1,
    "El número atómico indica la cantidad de protones. 12 es el número másico del carbono-12 (protones + neutrones)."),
  q("ci_6", "ciencias", 2, "química", "En la reacción 2 H₂ + O₂ → 2 H₂O, ¿cuántas moléculas de agua se forman a partir de 4 moléculas de H₂ con oxígeno suficiente?",
    ["2", "4", "6", "8"], 1,
    "La ecuación indica que 2 moléculas de H₂ forman 2 de H₂O, en proporción 1:1. Con 4 de H₂ se forman 4 de H₂O."),
  q("ci_7", "ciencias", 2, "pensamiento científico", "Un estudiante pone plantas iguales con distintas horas de luz al día y mide cuánto crecen en un mes. ¿Cuál es la variable independiente?",
    ["El crecimiento de las plantas", "Las horas de luz", "El tipo de planta", "La duración del experimento"], 1,
    "La variable independiente es la que el investigador cambia a propósito: las horas de luz. El crecimiento es la dependiente."),
  q("ci_8", "ciencias", 3, "física", "Un objeto de 2 kg está a 10 m de altura. Con g = 10 m/s², ¿cuál es su energía potencial gravitatoria?",
    ["20 J", "200 J", "100 J", "2.000 J"], 1,
    "Ep = m · g · h = 2 · 10 · 10 = 200 J."),

  // ---------- Historia y Ciencias Sociales ----------
  q("hi_1", "historia", 1, "historia", "¿En qué año se proclamó y firmó el Acta de Independencia de Chile?",
    ["1810", "1818", "1823", "1833"], 1,
    "La independencia se proclamó en 1818. En 1810 se formó la Primera Junta Nacional de Gobierno, que no declaró la independencia."),
  q("hi_2", "historia", 2, "historia", "¿Qué hecho se considera el detonante de la Primera Guerra Mundial, en 1914?",
    ["La caída del Muro de Berlín", "El asesinato del archiduque Francisco Fernando en Sarajevo", "La invasión alemana de Polonia", "La Revolución rusa"], 1,
    "El asesinato del heredero austrohúngaro desató la guerra. La invasión de Polonia (1939) inició la Segunda Guerra Mundial."),
  q("hi_3", "historia", 1, "formación ciudadana", "¿Qué órgano del Estado de Chile está formado por la Cámara de Diputadas y Diputados y el Senado?",
    ["La Corte Suprema", "El Congreso Nacional", "El Tribunal Constitucional", "La Contraloría General de la República"], 1,
    "El Congreso Nacional es bicameral: Cámara de Diputadas y Diputados y Senado. Ejerce el poder legislativo junto al Presidente."),
  q("hi_4", "historia", 2, "economía y geografía", "¿Qué es la inflación?",
    ["La baja de los sueldos", "El aumento sostenido y generalizado de los precios", "El aumento de las exportaciones", "La subida del precio de un solo producto"], 1,
    "La inflación es un alza sostenida y generalizada del nivel de precios. Que suba un solo producto no es inflación."),
  q("hi_5", "historia", 1, "derechos laborales", "En Chile, ¿cómo se llama el documento que deja por escrito las condiciones acordadas entre un trabajador y su empleador, como el sueldo y la jornada?",
    ["Finiquito", "Contrato de trabajo", "Liquidación de sueldo", "Certificado de antecedentes"], 1,
    "El contrato de trabajo fija las condiciones de la relación laboral. El finiquito se firma al terminarla y la liquidación detalla el pago de cada mes."),
  q("hi_6", "historia", 3, "historia", "La Guerra Fría fue un conflicto principalmente entre:",
    ["Alemania y Francia", "Estados Unidos y la Unión Soviética", "Japón y China", "Reino Unido y Argentina"], 1,
    "Tras la Segunda Guerra Mundial, Estados Unidos y la URSS encabezaron dos bloques rivales, sin enfrentarse en guerra directa."),
  q("hi_7", "historia", 2, "historia", "¿Contra qué países combatió Chile en la Guerra del Pacífico (1879-1884)?",
    ["Argentina y Perú", "Perú y Bolivia", "Bolivia y Argentina", "España y Perú"], 1,
    "Chile enfrentó a la alianza de Perú y Bolivia. Al terminar, incorporó las actuales regiones de Tarapacá y Antofagasta."),
  q("hi_8", "historia", 3, "economía y geografía", "Si la demanda de un producto aumenta y la oferta se mantiene igual, lo esperable es que su precio:",
    ["Baje", "Suba", "Se mantenga igual", "Desaparezca del mercado"], 1,
    "Con más compradores para la misma cantidad disponible, el precio de equilibrio tiende a subir."),
];

/** Unidad oficial del temario DEMRE de cada pregunta de este banco */
const UNIDAD: Record<string, [string, string]> = {
  m2_1: ["Números", "Logaritmos"],
  m2_2: ["Números", "Matemática financiera"],
  m2_3: ["Geometría", "Razones trigonométricas en triángulos rectángulos"],
  m2_4: ["Probabilidad y estadística", "Medidas de dispersión"],
  m2_5: ["Probabilidad y estadística", "Probabilidad condicional"],
  m2_6: ["Álgebra y funciones", "Función potencia, exponencial y logarítmica"],
  m2_7: ["Geometría", "Homotecia de figuras planas"],
  m2_8: ["Álgebra y funciones", "Sistemas de ecuaciones lineales (2x2)"],
  ci_1: ["Biología", "Organización, estructura y actividad celular"],
  ci_2: ["Biología", "Herencia y evolución"],
  ci_3: ["Física", "Mecánica"],
  ci_4: ["Física", "Ondas"],
  ci_5: ["Química", "Estructura atómica"],
  ci_6: ["Química", "Reacciones químicas y estequiometría"],
  ci_7: ["Biología", "Procesos y funciones biológicas"],
  ci_8: ["Física", "Energía – Tierra"],
  hi_1: ["Historia: Mundo, América y Chile", "Cambios políticos, económicos, sociales y culturales del siglo XIX en Europa, América y Chile"],
  hi_2: ["Historia: Mundo, América y Chile", "Europa, América y Chile durante la primera mitad del siglo XX"],
  hi_3: ["Formación ciudadana", "Sociedad democrática"],
  hi_4: ["Sistema económico", "Funcionamiento del sistema económico"],
  hi_5: ["Sistema económico", "Derechos laborales"],
  hi_6: ["Historia: Mundo, América y Chile", "Segunda mitad del siglo XX y el nuevo orden internacional después de la Segunda Guerra Mundial (Europa, América y Chile)"],
  hi_7: ["Historia: Mundo, América y Chile", "Cambios políticos, económicos, sociales y culturales del siglo XIX en Europa, América y Chile"],
  hi_8: ["Sistema económico", "Funcionamiento del sistema económico"],
};
for (const x of OTRAS_QUESTIONS) {
  const [eje, unidad] = UNIDAD[x.id];
  x.fuente = { eje, unidad, ...DOCUMENTOS[x.subject] };
  x.topic = eje.toLowerCase();
}
