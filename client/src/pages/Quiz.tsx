import { useEffect, useState } from "react";
import { Link, Redirect, useLocation } from "wouter";
import { Cargando, Respaldo, Simbolo } from "@/components/Marca";
import { useQuiz } from "@/contexts/QuizContext";
import { prueba as buscarPrueba } from "@/lib/pruebas";
import { reportar } from "@/lib/progreso";
import { leerUsuario } from "@/lib/sesion";

const reloj = (s: number) => {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  return `${h ? `${h}:` : ""}${String(m).padStart(h ? 2 : 1, "0")}:${String(ss).padStart(2, "0")}`;
};

export default function Quiz() {
  const u = leerUsuario();
  const q = useQuiz();
  const [, ir] = useLocation();
  const [ahora, setAhora] = useState(Date.now());
  const [reporte, setReporte] = useState<"" | "abierto" | "enviado">("");
  const c = q.config;
  const ensayo = c?.modo === "ensayo";

  useEffect(() => {
    if (!ensayo || q.fase !== "jugando") return;
    const t = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(t);
  }, [ensayo, q.fase]);

  const restante = ensayo && c?.segundos ? Math.max(0, Math.round(c.segundos - (ahora - q.inicio) / 1000)) : null;

  useEffect(() => {
    if (restante === 0 && q.fase === "jugando" && u) q.terminar(u.email);
  }, [restante]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (q.fase === "terminado") ir("/resultado");
  }, [q.fase]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => setReporte(""), [q.indice]);

  if (!u) return <Redirect to="/" />;
  if (u.estado !== "aprobado") return <Redirect to="/pendiente" />;
  if (!c || q.fase === "idle") return <Redirect to="/panel" />;
  const p = buscarPrueba(c.prueba)!;

  if (q.fase === "cargando") {
    return (
      <main className="tp-wrap" style={{ paddingTop: 96, paddingBottom: 96 }}>
        <Cargando texto={`Preparando preguntas de ${p.nombre}…`} estimado={18} />
        <p className="tp-suave" style={{ marginTop: 16, fontSize: 16, maxWidth: 560 }}>Empiezas con las primeras 5 preguntas; el resto se prepara mientras respondes.</p>
      </main>
    );
  }
  if (q.fase === "error") {
    return (
      <main className="tp-wrap" style={{ paddingTop: 96, paddingBottom: 96 }}>
        <h1 className="tp-h2">No pudimos preparar las preguntas</h1>
        <p className="tp-error" style={{ marginTop: 20 }}>{q.aviso}</p>
        <Link href="/panel" className="tp-btn" style={{ marginTop: 28 }}>Volver al panel</Link>
      </main>
    );
  }
  if (q.fase !== "jugando") return null;

  const preg = q.preguntas[q.indice];
  const resp = q.respuestas[q.indice];
  const respondidas = q.respuestas.filter((r) => r !== null).length;
  const ultima = q.indice === q.preguntas.length - 1;
  const total = q.cargandoMas ? c.cantidad : q.preguntas.length;

  const estado = (i: number) => {
    if (resp === null) return "";
    if (!ensayo) return i === preg.correctAnswer ? "correcta" : i === resp ? "incorrecta" : "";
    return i === resp ? "elegida" : "";
  };

  const terminar = () => {
    const sinResponder = q.preguntas.length - respondidas;
    if (ensayo && sinResponder > 0 && !window.confirm(`Te quedan ${sinResponder} preguntas sin responder. ¿Terminar igual?`)) return;
    q.terminar(u.email);
  };

  return (
    <div style={{ minHeight: "100dvh", display: "flex", flexDirection: "column" }}>
      <header style={{ background: "#fff" }}>
        <div className="tp-wrap flex flex-wrap items-center gap-x-5 gap-y-2" style={{ paddingBlock: 14 }}>
          <span className="flex items-center gap-3" style={{ marginRight: "auto", fontWeight: 600 }}>
            <span aria-hidden="true" style={{ width: 18, height: 18, borderRadius: 99, background: p.color }} />
            {p.corto} · {ensayo ? "Ensayo" : "Práctica"}
          </span>
          {restante !== null && (
            <span className="tp-num" aria-label="Tiempo restante" style={{ fontWeight: 800, fontSize: 22, color: restante < 300 ? "var(--error)" : "var(--tinta)" }}>
              {reloj(restante)}
            </span>
          )}
          <button className="tp-btn tp-btn-sec tp-btn-chico" onClick={terminar}>Terminar</button>
        </div>
        <div style={{ height: 6, background: "var(--tono)" }}>
          <div style={{ height: 6, width: `${(respondidas / total) * 100}%`, background: p.color, transition: "width 300ms ease" }} />
        </div>
      </header>

      <main className="tp-wrap" style={{ paddingTop: 28, paddingBottom: 64, flex: 1, maxWidth: 860 }}>
        {q.aviso && <p className="tp-aviso" style={{ marginBottom: 20 }}>{q.aviso}</p>}
        <p className="tp-suave tp-num" style={{ fontSize: 16 }}>
          Pregunta {q.indice + 1} de {total}
          {q.cargandoMas && " · preparando las siguientes…"}
          {preg.topic && ` · ${limpiarTema(preg.topic)}`}
        </p>
        <h1 key={preg.id} className="tp-entra" style={{ fontSize: "clamp(20px, 2.2vw, 24px)", fontWeight: 600, lineHeight: 1.45, margin: "10px 0 24px", whiteSpace: "pre-line" }}>
          {preg.text}
        </h1>

        <div className="flex flex-col gap-2.5" role="group" aria-label="Alternativas">
          {preg.options.map((op, i) => (
            <button key={`${preg.id}-${i}`} className="tp-opcion" data-estado={estado(i)} disabled={!ensayo && resp !== null} onClick={() => q.responder(i)} aria-pressed={resp === i}>
              <span className="tp-burbuja">{"ABCD"[i]}</span>
              <span>{op}</span>
            </button>
          ))}
        </div>

        {!ensayo && resp !== null && (
          <div className="tp-hoja tp-entra" aria-live="polite" style={{ marginTop: 18 }}>
            <p style={{ fontWeight: 800, fontSize: 20, color: resp === preg.correctAnswer ? "var(--ok)" : "var(--error)" }}>
              {resp === preg.correctAnswer ? "Correcto" : `La correcta es la ${"ABCD"[preg.correctAnswer]}`}
            </p>
            <p style={{ marginTop: 8 }}>{preg.explanation}</p>
            <Respaldo q={preg} />
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3" style={{ marginTop: 24 }}>
          {ensayo && q.indice > 0 && (
            <button className="tp-btn tp-btn-sec" onClick={() => q.ir(q.indice - 1)}>Anterior</button>
          )}
          {ensayo && (
            <button className="tp-btn tp-btn-sec" onClick={q.marcar} aria-pressed={q.marcadas[q.indice]}>
              {q.marcadas[q.indice] ? "Marcada para revisar" : "Marcar para revisar"}
            </button>
          )}
          {(ensayo || resp !== null) && (
            ultima && !q.cargandoMas ? (
              <button className="tp-btn" onClick={terminar}>Ver resultados</button>
            ) : (
              <button className="tp-btn" disabled={ultima} onClick={() => q.ir(q.indice + 1)}>
                {ultima ? "Preparando…" : ensayo && resp === null ? "Saltar" : "Siguiente"}
              </button>
            )
          )}
        </div>

        {ensayo && (
          <nav aria-label="Ir a una pregunta" style={{ marginTop: 36 }}>
            <p className="tp-suave" style={{ fontSize: 15, marginBottom: 10 }}>Tu hoja de respuestas</p>
            <div className="flex flex-wrap gap-1.5">
              {q.preguntas.map((_, i) => {
                const lista = q.respuestas[i] !== null;
                const actual = i === q.indice;
                return (
                  <button key={i} onClick={() => q.ir(i)} aria-label={`Pregunta ${i + 1}${lista ? ", respondida" : ""}${q.marcadas[i] ? ", marcada" : ""}`} aria-current={actual}
                    className="tp-num" style={{ width: 40, height: 40, borderRadius: 99, border: `3px solid ${actual ? "var(--azul)" : q.marcadas[i] ? "#C98A00" : "var(--tinta)"}`, background: lista ? "var(--tinta)" : "#fff", color: lista ? "#fff" : "var(--tinta)", fontSize: 14, fontWeight: 600, cursor: "pointer" }}>
                    {i + 1}
                  </button>
                );
              })}
            </div>
          </nav>
        )}

        <div style={{ marginTop: 40 }}>
          {reporte === "" && <button className="tp-enlace" style={{ fontSize: 15 }} onClick={() => setReporte("abierto")}>¿Esta pregunta tiene un error? Repórtala</button>}
          {reporte === "abierto" && (
            <div className="flex flex-wrap gap-2 items-center">
              <span style={{ fontSize: 15 }}>¿Qué pasa?</span>
              {["La respuesta está mal", "El enunciado es confuso", "No corresponde al nivel"].map((m) => (
                <button key={m} className="tp-chip" style={{ background: "#fff" }} onClick={() => { reportar(u.email, preg, m); setReporte("enviado"); }}>{m}</button>
              ))}
            </div>
          )}
          {reporte === "enviado" && <p className="tp-suave" style={{ fontSize: 15 }}>Gracias, quedó registrada.</p>}
        </div>
      </main>
      <div className="tp-wrap" style={{ paddingBottom: 24, opacity: 0.6 }}><Simbolo ancho={56} /></div>
    </div>
  );
}

/** Ordena etiquetas como "historia : mundo , américa y chile" → "Historia: mundo, américa y chile" */
function limpiarTema(t: string) {
  const s = t.replace(/\s+([:,.;])/g, "$1").replace(/\s+/g, " ").trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
}
