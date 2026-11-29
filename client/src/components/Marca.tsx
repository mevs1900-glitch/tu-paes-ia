import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { GoogleLogin, GoogleOAuthProvider } from "@react-oauth/google";
import { cerrarSesion, iniciarSesion, leerUsuario } from "@/lib/sesion";

export const GOOGLE_CLIENT_ID = "182651786815-fkh4u6tpr743b2nhe19g1lihmpnk63v7.apps.googleusercontent.com";

/** Símbolo: una fila de la hoja de respuestas, cuatro alternativas y una marcada */
export function Simbolo({ ancho = 74, claro = false, marcada = 2 }: { ancho?: number; claro?: boolean; marcada?: number }) {
  const trazo = claro ? "#F5F6F4" : "#12161C";
  return (
    <svg width={ancho} height={ancho * 0.27} viewBox="0 0 148 40" aria-hidden="true">
      {[18, 55, 92, 129].map((cx, i) =>
        i === marcada ? (
          <circle key={cx} cx={cx} cy="20" r="17" fill={claro ? "#FFFFFF" : "#1E4FD6"} />
        ) : (
          <circle key={cx} cx={cx} cy="20" r="15" fill="none" stroke={trazo} strokeWidth="3" />
        )
      )}
    </svg>
  );
}

export function Cargando({ texto, estimado }: { texto: string; estimado?: number }) {
  const [seg, setSeg] = useState(0);
  useEffect(() => {
    if (!estimado) return;
    const t0 = Date.now();
    const id = setInterval(() => setSeg((Date.now() - t0) / 1000), 250);
    return () => clearInterval(id);
  }, [estimado]);
  // Avance estimado: sube rápido al principio y se acerca a 95 % sin llegar nunca a 100 antes de tiempo
  const pct = estimado ? Math.min(95, Math.round(95 * (1 - Math.exp(-seg / (estimado / 2))))) : 0;
  const etapa = pct < 45 ? "Escribiendo las preguntas" : pct < 80 ? "Revisando cada respuesta con una segunda IA" : "Casi listo, ordenando la prueba";
  return (
    <div role="status" className="flex flex-col items-start gap-5" style={{ width: "100%", maxWidth: 560 }}>
      <svg className="tp-cargando" width="120" height="32" viewBox="0 0 148 40" aria-hidden="true">
        {[18, 55, 92, 129].map((cx) => <circle key={cx} cx={cx} cy="20" r="16" fill="#1E4FD6" />)}
      </svg>
      <p className="tp-lead">{texto}</p>
      {estimado ? (
        <div style={{ width: "100%" }}>
          <div className="flex items-baseline justify-between tp-num" style={{ fontSize: 16 }}>
            <span>{etapa}…</span>
            <span style={{ fontWeight: 700, fontSize: 22 }}>{pct}%</span>
          </div>
          <div style={{ height: 10, background: "var(--tono)", marginTop: 10 }} aria-hidden="true">
            <div style={{ height: 10, width: `${pct}%`, background: "#1E4FD6", transition: "width 250ms linear" }} />
          </div>
          <p className="tp-suave tp-num" style={{ fontSize: 15, marginTop: 10 }}>
            ⏱ {Math.floor(seg / 60)}:{String(Math.floor(seg % 60)).padStart(2, "0")} transcurridos
          </p>
        </div>
      ) : null}
    </div>
  );
}

