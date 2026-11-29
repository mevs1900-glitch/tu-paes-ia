/**
 * /api/sesion
 *  POST { credencial }  → verifica el token de Google, crea o actualiza al usuario
 *                          (nace "pendiente") y entrega una sesión propia de 30 días.
 *  GET (con sesión)     → estado actual de la cuenta (para la pantalla "en revisión").
 */
import {
  ADMIN_EMAIL, ahora, firmarSesion, leerCuerpo, leerSesion, registrar,
  responderError, sql, verificarGoogle, ErrorApi,
} from "./_comun.js";

const publico = (u) => ({ email: u.email, nombre: u.nombre, foto: u.foto, estado: u.estado, rol: u.rol });

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  try {
    if (req.method === "GET") {
      const s = leerSesion(req);
      if (!s) throw new ErrorApi("Sesión vencida", 401);
      const [u] = await sql("SELECT * FROM usuarios WHERE email = ?", [s.email]);
      if (!u) throw new ErrorApi("Cuenta no encontrada", 401);
      return res.status(200).json(publico(u));
    }
    if (req.method !== "POST") return res.status(405).json({ error: "Método no permitido" });

    const { credencial } = leerCuerpo(req);
    const g = await verificarGoogle(credencial);
    if (!g) throw new ErrorApi("No pudimos verificar tu cuenta de Google. Intenta de nuevo.", 401);

    const [existente] = await sql("SELECT * FROM usuarios WHERE email = ?", [g.email]);
    let u;
    if (existente) {
      [u] = await sql(
        "UPDATE usuarios SET nombre = ?, foto = ?, ultimo_ingreso = ? WHERE email = ? RETURNING *",
        [g.nombre || existente.nombre, g.foto, ahora(), g.email]
      );
      await registrar(g.email, "ingreso");
    } else {
      const esAdmin = g.email === ADMIN_EMAIL;
      [u] = await sql(
        "INSERT INTO usuarios (email, nombre, foto, estado, rol) VALUES (?, ?, ?, ?, ?) RETURNING *",
        [g.email, g.nombre, g.foto, esAdmin ? "aprobado" : "pendiente", esAdmin ? "admin" : "usuario"]
      );
      await registrar(g.email, "solicitud", g.nombre);
    }
    const { token, expira } = firmarSesion(g.email);
    return res.status(200).json({ token, expira, ...publico(u) });
  } catch (e) {
    return responderError(res, e);
  }
}
