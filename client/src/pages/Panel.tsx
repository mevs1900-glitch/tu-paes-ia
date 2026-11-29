import { useEffect, useState } from "react";
import { Link, Redirect, useLocation } from "wouter";
import { Cabecera } from "@/components/Marca";
import { useQuiz } from "@/contexts/QuizContext";
import { type Audiencia, NIVELES, nombreNivel, PRUEBAS, prueba as buscarPrueba } from "@/lib/pruebas";
import { errores, exportar, guardarPreferencias, historial, historialServidor, preferencias } from "@/lib/progreso";
import { leerUsuario } from "@/lib/sesion";

export function BarraPuntaje({ puntaje, color = "var(--azul)" }: { puntaje: number; color?: string }) {
  const pct = Math.max(0, Math.min(100, ((puntaje - 100) / 900) * 100));
  return (
    <div className="tp-barra" role="img" aria-label={`${puntaje} de 1.000 puntos`}>
      <span style={{ width: `${pct}%`, background: color }} />
    </div>
  );
}

const fecha = (t: number) =>
  new Date(t).toLocaleDateString("es-CL", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export default function Panel() {
  const u = leerUsuario();
  const [, ir] = useLocation();
  const quiz = useQuiz();
  const pref = u ? preferencias(u.email) : null;
  const [audiencia, setAudiencia] = useState<Audiencia>(pref?.audiencia ?? "media");
  const [nivel, setNivel] = useState<number>(pref?.nivel ?? 4);

  useEffect(() => {
    if (u) guardarPreferencias(u.email, { audiencia, nivel });
  }, [audiencia, nivel]); // eslint-disable-line react-hooks/exhaustive-deps

  const [hist, setHist] = useState(() => (u ? historial(u.email) : []));
  useEffect(() => {
    if (u && u.estado === "aprobado") historialServidor(u.email).then(setHist);
  }, [u?.email]); // eslint-disable-line react-hooks/exhaustive-deps
  const pendientes = u ? errores(u.email) : [];
  if (!u) return <Redirect to="/" />;
  if (u.estado !== "aprobado") return <Redirect to="/pendiente" />;

  const cambiarAudiencia = (a: Audiencia) => {
    setAudiencia(a);
    setNivel(a === "egresados" ? Math.min(nivel, 3) : nivel);
  };

  const repasar = () => {
    quiz.comenzar(
      { prueba: pendientes[0].subject, audiencia, nivel, modo: "practica", cantidad: Math.min(20, pendientes.length), segundos: null, preparadas: pendientes },
      u.email
    );
    ir("/quiz");
  };

  return (
    <>
      <Cabecera />
      <main className="tp-wrap" style={{ paddingTop: 32, paddingBottom: 96 }}>
        <h1 className="tp-h2 tp-entra">{u.nombre ? `Hola, ${u.nombre}` : "Tu panel"}</h1>
        <p className="tp-lead tp-suave" style={{ marginTop: 14 }}>Elige tu etapa y tu nivel, y después la prueba que quieres practicar.</p>

        <section aria-labelledby="t-nivel" className="tp-hoja" style={{ marginTop: 36 }}>
          <h2 id="t-nivel" className="sr-only">Etapa y nivel</h2>
          <div className="tp-pestanas" role="group" aria-label="Etapa">
            <button className="tp-pestana" aria-pressed={audiencia === "media"} onClick={() => cambiarAudiencia("media")}>Enseñanza media</button>
            <button className="tp-pestana" aria-pressed={audiencia === "egresados"} onClick={() => cambiarAudiencia("egresados")}>Egresados</button>
          </div>
          <div className="tp-chips" role="group" aria-label="Nivel" style={{ marginTop: 18 }}>
            {NIVELES[audiencia].map((n) => (
              <button key={n.nivel} className="tp-chip" style={{ background: nivel === n.nivel ? undefined : "var(--papel)" }} aria-pressed={nivel === n.nivel} onClick={() => setNivel(n.nivel)}>
                {n.nombre}
              </button>
            ))}
          </div>
          <p className="tp-suave" style={{ marginTop: 14, fontSize: 16 }}>
            {NIVELES[audiencia].find((n) => n.nivel === nivel)?.texto}
          </p>
        </section>

        <section aria-labelledby="t-pruebas" style={{ marginTop: 56 }}>
          <h2 id="t-pruebas" className="tp-h3">Pruebas</h2>
          <div className="flex flex-col gap-2" style={{ marginTop: 20 }}>
            {PRUEBAS.map((p) => {
              const ultimos = hist.filter((h) => h.prueba === p.id);
              const ultimo = ultimos[0];
              return (
                <Link key={p.id} href={`/practicar/${p.id}`} className="flex flex-wrap items-center gap-x-6 gap-y-3 no-underline" style={{ background: "#fff", padding: "20px 22px", textDecoration: "none" }}>
                  <span aria-hidden="true" style={{ width: 30, height: 30, borderRadius: 99, background: p.color, flex: "none" }} />
                  <span style={{ flex: "1 1 200px" }}>
                    <span className="block" style={{ fontSize: 22, fontWeight: 600, letterSpacing: "-0.01em" }}>{p.nombre}</span>
                    <span className="tp-suave" style={{ fontSize: 15 }}>
                      {ultimos.length ? `${ultimos.length} ${ultimos.length === 1 ? "intento" : "intentos"}` : "Aún sin intentos"}
                    </span>
                  </span>
                  <span style={{ flex: "1 1 220px" }}>
                    {ultimo ? (
                      <>
                        <span className="tp-num" style={{ fontWeight: 600 }}>{ultimo.puntaje} pts aprox.</span>
                        <BarraPuntaje puntaje={ultimo.puntaje} color={p.color} />
                      </>
                    ) : (
                      <span className="tp-suave" style={{ fontSize: 16 }}>Haz tu primer ensayo para ver tu puntaje</span>
                    )}
                  </span>
                  <span className="tp-btn tp-btn-chico" style={{ background: p.color }}>Practicar</span>
                </Link>
              );
            })}
          </div>
        </section>

        {pendientes.length > 0 && (
          <section aria-labelledby="t-repaso" className="flex flex-wrap items-center gap-6" style={{ marginTop: 56, background: "var(--tinta)", color: "#fff", padding: "28px 28px" }}>
            <div style={{ flex: "1 1 300px" }}>
              <h2 id="t-repaso" className="tp-h3">Repaso de errores</h2>
              <p style={{ marginTop: 8, color: "#D3D8DF" }}>
                Tienes {pendientes.length} {pendientes.length === 1 ? "pregunta fallada" : "preguntas falladas"}. Si las respondes bien, salen de esta lista.
              </p>
            </div>
            <button className="tp-btn" onClick={repasar}>Repasar ahora</button>
          </section>
        )}

        <section aria-labelledby="t-hist" style={{ marginTop: 56 }}>
          <h2 id="t-hist" className="tp-h3">Tus últimos intentos</h2>
          {hist.length === 0 ? (
            <p className="tp-suave" style={{ marginTop: 14 }}>Todavía no hay intentos. Parte con una práctica corta de 10 preguntas.</p>
          ) : (
            <div className="flex flex-col gap-2" style={{ marginTop: 20 }}>
              {hist.slice(0, 8).map((h) => {
                const p = buscarPrueba(h.prueba);
                return (
                  <div key={h.id} className="tp-fila flex flex-wrap items-baseline gap-x-6 gap-y-1" style={{ background: "#fff" }}>
                    <span style={{ flex: "1 1 220px", fontWeight: 600 }}>
                      <span aria-hidden="true" style={{ display: "inline-block", width: 12, height: 12, borderRadius: 99, background: p?.color, marginRight: 10 }} />
                      {p?.corto} · {h.modo === "ensayo" ? "Ensayo" : "Práctica"}
                    </span>
                    <span className="tp-suave" style={{ flex: "0 0 160px", fontSize: 16 }}>{nombreNivel(h.audiencia, h.nivel)}</span>
                    <span className="tp-num" style={{ flex: "0 0 120px" }}>{h.correctas}/{h.total} correctas</span>
                    <span className="tp-num" style={{ flex: "0 0 90px", fontWeight: 600 }}>{h.puntaje} pts</span>
                    <span className="tp-suave" style={{ flex: "0 0 180px", fontSize: 15 }}>{fecha(h.fecha)}</span>
                  </div>
                );
              })}
            </div>
          )}
          <p className="tp-suave" style={{ marginTop: 20, fontSize: 15 }}>
            Tu progreso queda guardado en tu cuenta.{" "}
            <button className="tp-enlace" style={{ fontSize: 15 }} onClick={() => exportar(u.email)}>Descargar una copia</button>
          </p>
        </section>
      </main>
    </>
  );
}
