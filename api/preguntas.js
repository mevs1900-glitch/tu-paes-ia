/**
 * /api/preguntas — genera preguntas de práctica PAES con IA (DeepSeek; Gemini de respaldo).
 * Requiere la sesión propia (ver /api/sesion). Nunca recibe datos personales del alumno.
 */
import { listaUnidades, fuenteDe } from "./_temarios.js";
import {
  usuarioDe,
  dentroDelLimite,
  pedirJSON,
  leerCuerpo,
  responderError,
  ErrorApi,
} from "./_comun.js";

const MAX_POR_LLAMADA = 20;

const PRUEBAS = {
  lenguaje: {
    nombre: "Competencia Lectora",
    guia: `Evalúa tres habilidades: localizar información, interpretar (inferir, sintetizar, relacionar) y evaluar (juzgar argumentos, propósito y recursos del texto).
- Cada pregunta trae su propio texto breve escrito por ti (3 a 7 oraciones), de los tipos que indica el temario: no literarios expositivos o argumentativos (artículo de divulgación, crónica, reportaje, ensayo, instructivo, reseña) o literarios narrativos (cuento).
- La respuesta correcta se deduce del texto, nunca de la opinión. No atribuyas citas a autores reales.`,
  },
  matematicas: {
    nombre: "Competencia Matemática 1 (M1)",
    guia: `Prueba de matemática general para la vida cotidiana.
- Una sola respuesta correcta, verificada paso a paso. Contextos cotidianos chilenos cuando sea natural (pesos chilenos).
- Usa solo los contenidos de las unidades listadas abajo.`,
  },
  m2: {
    nombre: "Competencia Matemática 2 (M2)",
    guia: `Prueba de mayor exigencia: usa solo las unidades listadas abajo.
- Incluye algunas preguntas de Suficiencia de Datos con las alternativas clásicas: (1) por sí sola, (2) por sí sola, ambas juntas, cada una por sí sola, se requiere información adicional (adaptadas a 4 alternativas).`,
  },
  ciencias: {
    nombre: "Ciencias",
    guia: `Prueba de Ciencias de la PAES: Biología, Física y Química, con habilidades de pensamiento científico (observar y plantear preguntas, planificar una investigación, procesar y analizar evidencia, evaluar, comunicar).`,
  },
  historia: {
    nombre: "Historia y Ciencias Sociales",
    guia: `Ejes según el temario: Historia (Mundo, América y Chile, siglos XIX y XX), Formación ciudadana (sociedad democrática) y Sistema económico (funcionamiento del sistema económico y derechos laborales).
- Evalúa pensamiento temporal y espacial, análisis de fuentes (incluye una fuente breve escrita por ti cuando ayude, sin atribuirla a autores reales) y pensamiento crítico. Solo hechos históricos ampliamente establecidos, sin opiniones políticas.`,
  },
};

const MODULOS = {
  comun: "Mezcla Biología, Física y Química del módulo común.",
  biologia: "Enfócate en Biología (célula, genética, evolución, organismo y ambiente, sistemas del cuerpo humano).",
  fisica: "Enfócate en Física (ondas, luz, sonido, fuerza y movimiento, energía, electricidad, Tierra y universo).",
  quimica: "Enfócate en Química (estructura atómica, tabla periódica, enlace, reacciones, estequiometría, soluciones, química orgánica).",
};

const NIVELES_MEDIA = {
  1: "estudiante de 1° medio (14-15 años): contenidos de 1° medio, dificultad inicial",
  2: "estudiante de 2° medio (15-16 años): contenidos hasta 2° medio, dificultad intermedia",
  3: "estudiante de 3° medio (16-17 años): contenidos hasta 3° medio, dificultad avanzada",
  4: "estudiante de 4° medio: nivel PAES real, dificultad completa",
};
const NIVELES_EGRESADOS = {
  1: "egresado que retoma después de un tiempo: preguntas directas que repasan contenidos base",
  2: "egresado que quiere subir su puntaje: dificultad PAES real, media",
  3: "egresado que busca alto puntaje: las preguntas más exigentes del nivel PAES",
};

