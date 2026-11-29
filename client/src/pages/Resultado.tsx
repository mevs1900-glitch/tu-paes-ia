import { useState } from "react";
import { Link, Redirect, useLocation } from "wouter";
import { Cabecera, Respaldo } from "@/components/Marca";
import { useQuiz } from "@/contexts/QuizContext";
import { prueba as buscarPrueba } from "@/lib/pruebas";
import { leerUsuario } from "@/lib/sesion";
import { BarraPuntaje } from "./Panel";

const duracion = (s: number) => (s >= 3600 ? `${Math.floor(s / 3600)} h ${Math.floor((s % 3600) / 60)} min` : `${Math.floor(s / 60)} min ${s % 60} s`);

export default function Resultado() {
  const u = leerUsuario();
  const q = useQuiz();
  const [, ir] = useLocation();
  const [todas, setTodas] = useState(false);
  if (!u) return <Redirect to="/" />;
  if (q.fase !== "terminado" || !q.intento || !q.config) return <Redirect to="/panel" />;
  const r = q.intento;
  const c = q.config;
  const p = buscarPrueba(r.prueba)!;
  const practica = c.modo === "practica";

  const filas = q.preguntas
    .map((preg, i) => ({ preg, i, resp: q.respuestas[i] }))
    .filter(({ resp }) => !(practica && resp === null))
    .filter(({ preg, resp }) => todas || resp !== preg.correctAnswer);

  return (
    <>
      <Cabecera />
      <main className="tp-wrap" style={{ paddingTop: 32, paddingBottom: 96 }}>
        <p className="tp-suave" style={{ fontSize: 17 }}>{p.nombre} · {practica ? "Práctica" : "Ensayo"}</p>
        <section className="flex flex-wrap gap-10 items-end" style={{ marginTop: 10 }}>
          <div className="tp-entra" style={{ flex: "1 1 320px" }}>
            <h1 className="tp-num" style={{ fontSize: "clamp(80px, 12vw, 160px)", fontWeight: 800, letterSpacing: "-0.05em", lineHeight: 0.9, color: p.color }}>
              {r.puntaje}
            </h1>
            <p className="tp-lead" style={{ marginTop: 10 }}>puntos aproximados, en la escala de 100 a 1.000</p>
          </div>
          <dl className="grid gap-x-10 gap-y-4 tp-entra tp-entra-2" style={{ flex: "1 1 320px", gridTemplateColumns: "repeat(3, auto)" }}>
            <div><dt className="tp-suave" style={{ fontSize: 15 }}>Correctas</dt><dd className="tp-num" style={{ margin: 0, fontSize: 32, fontWeight: 800 }}>{r.correctas}/{r.total}</dd></div>
            <div><dt className="tp-suave" style={{ fontSize: 15 }}>Omitidas</dt><dd className="tp-num" style={{ margin: 0, fontSize: 32, fontWeight: 800 }}>{r.omitidas}</dd></div>
            <div><dt className="tp-suave" style={{ fontSize: 15 }}>Tiempo</dt><dd className="tp-num" style={{ margin: 0, fontSize: 24, fontWeight: 800, paddingTop: 6 }}>{duracion(r.segundos)}</dd></div>
          </dl>
        </section>
        <div style={{ marginTop: 28 }}>
          <BarraPuntaje puntaje={r.puntaje} color={p.color} />
          <div className="flex justify-between tp-suave tp-num" style={{ fontSize: 14, marginTop: 6 }}><span>100</span><span>550</span><span>1.000</span></div>
        </div>
        <p className="tp-suave" style={{ marginTop: 14, fontSize: 15, maxWidth: 720 }}>
          Es una estimación proporcional a tus respuestas correctas. El DEMRE convierte los resultados con tablas propias de cada prueba, así que tu puntaje oficial puede ser distinto.
        </p>

        <div className="flex flex-wrap gap-3" style={{ marginTop: 32 }}>
          {!c.preparadas && (
            <button className="tp-btn" style={{ background: p.color }} onClick={() => { q.comenzar(c, u.email); ir("/quiz"); }}>Otra vez, preguntas nuevas</button>
          )}
          <Link href="/panel" className="tp-btn tp-btn-sec">Volver al panel</Link>
        </div>

        {Object.keys(r.ejes).length > 0 && (
          <section aria-labelledby="t-ejes" style={{ marginTop: 64 }}>
            <h2 id="t-ejes" className="tp-h3">Por eje</h2>
            <div className="flex flex-col gap-4" style={{ marginTop: 20, maxWidth: 720 }}>
              {Object.entries(r.ejes).map(([eje, v]) => (
                <div key={eje}>
                  <div className="flex justify-between" style={{ fontSize: 17 }}>
                    <span style={{ fontWeight: 600, textTransform: "capitalize" }}>{eje}</span>
                    <span className="tp-num">{v.ok} de {v.total}</span>
                  </div>
                  <div className="tp-barra" style={{ marginTop: 6 }}><span style={{ width: `${(v.ok / v.total) * 100}%`, background: p.color }} /></div>
                </div>
              ))}
            </div>
          </section>
        )}

        <section aria-labelledby="t-rev" style={{ marginTop: 64 }}>
          <div className="flex flex-wrap items-baseline gap-4">
            <h2 id="t-rev" className="tp-h3">{todas ? "Todas las preguntas" : "Lo que hay que repasar"}</h2>
            <button className="tp-enlace" onClick={() => setTodas(!todas)}>{todas ? "Ver solo errores" : "Ver todas"}</button>
          </div>
          {filas.length === 0 && <p style={{ marginTop: 14 }}>No tuviste errores. Buen trabajo.</p>}
          <div className="flex flex-col gap-3" style={{ marginTop: 20 }}>
            {filas.map(({ preg, i, resp }) => (
              <article key={preg.id} className="tp-hoja" style={{ padding: 24 }}>
                <p className="tp-suave tp-num" style={{ fontSize: 15 }}>Pregunta {i + 1}{preg.topic ? ` · ${preg.topic}` : ""}</p>
                <p style={{ marginTop: 6, fontWeight: 600, whiteSpace: "pre-line" }}>{preg.text}</p>
                <p style={{ marginTop: 12, fontSize: 17 }}>
                  {resp === null ? "No la respondiste." : resp === preg.correctAnswer ? "Respondiste bien: " : `Respondiste ${"ABCD"[resp]}) ${preg.options[resp]}. `}
                  <strong style={{ color: "var(--ok)" }}>Correcta: {"ABCD"[preg.correctAnswer]}) {preg.options[preg.correctAnswer]}</strong>
                </p>
                <p className="tp-suave" style={{ marginTop: 8, fontSize: 17 }}>{preg.explanation}</p>
                <Respaldo q={preg} />
              </article>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}
