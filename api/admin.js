/**
 * /api/admin — solo para el administrador (rol "admin" en la base de datos).
 *  GET ?vista=resumen                 → usuarios, estadísticas y actividad reciente
 *  GET ?vista=usuario&email=...       → avance completo de un alumno
 *  GET ?vista=reportes                → preguntas reportadas sin resolver
 *  POST { accion: "estado", email, estado }   → aprobar, rechazar o volver a pendiente
 *  POST { accion: "resolver", id }            → marca un reporte como revisado
 */
import { ahora, leerCuerpo, registrar, responderError, sql, usuarioDe, ErrorApi } from "./_comun.js";

function resumirIntentos(intentos) {
  const porPrueba = {};
  for (const i of intentos) {
    const p = (porPrueba[i.prueba] ||= { intentos: 0, correctas: 0, total: 0, ultimo: null, mejor: 0 });
    p.intentos++;
    p.correctas += i.correctas;
    p.total += i.total;
    p.mejor = Math.max(p.mejor, i.puntaje);
    if (!p.ultimo || i.fecha > p.ultimo.fecha) p.ultimo = { fecha: i.fecha, puntaje: i.puntaje };
  }
  return porPrueba;
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  try {
    const admin = await usuarioDe(req, { admin: true });

    if (req.method === "GET") {
      const vista = req.query?.vista || new URL(req.url, "http://x").searchParams.get("vista");
      const emailQ = req.query?.email || new URL(req.url, "http://x").searchParams.get("email");

      if (vista === "usuario") {
        if (!emailQ) throw new ErrorApi("Falta el correo", 400);
        const [u] = await sql("SELECT * FROM usuarios WHERE email = ?", [String(emailQ).toLowerCase()]);
        if (!u) throw new ErrorApi("Usuario no encontrado", 404);
        const intentos = (await sql("SELECT * FROM intentos WHERE email = ? ORDER BY fecha DESC LIMIT 500", [u.email]))
          .map((i) => ({ ...i, ejes: JSON.parse(i.ejes || "{}") }));
        const ejes = {};
        for (const i of intentos) {
          for (const [eje, v] of Object.entries(i.ejes || {})) {
            const k = `${i.prueba}|${eje}`;
            ejes[k] ||= { prueba: i.prueba, eje, ok: 0, total: 0 };
            ejes[k].ok += v.ok;
            ejes[k].total += v.total;
          }
        }
        return res.status(200).json({ usuario: u, intentos, porPrueba: resumirIntentos(intentos), ejes: Object.values(ejes) });
      }

      if (vista === "reportes") {
        const reportes = (await sql("SELECT * FROM reportes WHERE resuelto = 0 ORDER BY fecha DESC LIMIT 200"))
          .map((r) => ({ ...r, pregunta: JSON.parse(r.pregunta || "{}") }));
        return res.status(200).json({ reportes });
      }

      // Resumen general
      const [usuarios, intentos, actividad, reportes] = await Promise.all([
        sql("SELECT email, nombre, foto, estado, rol, creado_en, ultimo_ingreso FROM usuarios ORDER BY creado_en DESC LIMIT 1000"),
        sql("SELECT email, prueba, puntaje, correctas, total, fecha FROM intentos ORDER BY fecha DESC LIMIT 10000"),
        sql("SELECT * FROM actividad ORDER BY fecha DESC LIMIT 40"),
        sql("SELECT id FROM reportes WHERE resuelto = 0 LIMIT 1000"),
      ]);
      const porUsuario = {};
      for (const i of intentos) (porUsuario[i.email] ||= []).push(i);
      const hace7 = Date.now() - 7 * 864e5;
      const lista = usuarios.map((u) => {
        const suyos = porUsuario[u.email] || [];
        return {
          ...u,
          intentos: suyos.length,
          promedio: suyos.length ? Math.round(suyos.reduce((a, x) => a + x.puntaje, 0) / suyos.length) : null,
          ultimaPractica: suyos[0]?.fecha || null,
          porPrueba: resumirIntentos(suyos),
        };
      });
      const stats = {
        usuarios: usuarios.length,
        pendientes: usuarios.filter((u) => u.estado === "pendiente").length,
        aprobados: usuarios.filter((u) => u.estado === "aprobado").length,
        activos7: new Set(intentos.filter((i) => new Date(i.fecha).getTime() > hace7).map((i) => i.email)).size,
        intentos: intentos.length,
        preguntas: intentos.reduce((a, i) => a + i.total, 0),
        reportes: reportes.length,
        porPrueba: resumirIntentos(intentos),
      };
      return res.status(200).json({ stats, usuarios: lista, actividad, yo: admin.email });
    }

    if (req.method !== "POST") return res.status(405).json({ error: "Método no permitido" });
    const b = leerCuerpo(req);

    if (b.accion === "estado") {
      const email = String(b.email || "").toLowerCase();
      if (!["aprobado", "rechazado", "pendiente"].includes(b.estado)) throw new ErrorApi("Estado no válido", 400);
      const [u] = await sql("SELECT * FROM usuarios WHERE email = ?", [email]);
      if (!u) throw new ErrorApi("Usuario no encontrado", 404);
      if (u.rol === "admin") throw new ErrorApi("La cuenta de administrador no se puede cambiar desde la app.", 400);
      const [act] = await sql(
        "UPDATE usuarios SET estado = ?, revisado_por = ?, revisado_en = ? WHERE email = ? AND rol <> 'admin' RETURNING *",
        [b.estado, admin.email, ahora(), email]
      );
      const tipo = b.estado === "aprobado" ? (u.estado === "rechazado" ? "restaurado" : "aprobado") : b.estado === "rechazado" ? (u.estado === "aprobado" ? "revocado" : "rechazado") : "restaurado";
      await registrar(email, tipo, `por ${admin.email}`);
      return res.status(200).json({ usuario: act });
    }

    if (b.accion === "resolver") {
      if (typeof b.id !== "string" || !/^[0-9a-f-]{36}$/.test(b.id)) throw new ErrorApi("Id no válido", 400);
      await sql("UPDATE reportes SET resuelto = 1 WHERE id = ?", [b.id]);
      return res.status(200).json({ ok: true });
    }
    throw new ErrorApi("Acción no válida", 400);
  } catch (e) {
    return responderError(res, e);
  }
}
