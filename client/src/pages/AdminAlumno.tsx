import { useEffect, useState } from "react";
import { Link, Redirect } from "wouter";
import { Cabecera, Cargando } from "@/components/Marca";
import { nombreNivel, prueba as buscarPrueba, PRUEBAS } from "@/lib/pruebas";
import { api, leerUsuario } from "@/lib/sesion";
import { fechaCorta } from "./Admin";
import { BarraPuntaje } from "./Panel";

interface Datos {
  usuario: { email: string; nombre: string; estado: string; creado_en: string; ultimo_ingreso: string };
  intentos: { id: string; fecha: string; prueba: string; modo: string; audiencia: "media" | "egresados"; nivel: number; total: number; correctas: number; puntaje: number; segundos: number }[];
  porPrueba: Record<string, { intentos: number; correctas: number; total: number; mejor: number; ultimo: { puntaje: number; fecha: string } | null }>;
  ejes: { prueba: string; eje: string; ok: number; total: number }[];
}

export default function AdminAlumno({ email }: { email: string }) {
  const u = leerUsuario();
  const [d, setD] = useState<Datos | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    api<Datos>(`admin?vista=usuario&email=${encodeURIComponent(email)}`).then(setD).catch((e) => setError(e.message));
  }, [email]);
  if (!u) return <Redirect to="/" />;
  if (u.rol !== "admin") return <Redirect to="/panel" />;

  // Ejes con al menos 3 preguntas, de menor a mayor logro: lo que más necesita reforzar
  const ejes = (d?.ejes || []).filter((e) => e.total >= 3).sort((a, b) => a.ok / a.total - b.ok / b.total);

  return (
    <>
      <Cabecera />
      <main className="tp-wrap" style={{ paddingTop: 32, paddingBottom: 96 }}>
        <Link href="/admin" className="tp-enlace">← Volver a administración</Link>
        {error && <p className="tp-error" style={{ marginTop: 20 }}>{error}</p>}
        {!d && !error && <div style={{ marginTop: 48 }}><Cargando texto="Cargando avance…" /></div>}
        {d && (
          <>
            <h1 className="tp-h2" style={{ marginTop: 18 }}>{d.usuario.nombre || d.usuario.email}</h1>
            <p className="tp-suave" style={{ marginTop: 10, overflowWrap: "anywhere" }}>
              {d.usuario.email} · desde {fechaCorta(d.usuario.creado_en)} · último ingreso {fechaCorta(d.usuario.ultimo_ingreso)}
            </p>

            <section aria-labelledby="t-av" style={{ marginTop: 44 }}>
              <h2 id="t-av" className="tp-h3">Avance por prueba</h2>
              <div className="grid gap-2" style={{ marginTop: 18, gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))" }}>
                {PRUEBAS.map((p) => {
                  const x = d.porPrueba[p.id];
                  return (
                    <div key={p.id} style={{ background: "#fff", padding: "20px 22px" }}>
                      <p className="flex items-center gap-2" style={{ fontWeight: 600, fontSize: 19 }}>
                        <span aria-hidden="true" style={{ width: 14, height: 14, borderRadius: 99, background: p.color }} />{p.nombre}
                      </p>
                      {x ? (
                        <>
                          <p className="tp-num" style={{ fontSize: 40, fontWeight: 800, letterSpacing: "-0.03em", marginTop: 8, color: p.color }}>{x.ultimo?.puntaje}</p>
                          <BarraPuntaje puntaje={x.ultimo?.puntaje || 100} color={p.color} />
                          <p className="tp-suave tp-num" style={{ fontSize: 15, marginTop: 8 }}>
                            Último puntaje · mejor {x.mejor} · {x.intentos} {x.intentos === 1 ? "intento" : "intentos"} · {Math.round((100 * x.correctas) / x.total)}% de aciertos
                          </p>
                        </>
                      ) : (
                        <p className="tp-suave" style={{ marginTop: 10 }}>Sin intentos todavía</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            <section aria-labelledby="t-ejes" style={{ marginTop: 56 }}>
              <h2 id="t-ejes" className="tp-h3">Dónde necesita reforzar</h2>
              <p className="tp-suave" style={{ marginTop: 8 }}>Ejes del temario con al menos 3 preguntas respondidas, del más débil al más fuerte.</p>
              {ejes.length === 0 && <p style={{ marginTop: 14 }}>Todavía no hay suficientes respuestas para saberlo.</p>}
              <div className="flex flex-col gap-4" style={{ marginTop: 18, maxWidth: 760 }}>
                {ejes.map((e) => {
                  const p = buscarPrueba(e.prueba);
                  return (
                    <div key={`${e.prueba}-${e.eje}`}>
                      <div className="flex justify-between gap-4" style={{ fontSize: 17 }}>
                        <span><span style={{ fontWeight: 600, textTransform: "capitalize" }}>{e.eje}</span> <span className="tp-suave">· {p?.corto}</span></span>
                        <span className="tp-num">{Math.round((100 * e.ok) / e.total)}% ({e.ok}/{e.total})</span>
                      </div>
                      <div className="tp-barra" style={{ marginTop: 6 }}><span style={{ width: `${(100 * e.ok) / e.total}%`, background: p?.color }} /></div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section aria-labelledby="t-int" style={{ marginTop: 56 }}>
              <h2 id="t-int" className="tp-h3">Todos sus intentos</h2>
              {d.intentos.length === 0 && <p style={{ marginTop: 14 }}>Aún no practica.</p>}
              <div className="flex flex-col gap-1.5" style={{ marginTop: 18 }}>
                {d.intentos.map((i) => {
                  const p = buscarPrueba(i.prueba);
                  return (
                    <div key={i.id} className="tp-fila flex flex-wrap items-baseline gap-x-6 gap-y-1" style={{ background: "#fff", fontSize: 16 }}>
                      <span style={{ flex: "1 1 200px", fontWeight: 600 }}>
                        <span aria-hidden="true" style={{ display: "inline-block", width: 10, height: 10, borderRadius: 99, background: p?.color, marginRight: 8 }} />
                        {p?.corto} · {i.modo === "ensayo" ? "Ensayo" : "Práctica"}
                      </span>
                      <span className="tp-suave" style={{ flex: "0 0 140px" }}>{nombreNivel(i.audiencia, i.nivel)}</span>
                      <span className="tp-num" style={{ flex: "0 0 110px" }}>{i.correctas}/{i.total}</span>
                      <span className="tp-num" style={{ flex: "0 0 80px", fontWeight: 600 }}>{i.puntaje} pts</span>
                      <span className="tp-suave" style={{ flex: "0 0 180px" }}>{fechaCorta(i.fecha)}</span>
                    </div>
                  );
                })}
              </div>
            </section>
          </>
        )}
      </main>
    </>
  );
}
