import React, { createContext, useCallback, useContext, useRef, useState } from "react";
import { pickQuestions, shuffle } from "@/data";
import type { Question, Subject } from "@/data/types";
import { AIError, pedirPreguntas } from "@/lib/aiClient";
import { type Audiencia, nivelBanco, puntajeAprox } from "@/lib/pruebas";
import { agregarErrores, agregarVistas, guardarIntento, type Intento, quitarError, vistas } from "@/lib/progreso";
import { api } from "@/lib/sesion";

export type { Question };

export interface ConfigQuiz {
  prueba: Subject;
  modulo?: string;
  audiencia: Audiencia;
  nivel: number;
  modo: "practica" | "ensayo";
  cantidad: number;
  /** Segundos de reloj en modo ensayo; null = sin reloj */
  segundos: number | null;
  /** Preguntas ya preparadas (repaso de errores): no se pide nada a la IA */
  preparadas?: Question[];
}

export type Fase = "idle" | "cargando" | "jugando" | "terminado" | "error";

interface Estado {
  config: ConfigQuiz | null;
  preguntas: Question[];
  respuestas: (number | null)[];
  marcadas: boolean[];
  indice: number;
  fase: Fase;
  fuente: "ia" | "banco" | "mixta";
  aviso: string;
  cargandoMas: boolean;
  inicio: number;
  intento: Intento | null;
}

const VACIO: Estado = {
  config: null,
  preguntas: [],
  respuestas: [],
  marcadas: [],
  indice: 0,
  fase: "idle",
  fuente: "ia",
  aviso: "",
  cargandoMas: false,
  inicio: 0,
  intento: null,
};

interface Ctx extends Estado {
  comenzar: (c: ConfigQuiz, email: string) => Promise<void>;
  responder: (opcion: number) => void;
  ir: (i: number) => void;
  marcar: () => void;
  terminar: (email: string) => void;
  reiniciar: () => void;
}

const QuizContext = createContext<Ctx | null>(null);
const LOTE = 20;
/** Primera tanda chica para empezar rápido; el resto llega en segundo plano */
const PRIMERA = 5;