export function Cabecera({ enlaces = false }: { enlaces?: boolean }) {
  const [ruta, ir] = useLocation();
  const u = leerUsuario();
  return (
    <header className="tp-wrap tp-nav">
      <Link href={u ? "/panel" : "/"} className="tp-marca" aria-label="Tu PAES IA, inicio">
        <Simbolo />
        <span className="tp-marca-nombre">Tu PAES <span>IA</span></span>
      </Link>
      {enlaces && (
        <nav className="tp-nav-links" aria-label="Secciones">
          <a href="#pruebas">Pruebas</a>
          <a href="#media">Enseñanza media</a>
          <a href="#egresados">Egresados</a>
          <a href="#como">Cómo funciona</a>
        </nav>
      )}
      {u ? (
        <div className="flex items-center gap-3">
          {u.rol === "admin" && !ruta.startsWith("/admin") && <Link href="/admin" className="tp-enlace">Administración</Link>}
          {ruta !== "/panel" && u.estado === "aprobado" && <Link href="/panel" className="tp-btn tp-btn-chico">Mi panel</Link>}
          <button className="tp-enlace" onClick={() => { cerrarSesion(); ir("/"); }}>Salir</button>
        </div>
      ) : (
        <a href="#entrar" className="tp-btn tp-btn-chico">Empezar gratis</a>
      )}
    </header>
  );
}

/** Botón oficial de Google → sesión propia de 30 días → panel */
export function BotonGoogle() {
  const [, ir] = useLocation();
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);
  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <div className="flex flex-col gap-3 items-start">
        <div style={{ opacity: cargando ? 0.5 : 1 }}>
          <GoogleLogin
            onSuccess={async (r) => {
              if (!r.credential) return setError("Google no entregó la credencial. Intenta de nuevo.");
              setCargando(true);
              setError("");
              try {
                const u = await iniciarSesion(r.credential);
                ir(u.estado === "aprobado" ? (u.rol === "admin" ? "/admin" : "/panel") : "/pendiente");
              } catch (e) {
                setError(e instanceof Error ? e.message : "No pudimos iniciar sesión.");
              } finally {
                setCargando(false);
              }
            }}
            onError={() => setError("No se pudo abrir Google. Revisa que el navegador permita ventanas emergentes.")}
            text="signin_with"
            shape="pill"
            size="large"
          />
        </div>
        {error && <p className="tp-error" role="alert">{error}</p>}
      </div>
    </GoogleOAuthProvider>
  );
}

export function Pie() {
  return (
    <footer className="bg-white">
      <div className="tp-wrap" style={{ paddingTop: 88, paddingBottom: 40 }}>
        <p style={{ fontSize: "clamp(60px, 12vw, 168px)", fontWeight: 800, letterSpacing: "-0.05em", lineHeight: 0.9 }}>
          Tu PAES <span style={{ fontWeight: 400 }}>IA</span>
        </p>
        <p className="tp-h3" style={{ marginTop: 20, fontWeight: 600, letterSpacing: "-0.02em" }}>Prepárate para formar tu futuro.</p>
        <div className="flex flex-col gap-2 tp-suave" style={{ marginTop: 44, fontSize: 16 }}>
          <span>No somos el DEMRE. Temarios oficiales en <a href="https://demre.cl" target="_blank" rel="noreferrer">demre.cl</a></span>
          <span>Preguntas de práctica creadas con IA: pueden tener errores. Repórtalas.</span>
        </div>
        <p style={{ marginTop: 28, fontSize: 20, fontWeight: 700, letterSpacing: "-0.01em" }}>
          Creado por Manu <span style={{ color: "#1E4FD6" }}>·</span> Chile
        </p>
      </div>
    </footer>
  );
}

/** Línea de respaldo de una pregunta: unidad del temario oficial y cómo se verificó */
export function Respaldo({ q }: { q: { fuente?: { eje: string; unidad: string; documento: string; url: string }; verificada?: boolean; source?: string } }) {
  const verif =
    q.source === "manual"
      ? "Pregunta del banco revisado a mano."
      : q.verificada
        ? "Respuesta confirmada por una segunda revisión independiente."
        : "Respuesta sin segunda revisión: si dudas, repórtala.";
  return (
    <div className="tp-suave" style={{ fontSize: 15, marginTop: 12, display: "flex", flexDirection: "column", gap: 4 }}>
      {q.fuente && (
        <span>
          Fuente: <a href={q.fuente.url} target="_blank" rel="noreferrer">{q.fuente.documento}</a> · {q.fuente.eje} · {q.fuente.unidad}
        </span>
      )}
      <span>{verif}</span>
    </div>
  );
}
