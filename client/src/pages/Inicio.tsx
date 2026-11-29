import { useState } from "react";
import { Link } from "wouter";
import { BotonGoogle, Cabecera, Pie } from "@/components/Marca";
import { NIVELES, PRUEBAS } from "@/lib/pruebas";
import { leerUsuario } from "@/lib/sesion";

const MUESTRA = {
  texto: "Un polerón cuesta $24.000 y tiene 25% de descuento. ¿Cuánto pagas?",
  opciones: ["$6.000", "$18.000", "$19.000", "$20.000"],
  correcta: 1,
  explicacion: "El 25% de 24.000 es 6.000, así que pagas 24.000 − 6.000 = $18.000.",
};

function PreguntaMuestra() {
  const [elegida, setElegida] = useState<number | null>(null);
  return (
    <div className="tp-hoja tp-entra tp-entra-2">
      <p className="tp-suave" style={{ fontSize: 16 }}>Pregunta de muestra · Matemática M1 · 1° medio</p>
      <p style={{ fontSize: 22, fontWeight: 600, lineHeight: 1.35, margin: "6px 0 22px" }}>{MUESTRA.texto}</p>
      <div className="flex flex-col gap-2.5">
        {MUESTRA.opciones.map((op, i) => {
          const estado = elegida === null ? "" : i === MUESTRA.correcta ? "correcta" : i === elegida ? "incorrecta" : "";
          return (
            <button key={op} className="tp-opcion" data-estado={estado} onClick={() => setElegida(i)} disabled={elegida !== null}>
              <span className="tp-burbuja">{"ABCD"[i]}</span>
              <span>{op}</span>
            </button>
          );
        })}
      </div>
      <p aria-live="polite" style={{ marginTop: elegida === null ? 0 : 18, fontSize: 17 }}>
        {elegida !== null && (
          <>
            <strong>{elegida === MUESTRA.correcta ? "Correcto." : "No es esa."}</strong> {MUESTRA.explicacion}{" "}
            <button className="tp-enlace" onClick={() => setElegida(null)}>Intentar de nuevo</button>
          </>
        )}
      </p>
    </div>
  );
}