export function QuizProvider({ children }: { children: React.ReactNode }) {
  const [e, setE] = useState<Estado>(VACIO);
  const corrida = useRef(0);
  const actual = useRef(e);
  actual.current = e;

  const comenzar = useCallback(async (c: ConfigQuiz, email: string) => {
    const id = ++corrida.current;
    setE({ ...VACIO, config: c, fase: "cargando" });

    if (c.preparadas?.length) {
      const qs = shuffle(c.preparadas).slice(0, c.cantidad);
      setE({ ...VACIO, config: c, preguntas: qs, respuestas: qs.map(() => null), marcadas: qs.map(() => false), fase: "jugando", fuente: "banco", inicio: Date.now() });
      return;
    }

    const yaVistas = vistas(email, c.prueba);
    let primeras: Question[] = [];
    let fuente: Estado["fuente"] = "ia";
    let aviso = "";
    try {
      const r = await pedirPreguntas({
        prueba: c.prueba, modulo: c.modulo, audiencia: c.audiencia, nivel: c.nivel,
        cantidad: Math.min(PRIMERA, c.cantidad), vistas: yaVistas.slice(-12),
      });
      primeras = r.questions;
    } catch (err) {
      aviso = err instanceof AIError ? err.message : "La IA no respondió.";
      fuente = "banco";
    }
    if (id !== corrida.current) return;

    // Si la IA entregó menos (o nada), completa con el banco manual
    const faltan = Math.min(PRIMERA, c.cantidad) - primeras.length;
    if (faltan > 0) {
      const banco = pickQuestions(c.prueba, nivelBanco(c.audiencia, c.nivel), faltan, primeras.map((q) => q.text));
      if (banco.length && primeras.length) fuente = "mixta";
      primeras = [...primeras, ...banco];
    }
    if (!primeras.length) {
      setE({ ...VACIO, config: c, fase: "error", aviso: aviso || "No hay preguntas disponibles." });
      return;
    }
    if (fuente === "banco" && aviso) aviso += " Mientras tanto, practicas con el banco de preguntas.";

    setE({
      ...VACIO, config: c, preguntas: primeras, respuestas: primeras.map(() => null),
      marcadas: primeras.map(() => false), fase: "jugando", fuente, aviso,
      cargandoMas: fuente !== "banco" && primeras.length < c.cantidad, inicio: Date.now(),
    });

    // Carga en segundo plano el resto de las preguntas (ensayos largos)
    if (fuente === "banco") return;
    let total = primeras.length;
    let textos = [...yaVistas, ...primeras.map((q) => q.text)];
    while (total < c.cantidad && id === corrida.current) {
      try {
        const r = await pedirPreguntas({
          prueba: c.prueba, modulo: c.modulo, audiencia: c.audiencia, nivel: c.nivel,
          cantidad: Math.min(LOTE, c.cantidad - total), vistas: textos.slice(-12),
        });
        if (id !== corrida.current) return;
        const nuevas = r.questions.slice(0, c.cantidad - total);
        total += nuevas.length;
        textos = [...textos, ...nuevas.map((q) => q.text)];
        setE((s) => s.fase !== "jugando" ? s : {
          ...s,
          preguntas: [...s.preguntas, ...nuevas],
          respuestas: [...s.respuestas, ...nuevas.map(() => null)],
          marcadas: [...s.marcadas, ...nuevas.map(() => false)],
        });
      } catch {
        break;
      }
    }
    if (id === corrida.current) setE((s) => ({ ...s, cargandoMas: false }));
  }, []);

  const responder = useCallback((opcion: number) => {
    setE((s) => {
      if (s.fase !== "jugando") return s;
      if (s.config?.modo === "practica" && s.respuestas[s.indice] !== null) return s;
      const respuestas = [...s.respuestas];
      respuestas[s.indice] = opcion;
      return { ...s, respuestas };
    });
  }, []);

  const ir = useCallback((i: number) => {
    setE((s) => ({ ...s, indice: Math.max(0, Math.min(s.preguntas.length - 1, i)) }));
  }, []);

  const marcar = useCallback(() => {
    setE((s) => {
      const marcadas = [...s.marcadas];
      marcadas[s.indice] = !marcadas[s.indice];
      return { ...s, marcadas };
    });
  }, []);

  const terminar = useCallback((email: string) => {
    corrida.current++; // detiene la carga en segundo plano
    const s = actual.current;
    if (!s.config || s.fase !== "jugando") return;
    const c = s.config;
    // En práctica solo cuentan las preguntas que alcanzó a responder
    const n = c.modo === "practica" ? Math.max(1, s.respuestas.filter((r) => r !== null).length) : s.preguntas.length;
    const ejes: Intento["ejes"] = {};
    let correctas = 0;
    let omitidas = 0;
    const falladas: Question[] = [];
    s.preguntas.forEach((q, i) => {
      const r = s.respuestas[i];
      if (c.modo === "practica" && r === null) return;
      const eje = q.topic || "general";
      ejes[eje] = ejes[eje] || { ok: 0, total: 0 };
      ejes[eje].total++;
      if (r === null) omitidas++;
      else if (r === q.correctAnswer) {
        correctas++;
        ejes[eje].ok++;
      } else falladas.push(q);
    });
    const intento: Intento = {
      id: `${Date.now()}`, fecha: Date.now(), prueba: c.prueba, modulo: c.modulo,
      audiencia: c.audiencia, nivel: c.nivel, modo: c.modo, total: n, correctas, omitidas,
      puntaje: puntajeAprox(correctas, n), segundos: Math.round((Date.now() - s.inicio) / 1000), ejes,
    };
    if (!c.preparadas) {
      guardarIntento(email, intento);
      agregarVistas(email, c.prueba, s.preguntas.map((q) => q.text));
      // Copia en la base de datos para que el administrador vea el avance
      api("progreso", { method: "POST", body: { tipo: "intento", intento } }).catch(() => {});
    }
    agregarErrores(email, falladas);
    if (c.preparadas) {
      s.preguntas.forEach((q, i) => s.respuestas[i] === q.correctAnswer && quitarError(email, q.text));
    }
    setE({ ...s, fase: "terminado", intento, cargandoMas: false });
  }, []);

  const reiniciar = useCallback(() => {
    corrida.current++;
    setE(VACIO);
  }, []);

  return (
    <QuizContext.Provider value={{ ...e, comenzar, responder, ir, marcar, terminar, reiniciar }}>
      {children}
    </QuizContext.Provider>
  );
}

export function useQuiz() {
  const c = useContext(QuizContext);
  if (!c) throw new Error("useQuiz fuera de QuizProvider");
  return c;
}
