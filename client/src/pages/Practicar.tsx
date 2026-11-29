import { useState } from "react";
import { Link, Redirect, useLocation } from "wouter";
import { Cabecera } from "@/components/Marca";
import { useQuiz } from "@/contexts/QuizContext";
import { MODULOS_CIENCIAS, nombreNivel, prueba as buscarPrueba } from "@/lib/pruebas";
import { preferencias } from "@/lib/progreso";
import { leerUsuario } from "@/lib/sesion";

type Opcion = { id: string; titulo: string; detalle: string; modo: "practica" | "ensayo"; cantidad: number; segundos: number | null };

export default function Practicar({ id }: { id: string }) {
  const u = leerUsuario();
  const p = buscarPrueba(id);
  const quiz = useQuiz();
  const [, ir] = useLocation();
  const [modulo, setModulo] = useState("comun");
  if (!u) return <Redirect to="/" />;
  if (u.estado !== "aprobado") return <Redirect to="/pendiente" />;
  if (!p) return <Redirect to="/panel" />;

  const pref = preferencias(u.email) ?? { audiencia: "media" as const, nivel: 4 };
  const segPorPregunta = (p.minutos * 60) / p.preguntas;
  const opciones: Opcion[] = [
    { id: "p10", titulo: "Práctica corta", detalle: "10 preguntas, sin reloj, explicación al instante", modo: "practica", cantidad: 10, segundos: null },
    { id: "p20", titulo: "Práctica larga", detalle: "20 preguntas, sin reloj, explicación al instante", modo: "practica", cantidad: 20, segundos: null },
    { id: "e20", titulo: "Ensayo corto", detalle: `20 preguntas con ${Math.round((20 * segPorPregunta) / 60)} minutos, resultados al final`, modo: "ensayo", cantidad: 20, segundos: Math.round(20 * segPorPregunta) },
    { id: "ec", titulo: "Ensayo completo", detalle: `${p.preguntas} preguntas con ${Math.floor(p.minutos / 60)} h ${p.minutos % 60 ? `${p.minutos % 60} min` : ""}, como el día de la prueba`, modo: "ensayo", cantidad: p.preguntas, segundos: p.minutos * 60 },
  ];

  const empezar = (o: Opcion) => {
    quiz.comenzar(
      { prueba: p.id, modulo: p.id === "ciencias" ? modulo : undefined, audiencia: pref.audiencia, nivel: pref.nivel, modo: o.modo, cantidad: o.cantidad, segundos: o.segundos },
      u.email
    );
    ir("/quiz");
  };

  return (
    <>
      <Cabecera />
      <main className="tp-wrap" style={{ paddingTop: 32, paddingBottom: 96 }}>
        <Link href="/panel" className="tp-enlace">← Volver al panel</Link>
        <div className="flex items-center gap-4" style={{ marginTop: 18 }}>
          <span aria-hidden="true" style={{ width: 40, height: 40, borderRadius: 99, background: p.color, flex: "none" }} />
          <h1 className="tp-h2">{p.nombre}</h1>
        </div>
        <p className="tp-lead tp-suave" style={{ marginTop: 16 }}>
          Nivel: {nombreNivel(pref.audiencia, pref.nivel)} ({pref.audiencia === "media" ? "enseñanza media" : "egresados"}).{" "}
          <Link href="/panel" className="tp-enlace" style={{ fontSize: "inherit" }}>Cambiar</Link>
        </p>

        {p.id === "ciencias" && (
          <section aria-labelledby="t-mod" style={{ marginTop: 36 }}>
            <h2 id="t-mod" style={{ fontSize: 20, fontWeight: 600 }}>Módulo</h2>
            <div className="tp-chips" role="group" aria-label="Módulo de Ciencias" style={{ marginTop: 12 }}>
              {MODULOS_CIENCIAS.map((m) => (
                <button key={m.id} className="tp-chip" aria-pressed={modulo === m.id} onClick={() => setModulo(m.id)}>{m.nombre}</button>
              ))}
            </div>
          </section>
        )}

        <section aria-labelledby="t-modo" style={{ marginTop: 40 }}>
          <h2 id="t-modo" style={{ fontSize: 20, fontWeight: 600 }}>¿Cómo quieres practicar?</h2>
          <div className="grid gap-3" style={{ marginTop: 14, gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))" }}>
            {opciones.map((o) => (
              <button key={o.id} onClick={() => empezar(o)} className="text-left" style={{ background: o.modo === "ensayo" ? p.color : "#fff", color: o.modo === "ensayo" ? "#fff" : "var(--tinta)", border: 0, padding: "26px 24px", minHeight: 150, cursor: "pointer", display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 14 }}>
                <span style={{ fontSize: 26, fontWeight: 800, letterSpacing: "-0.02em", lineHeight: 1.05 }}>{o.titulo}</span>
                <span style={{ fontSize: 16 }}>{o.detalle}</span>
              </button>
            ))}
          </div>
          <p className="tp-suave" style={{ marginTop: 18, fontSize: 16, maxWidth: 680 }}>
            Las preguntas se crean con IA en el momento: la primera tanda tarda unos segundos y el resto del ensayo se carga mientras respondes. Si la IA no responde, practicas con el banco de preguntas.
          </p>
        </section>
      </main>
    </>
  );
}