export default function Inicio() {
  const u = leerUsuario();
  return (
    <>
      <Cabecera enlaces />
      <main>
        <section id="entrar" className="tp-wrap flex flex-wrap items-center gap-14" style={{ paddingTop: 56, paddingBottom: 120 }}>
          <div className="tp-entra" style={{ flex: "1 1 440px", minWidth: 0 }}>
            <h1 className="tp-h1">Practica la PAES sin repetir preguntas</h1>
            <p className="tp-lead" style={{ marginTop: 32, maxWidth: 520 }}>
              Ensayos y ejercicios de las cinco pruebas, para 1° a 4° medio y para egresados. Cada pregunta la crea la IA y se revisa antes de llegar a ti.
            </p>
            <div style={{ marginTop: 32 }}>
              {u ? <Link href={u.estado === "aprobado" ? "/panel" : "/pendiente"} className="tp-btn">{u.estado === "aprobado" ? "Ir a mi panel" : "Ver el estado de mi cuenta"}</Link> : <BotonGoogle />}
            </div>
            <p className="tp-suave" style={{ marginTop: 14, fontSize: 16 }}>Gratis. Entras con tu cuenta de Google y el administrador aprueba tu acceso.</p>
          </div>
          <div style={{ flex: "1 1 400px", minWidth: 0 }}>
            <PreguntaMuestra />
          </div>
        </section>

        <section id="pruebas" className="bg-white">
          <div className="tp-wrap tp-seccion flex flex-wrap gap-14">
            <div style={{ flex: "1 1 300px", minWidth: 0 }}>
              <h2 className="tp-h2">Las cinco pruebas, con su tiempo real</h2>
              <p style={{ marginTop: 26, maxWidth: 420 }}>
                Practicas con la misma cantidad de preguntas y el mismo reloj del DEMRE. Tu resultado se muestra en la escala de 100 a 1.000 puntos.
              </p>
            </div>
            <div className="flex flex-col gap-2" style={{ flex: "2 1 540px", minWidth: 0 }}>
              {PRUEBAS.map((p) => (
                <div key={p.id} className="tp-fila flex flex-wrap items-baseline gap-x-6 gap-y-1">
                  <span className="flex items-center gap-3" style={{ flex: "1 1 240px", fontSize: 23, fontWeight: 600 }}>
                    <span aria-hidden="true" style={{ width: 14, height: 14, borderRadius: 99, background: p.color, flex: "none" }} />
                    {p.nombre}
                  </span>
                  <span className="tp-suave" style={{ flex: "0 0 140px" }}>{p.tipo}</span>
                  <span className="tp-num" style={{ flex: "0 0 120px" }}>{p.preguntas} preguntas</span>
                  <span className="tp-num" style={{ flex: "0 0 80px", fontWeight: 600 }}>
                    {Math.floor(p.minutos / 60)} h{p.minutos % 60 ? ` ${p.minutos % 60}` : ""}
                  </span>
                </div>
              ))}
              <p className="tp-suave" style={{ marginTop: 10, fontSize: 16 }}>
                Ciencias tiene un módulo común y uno a elección: Biología, Física o Química.
              </p>
            </div>
          </div>
        </section>

        <section id="media" style={{ background: "var(--azul)", color: "#fff" }}>
          <div className="tp-wrap tp-seccion">
            <h2 className="tp-h2" style={{ maxWidth: 820 }}>Enseñanza media: sube de 1° a 4° sin saltarte pasos</h2>
            <p className="tp-lead" style={{ margin: "26px 0 56px", maxWidth: 620 }}>
              Cada curso trae preguntas de su nivel. La dificultad crece contigo hasta llegar a la PAES completa en 4° medio.
            </p>
            <div className="grid gap-10" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
              {NIVELES.media.map((n, i) => (
                <div key={n.nivel} className="flex flex-col gap-3">
                  <svg width="112" height="22" viewBox="0 0 148 30" role="img" aria-label={`Dificultad ${i + 1} de 4`}>
                    {[15, 52, 89, 126].map((cx, k) => (
                      <circle key={cx} cx={cx} cy="15" r="12" fill={k <= i ? "#fff" : "none"} stroke="#fff" strokeWidth="3" />
                    ))}
                  </svg>
                  <h3 className="tp-h3">{n.nombre}</h3>
                  <p style={{ fontSize: 17 }}>{n.texto}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="egresados" style={{ background: "var(--tinta)", color: "#F5F6F4" }}>
          <div className="tp-wrap tp-seccion flex flex-wrap gap-14">
            <div style={{ flex: "1 1 340px", minWidth: 0 }}>
              <h2 className="tp-h2">Egresados: vuelve con un plan</h2>
              <p className="tp-lead" style={{ marginTop: 26, maxWidth: 440 }}>
                Si ya saliste del colegio, eliges cuánto quieres exigirte. Los egresados también pueden rendir la PAES de Invierno, en junio.
              </p>
            </div>
            <div className="flex flex-col gap-3" style={{ flex: "1 1 500px", minWidth: 0 }}>
              {NIVELES.egresados.map((n) => (
                <div key={n.nivel} className="flex flex-wrap items-baseline gap-x-6 gap-y-2" style={{ background: "var(--grafito)", padding: "26px 28px" }}>
                  <h3 style={{ flex: "0 0 200px", fontSize: 26, fontWeight: 800, letterSpacing: "-0.02em", color: "#fff" }}>{n.nombre}</h3>
                  <p style={{ flex: "1 1 240px", fontSize: 17, color: "#D3D8DF" }}>{n.texto}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="como" className="tp-wrap tp-seccion flex flex-wrap gap-14 items-start">
          <h2 className="tp-h2" style={{ flex: "1 1 340px" }}>Cada pregunta pasa dos revisiones</h2>
          <div className="flex flex-col gap-6" style={{ flex: "1 1 500px", minWidth: 0 }}>
            <p className="tp-lead">
              La IA escribe cada pregunta sobre una unidad del temario oficial del DEMRE, y la app muestra esa fuente junto a la explicación. Un validador revisa que tenga cuatro alternativas y una sola correcta, y una segunda revisión la resuelve por su cuenta. Si no coinciden, la pregunta se descarta.
            </p>
            <p className="tp-lead">
              Practicas en dos modos: ensayo, con reloj y resultados al final; o práctica, sin reloj y con la explicación al instante. Si una pregunta te parece mal hecha, la reportas con un toque.
            </p>
          </div>
        </section>
      </main>
      <Pie />
    </>
  );
}