const SISTEMA =
  "Eres especialista en la PAES (Prueba de Acceso a la Educación Superior de Chile, DEMRE) y redactas preguntas de práctica originales en español de Chile. Respondes solo con JSON válido.";

function promptGeneracion({ prueba, modulo, audiencia, nivel, cantidad, vistas, unidades }) {
  const p = PRUEBAS[prueba];
  const quien = audiencia === "egresados" ? NIVELES_EGRESADOS[nivel] : NIVELES_MEDIA[nivel];
  const extra = prueba === "ciencias" ? `\n${MODULOS[modulo] || MODULOS.comun}` : "";
  const evitar = vistas.length
    ? `\n\nNo repitas ni imites estas preguntas que el alumno ya vio:\n${vistas.map((t, i) => `${i + 1}. ${t.slice(0, 100)}`).join("\n")}`
    : "";
  return `Genera EXACTAMENTE ${cantidad} preguntas de selección múltiple para la prueba ${p.nombre}, pensadas para un ${quien}.

${p.guia}${extra}${evitar}

UNIDADES DEL TEMARIO OFICIAL DEMRE (cada pregunta debe evaluar UNA de estas, indicada por su número en "unidad"):
${unidades.map((x) => `${x.n}. ${x.eje} — ${x.unidad}`).join("\n")}

REGLAS:
1. Exactamente 4 alternativas, todas distintas y plausibles. Solo UNA correcta.
2. Resuelve cada pregunta antes de escribirla. Si tienes cualquier duda, no la incluyas.
3. La explicación dice por qué la correcta es correcta (en matemática, el cálculo) y, si ayuda, por qué falla la distractora más tentadora. Máximo 60 palabras.
4. Varía los temas y reparte la alternativa correcta entre las posiciones 0, 1, 2 y 3.
5. Nada de datos personales, marcas, ni personas reales vivas.
6. Solo hechos y conceptos ampliamente establecidos en los textos escolares chilenos; nada discutible ni reciente.

Devuelve este JSON:
{"questions":[{"text":"enunciado completo","options":["","","",""],"correctAnswer":0,"explanation":"","topic":"","unidad":1}]}`;
}

function promptRevision(preguntas, nombre) {
  const lista = preguntas
    .map(
      (q, i) => `Pregunta ${i + 1}: ${q.text}
0) ${q.options[0]}
1) ${q.options[1]}
2) ${q.options[2]}
3) ${q.options[3]}
Marcada como correcta: ${q.correctAnswer}`
    )
    .join("\n---\n");
  return `Revisa estas preguntas de ${nombre}. Resuelve cada una por tu cuenta y comprueba que la marcada sea la única correcta y que el enunciado no sea ambiguo.

${lista}

Devuelve: {"evaluations":[{"valid":true}]} con un objeto por pregunta, en el mismo orden. valid es true solo si está totalmente correcta.`;
}

function preguntaValida(q) {
  if (!q || typeof q !== "object") return false;
  if (typeof q.text !== "string" || q.text.trim().length < 10 || q.text.length > 3000) return false;
  if (!Array.isArray(q.options) || q.options.length !== 4) return false;
  if (q.options.some((o) => typeof o !== "string" || !o.trim() || o.length > 400)) return false;
  if (!Number.isInteger(q.correctAnswer) || q.correctAnswer < 0 || q.correctAnswer > 3) return false;
  if (typeof q.explanation !== "string" || q.explanation.trim().length < 15) return false;
  return new Set(q.options.map((o) => o.trim().toLowerCase())).size === 4;
}

const palabras = (s) =>
  new Set(s.toLowerCase().replace(/[^\wáéíóúñü\s]/g, " ").split(/\s+/).filter((w) => w.length > 3));
