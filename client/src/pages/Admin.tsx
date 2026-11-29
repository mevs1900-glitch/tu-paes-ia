import { useEffect, useState } from "react";
import { Link, Redirect } from "wouter";
import { Cabecera, Cargando } from "@/components/Marca";
import { prueba as buscarPrueba, PRUEBAS } from "@/lib/pruebas";
import { api, leerUsuario } from "@/lib/sesion";

type Estado = "pendiente" | "aprobado" | "rechazado";
interface Fila {
  email: string;
  nombre: string;
  foto: string;
  estado: Estado;
  rol: string;
  creado_en: string;
  ultimo_ingreso: string;
  intentos: number;
  promedio: number | null;
  ultimaPractica: string | null;
  porPrueba: Record<string, { intentos: number; mejor: number; ultimo: { puntaje: number } | null }>;
}
interface Resumen {
  stats: { usuarios: number; pendientes: number; aprobados: number; activos7: number; intentos: number; preguntas: number; reportes: number };
  usuarios: Fila[];
  actividad: { id: number; fecha: string; email: string; tipo: string; detalle: string }[];
}

export const fechaCorta = (f: string | null) =>
  f ? new Date(f).toLocaleDateString("es-CL", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "—";

const TIPOS: Record<string, string> = {
  ingreso: "Ingresó", solicitud: "Pidió acceso", aprobado: "Fue aprobado", rechazado: "Fue rechazado",
  revocado: "Se le quitó el acceso", restaurado: "Se le devolvió a revisión o acceso",
};

type Pestana = "pendiente" | "aprobado" | "rechazado" | "reportes" | "actividad";

export default function Admin() {
  const u = leerUsuario();
  const [datos, setDatos] = useState<Resumen | null>(null);
  const [reportes, setReportes] = useState<any[] | null>(null);
  const [error, setError] = useState("");
  const [pestana, setPestana] = useState<Pestana>("pendiente");
  const [ocupado, setOcupado] = useState("");

  const cargar = () =>
    api<Resumen>("admin?vista=resumen")
      .then((d) => {
        setDatos(d);
        if (d.stats.pendientes === 0 && pestana === "pendiente") setPestana("aprobado");
      })
      .catch((e) => setError(e.message));
  useEffect(() => { cargar(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (pestana === "reportes" && !reportes) api<{ reportes: any[] }>("admin?vista=reportes").then((d) => setReportes(d.reportes)).catch((e) => setError(e.message));
  }, [pestana]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!u) return <Redirect to="/" />;
  if (u.rol !== "admin") return <Redirect to="/panel" />;

  const cambiar = async (email: string, estado: Estado) => {
    setOcupado(email);
    try {
      await api("admin", { method: "POST", body: { accion: "estado", email, estado } });
      await cargar();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo cambiar el estado");
    } finally {
      setOcupado("");
    }
  };
  const resolver = async (id: string) => {
    await api("admin", { method: "POST", body: { accion: "resolver", id } }).catch(() => {});
    setReportes((r) => (r || []).filter((x) => x.id !== id));
  };

  const s = datos?.stats;
  const lista = (datos?.usuarios || []).filter((x) => x.estado === pestana);

  return (
    <>
      <Cabecera />
      <main className="tp-wrap" style={{ paddingTop: 32, paddingBottom: 96 }}>
        <h1 className="tp-h2">Administración</h1>
        <p className="tp-lead tp-suave" style={{ marginTop: 12 }}>Aprueba a quienes piden acceso y sigue el avance de cada alumno.</p>
        {error && <p className="tp-error" style={{ marginTop: 20 }}>{error}</p>}
        {!datos && !error && <div style={{ marginTop: 48 }}><Cargando texto="Cargando datos…" /></div>}

        {s && (
          <>
            <dl className="grid gap-2" style={{ marginTop: 32, gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))" }}>
              {[
                ["Por aprobar", s.pendientes, s.pendientes > 0],
                ["Alumnos aprobados", s.aprobados, false],
                ["Activos esta semana", s.activos7, false],
                ["Intentos", s.intentos, false],
                ["Preguntas respondidas", s.preguntas, false],
                ["Preguntas reportadas", s.reportes, s.reportes > 0],
              ].map(([t, n, destacar]) => (
                <div key={String(t)} style={{ background: destacar ? "var(--azul)" : "#fff", color: destacar ? "#fff" : "var(--tinta)", padding: "20px 22px" }}>
                  <dt style={{ fontSize: 15 }}>{t}</dt>
                  <dd className="tp-num" style={{ margin: "4px 0 0", fontSize: 40, fontWeight: 800, letterSpacing: "-0.03em", lineHeight: 1 }}>{Number(n).toLocaleString("es-CL")}</dd>
                </div>
              ))}
            </dl>

            <div className="tp-chips" role="group" aria-label="Sección" style={{ marginTop: 40 }}>
              {([
                ["pendiente", `Por aprobar (${s.pendientes})`],
                ["aprobado", `Aprobados (${s.aprobados})`],
                ["rechazado", "Rechazados"],
                ["reportes", `Reportes (${s.reportes})`],
                ["actividad", "Actividad"],
              ] as [Pestana, string][]).map(([id, t]) => (
                <button key={id} className="tp-chip" aria-pressed={pestana === id} onClick={() => setPestana(id)}>{t}</button>
              ))}
            </div>

            {["pendiente", "aprobado", "rechazado"].includes(pestana) && (
              <section style={{ marginTop: 20 }} aria-live="polite">
                {lista.length === 0 && <p className="tp-suave" style={{ marginTop: 8 }}>No hay cuentas en esta lista.</p>}
                <div className="flex flex-col gap-2">
                  {lista.map((x) => (
                    <article key={x.email} className="flex flex-wrap items-center gap-x-6 gap-y-3" style={{ background: "#fff", padding: "18px 22px" }}>
                      <div style={{ flex: "1 1 240px", minWidth: 0 }}>
                        <p style={{ fontWeight: 600, fontSize: 19 }}>{x.nombre || "Sin nombre"}{x.rol === "admin" && <span className="tp-suave" style={{ fontWeight: 400 }}> · administrador</span>}</p>
                        <p className="tp-suave" style={{ fontSize: 15, overflowWrap: "anywhere" }}>{x.email}</p>
                        <p className="tp-suave" style={{ fontSize: 14 }}>
                          {pestana === "pendiente" ? `Pidió acceso el ${fechaCorta(x.creado_en)}` : `Último ingreso: ${fechaCorta(x.ultimo_ingreso)}`}
                        </p>
                      </div>
                      {pestana === "aprobado" && (
                        <div style={{ flex: "1 1 260px" }}>
                          <p className="tp-num" style={{ fontSize: 16 }}>
                            {x.intentos} {x.intentos === 1 ? "intento" : "intentos"}
                            {x.promedio !== null && ` · promedio ${x.promedio} pts`}
                          </p>
                          <div className="flex flex-wrap gap-x-4 gap-y-1" style={{ marginTop: 6, fontSize: 14 }}>
                            {PRUEBAS.filter((p) => x.porPrueba[p.id]).map((p) => (
                              <span key={p.id} className="flex items-center gap-1.5 tp-num">
                                <span aria-hidden="true" style={{ width: 10, height: 10, borderRadius: 99, background: p.color }} />
                                {p.corto} {x.porPrueba[p.id].ultimo?.puntaje}
                              </span>
                            ))}
                            {x.intentos === 0 && <span className="tp-suave">Aún no practica</span>}
                          </div>
                        </div>
                      )}
                      <div className="flex flex-wrap gap-2">
                        {x.rol !== "admin" && pestana === "pendiente" && (
                          <>
                            <button className="tp-btn tp-btn-chico" disabled={ocupado === x.email} onClick={() => cambiar(x.email, "aprobado")}>Aprobar</button>
                            <button className="tp-btn tp-btn-chico tp-btn-sec" disabled={ocupado === x.email} onClick={() => cambiar(x.email, "rechazado")}>Rechazar</button>
                          </>
                        )}
                        {pestana === "aprobado" && (
                          <Link href={`/admin/alumno/${encodeURIComponent(x.email)}`} className="tp-btn tp-btn-chico">Ver avance</Link>
                        )}
                        {x.rol !== "admin" && pestana === "aprobado" && (
                          <button className="tp-btn tp-btn-chico tp-btn-sec" disabled={ocupado === x.email}
                            onClick={() => window.confirm(`¿Quitar el acceso a ${x.email}?`) && cambiar(x.email, "rechazado")}>Quitar acceso</button>
                        )}
                        {pestana === "rechazado" && (
                          <button className="tp-btn tp-btn-chico tp-btn-sec" disabled={ocupado === x.email} onClick={() => cambiar(x.email, "aprobado")}>Aprobar</button>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}

            {pestana === "reportes" && (
              <section style={{ marginTop: 20 }}>
                {!reportes && <Cargando texto="Cargando reportes…" />}
                {reportes && reportes.length === 0 && <p className="tp-suave">No hay preguntas reportadas.</p>}
                <div className="flex flex-col gap-3">
                  {(reportes || []).map((r) => {
                    const p = buscarPrueba(r.prueba);
                    const q = r.pregunta || {};
                    return (
                      <article key={r.id} className="tp-hoja" style={{ padding: 24 }}>
                        <p className="tp-suave" style={{ fontSize: 15 }}>{p?.nombre} · {r.motivo} · {r.email} · {fechaCorta(r.fecha)}</p>
                        <p style={{ marginTop: 8, fontWeight: 600, whiteSpace: "pre-line" }}>{q.text}</p>
                        <ol type="A" style={{ margin: "10px 0 0 22px", padding: 0 }}>
                          {(q.options || []).map((o: string, i: number) => (
                            <li key={i} style={{ fontWeight: i === q.correctAnswer ? 700 : 400, color: i === q.correctAnswer ? "var(--ok)" : undefined }}>
                              {o}{i === q.correctAnswer ? " (marcada como correcta)" : ""}
                            </li>
                          ))}
                        </ol>
                        <p className="tp-suave" style={{ marginTop: 10 }}>{q.explanation}</p>
                        {q.fuente && <p className="tp-suave" style={{ fontSize: 15, marginTop: 6 }}>Unidad: {q.fuente.eje} · {q.fuente.unidad}</p>}
                        <button className="tp-btn tp-btn-chico tp-btn-sec" style={{ marginTop: 14 }} onClick={() => resolver(r.id)}>Marcar como revisada</button>
                      </article>
                    );
                  })}
                </div>
              </section>
            )}

            {pestana === "actividad" && (
              <section style={{ marginTop: 20 }}>
                <div className="flex flex-col gap-1.5">
                  {datos!.actividad.map((a) => (
                    <div key={a.id} className="tp-fila flex flex-wrap gap-x-6 gap-y-1" style={{ background: "#fff", fontSize: 16 }}>
                      <span className="tp-suave" style={{ flex: "0 0 180px" }}>{fechaCorta(a.fecha)}</span>
                      <span style={{ flex: "1 1 240px", overflowWrap: "anywhere" }}>{a.email}</span>
                      <span style={{ flex: "0 0 220px" }}>{TIPOS[a.tipo] || a.tipo}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>
    </>
  );
}
