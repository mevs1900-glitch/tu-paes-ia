export interface Usuario {
  email: string;
  nombre: string;
  foto: string;
  estado: "pendiente" | "aprobado" | "rechazado";
  rol: "usuario" | "admin";
  token: string;
  expira: number;
}

const CLAVE = "tu_paes_ia_sesion";

export function leerUsuario(): Usuario | null {
  try {
    const u = JSON.parse(localStorage.getItem(CLAVE) || "null") as Usuario | null;
    if (!u || !u.token || u.expira < Date.now()) return null;
    return { ...u, estado: u.estado || "pendiente", rol: u.rol || "usuario" };
  } catch {
    return null;
  }
}

function guardar(u: Usuario) {
  localStorage.setItem(CLAVE, JSON.stringify(u));
}

export function cerrarSesion() {
  localStorage.removeItem(CLAVE);
  localStorage.removeItem("google_token");
}

/** Llamada a /api con la sesión del alumno. Si la sesión venció, la cierra. */
export async function api<T = any>(ruta: string, opciones: { method?: string; body?: unknown } = {}): Promise<T> {
  const u = leerUsuario();
  const r = await fetch(`/api/${ruta}`, {
    method: opciones.method || "GET",
    headers: { "Content-Type": "application/json", ...(u ? { Authorization: `Bearer ${u.token}` } : {}) },
    body: opciones.body === undefined ? undefined : JSON.stringify(opciones.body),
  });
  const d = await r.json().catch(() => ({}));
  if (r.status === 401) cerrarSesion();
  if (!r.ok) {
    const e = new Error(d.error || `Error ${r.status}`) as Error & { status?: number };
    e.status = r.status;
    throw e;
  }
  return d as T;
}

/** Cambia el token de Google por una sesión propia de 30 días */
export async function iniciarSesion(credencial: string): Promise<Usuario> {
  const d = await api<any>("sesion", { method: "POST", body: { credencial } });
  const u: Usuario = { email: d.email, nombre: d.nombre || "", foto: d.foto || "", estado: d.estado, rol: d.rol, token: d.token, expira: d.expira };
  guardar(u);
  return u;
}

/** Vuelve a consultar el estado de la cuenta (por si el administrador ya la aprobó) */
export async function refrescarEstado(): Promise<Usuario | null> {
  const u = leerUsuario();
  if (!u) return null;
  const d = await api<any>("sesion");
  const nuevo = { ...u, estado: d.estado, rol: d.rol, nombre: d.nombre || u.nombre };
  guardar(nuevo);
  return nuevo;
}
