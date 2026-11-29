import { useEffect, useState } from "react";
import { Redirect, useLocation } from "wouter";
import { Cabecera, Simbolo } from "@/components/Marca";
import { leerUsuario, refrescarEstado } from "@/lib/sesion";

export default function Pendiente() {
  const [, ir] = useLocation();
  const [u, setU] = useState(leerUsuario());
  const [revisando, setRevisando] = useState(false);
  const [error, setError] = useState("");

  const revisar = async () => {
    setRevisando(true);
    setError("");
    try {
      const n = await refrescarEstado();
      setU(n);
      if (n?.estado === "aprobado") ir(n.rol === "admin" ? "/admin" : "/panel");
    } catch (e) {
      setError(e instanceof Error ? e.message : "No pudimos revisar tu estado.");
    } finally {
      setRevisando(false);
    }
  };
  useEffect(() => { revisar(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (!u) return <Redirect to="/" />;
  const rechazada = u.estado === "rechazado";
  return (
    <>
      <Cabecera />
      <main className="tp-wrap" style={{ paddingTop: 72, paddingBottom: 120, maxWidth: 760 }}>
        <Simbolo ancho={120} marcada={rechazada ? -1 : 2} />
        <h1 className="tp-h2" style={{ marginTop: 28 }}>{rechazada ? "Tu acceso no fue aprobado" : "Solicitud en revisión"}</h1>
        <p className="tp-lead" style={{ marginTop: 18 }}>
          {rechazada
            ? "El administrador no aprobó esta cuenta. Si crees que es un error, habla con quien te compartió la app."
            : `Tu cuenta (${u.email}) quedó registrada. Cuando el administrador la apruebe, podrás empezar a practicar.`}
        </p>
        {!rechazada && (
          <button className="tp-btn" style={{ marginTop: 32 }} onClick={revisar} disabled={revisando}>
            {revisando ? "Revisando…" : "Ya me aprobaron, revisar"}
          </button>
        )}
        {error && <p className="tp-error" style={{ marginTop: 16 }}>{error}</p>}
      </main>
    </>
  );
}