function parecidas(a, b) {
  const A = palabras(a);
  const B = palabras(b);
  if (!A.size || !B.size) return false;
  let c = 0;
  A.forEach((w) => B.has(w) && c++);
  return c / Math.min(A.size, B.size) > 0.7;
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "Método no permitido" });
  try {
    const usuario = await usuarioDe(req);
    if (!dentroDelLimite(usuario.email)) {
      throw new ErrorApi("Llegaste al límite de preguntas con IA por esta hora. Sigue con el banco.", 429);
    }

    const b = leerCuerpo(req);
    const prueba = b.prueba;
    const audiencia = b.audiencia === "egresados" ? "egresados" : "media";
    const nivel = Number(b.nivel);
    const pedidas = Number(b.cantidad);
    const modulo = typeof b.modulo === "string" && MODULOS[b.modulo] ? b.modulo : "comun";
    if (!PRUEBAS[prueba]) throw new ErrorApi("Prueba no válida", 400);
    const nivelesValidos = audiencia === "egresados" ? [1, 2, 3] : [1, 2, 3, 4];
    if (!nivelesValidos.includes(nivel)) throw new ErrorApi("Nivel no válido", 400);
    if (!Number.isInteger(pedidas) || pedidas < 1 || pedidas > 100) throw new ErrorApi("Cantidad no válida", 400);
    const vistas = (Array.isArray(b.vistas) ? b.vistas : [])
      .filter((t) => typeof t === "string")
      .slice(-12)
      .map((t) => t.slice(0, 200));

    const cantidad = Math.min(pedidas, MAX_POR_LLAMADA);
    const conMargen = Math.min(cantidad + Math.ceil(cantidad * 0.4), 26);
    const largo = prueba === "lenguaje" || prueba === "historia" ? 1100 : 800;

    const unidades = listaUnidades(prueba, modulo);
    const { datos, modelo } = await pedirJSON(
      SISTEMA,
      promptGeneracion({ prueba, modulo, audiencia, nivel, cantidad: conMargen, vistas, unidades }),
      Math.min(largo * conMargen, 30000)
    );
    if (!Array.isArray(datos.questions)) throw new ErrorApi("La IA no devolvió preguntas", 502);

    let descartadas = 0;
    const buenas = [];
    for (const q of datos.questions) {
      const fuente = preguntaValida(q) ? fuenteDe(prueba, q.unidad, unidades) : null;
      if (!fuente || [...vistas, ...buenas.map((x) => x.text)].some((v) => parecidas(v, q.text))) {
        descartadas++;
        continue;
      }
      buenas.push({
        id: `ai_${Date.now()}_${buenas.length}_${Math.random().toString(36).slice(2, 7)}`,
        subject: prueba,
        level: nivel,
        text: q.text.trim(),
        options: q.options.map((o) => o.trim()),
        correctAnswer: q.correctAnswer,
        explanation: q.explanation.trim(),
        source: "ai",
        topic: (prueba === "lenguaje" ? fuente.unidad : fuente.eje).toLowerCase(),
        fuente,
        verificada: false,
      });
      if (buenas.length >= cantidad) break;
    }

    // Segunda revisión: otra llamada resuelve cada pregunta por su cuenta.
    // Solo quedan las que confirma; si la revisión falla, se entregan marcadas como no verificadas.
    let finales = buenas;
    let revisada = false;
    if (buenas.length) {
      try {
        const { datos: rev } = await pedirJSON(SISTEMA, promptRevision(buenas, PRUEBAS[prueba].nombre), 2500);
        if (Array.isArray(rev.evaluations) && rev.evaluations.length === buenas.length) {
          finales = buenas.filter((_, i) => rev.evaluations[i]?.valid === true).map((q) => ({ ...q, verificada: true }));
          descartadas += buenas.length - finales.length;
          revisada = true;
        }
      } catch (e) {
        console.warn("Revisión omitida:", e.message);
      }
    }
    if (!finales.length) throw new ErrorApi("Todas las preguntas fueron descartadas", 502);

    return res.status(200).json({ questions: finales, model: modelo, revisada, discarded: descartadas });
  } catch (e) {
    return responderError(res, e);
  }
}
