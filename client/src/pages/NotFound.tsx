import { Link } from "wouter";
import { Simbolo } from "@/components/Marca";

export default function NotFound() {
  return (
    <main className="tp-wrap" style={{ paddingTop: 120, paddingBottom: 120 }}>
      <Simbolo ancho={120} marcada={-1} />
      <h1 className="tp-h2" style={{ marginTop: 28 }}>Esta página no existe</h1>
      <p className="tp-lead" style={{ marginTop: 16 }}>Puede que el enlace esté mal escrito.</p>
      <Link href="/" className="tp-btn" style={{ marginTop: 28 }}>Ir al inicio</Link>
    </main>
  );
}
