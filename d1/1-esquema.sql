-- =====================================================================
-- Tu PAES IA · Esquema de base de datos (Cloudflare D1 / SQLite)
-- Ejecutar en Cloudflare > Storage & databases > D1 > tu-paes-ia > Console.
-- Es idempotente: se puede correr más de una vez sin borrar datos.
--
-- Seguridad: D1 no se abre a internet. Solo las funciones /api de Vercel
-- entran, con un token de Cloudflare que vive en las variables de Vercel.
-- =====================================================================

CREATE TABLE IF NOT EXISTS usuarios (
  email          TEXT PRIMARY KEY CHECK (email = lower(email) AND instr(email, '@') > 1),
  nombre         TEXT NOT NULL DEFAULT '' CHECK (length(nombre) <= 80),
  foto           TEXT NOT NULL DEFAULT '' CHECK (length(foto) <= 500),
  estado         TEXT NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente','aprobado','rechazado')),
  rol            TEXT NOT NULL DEFAULT 'usuario' CHECK (rol IN ('usuario','admin')),
  creado_en      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  ultimo_ingreso TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  revisado_por   TEXT,
  revisado_en    TEXT
);

CREATE TABLE IF NOT EXISTS intentos (
  id        TEXT PRIMARY KEY,
  email     TEXT NOT NULL REFERENCES usuarios(email) ON DELETE CASCADE,
  fecha     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  prueba    TEXT NOT NULL CHECK (prueba IN ('lenguaje','matematicas','m2','ciencias','historia')),
  modulo    TEXT CHECK (modulo IS NULL OR modulo IN ('comun','biologia','fisica','quimica')),
  audiencia TEXT NOT NULL CHECK (audiencia IN ('media','egresados')),
  nivel     INTEGER NOT NULL CHECK (nivel BETWEEN 1 AND 4),
  modo      TEXT NOT NULL CHECK (modo IN ('practica','ensayo')),
  total     INTEGER NOT NULL CHECK (total BETWEEN 1 AND 100),
  correctas INTEGER NOT NULL CHECK (correctas BETWEEN 0 AND total),
  omitidas  INTEGER NOT NULL DEFAULT 0 CHECK (omitidas BETWEEN 0 AND total),
  puntaje   INTEGER NOT NULL CHECK (puntaje BETWEEN 100 AND 1000),
  segundos  INTEGER NOT NULL DEFAULT 0 CHECK (segundos BETWEEN 0 AND 20000),
  ejes      TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(ejes))
);
CREATE INDEX IF NOT EXISTS intentos_email_fecha ON intentos (email, fecha DESC);

CREATE TABLE IF NOT EXISTS reportes (
  id       TEXT PRIMARY KEY,
  email    TEXT NOT NULL REFERENCES usuarios(email) ON DELETE CASCADE,
  fecha    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  prueba   TEXT NOT NULL,
  motivo   TEXT NOT NULL CHECK (length(motivo) <= 120),
  pregunta TEXT NOT NULL CHECK (json_valid(pregunta)),
  resuelto INTEGER NOT NULL DEFAULT 0 CHECK (resuelto IN (0,1))
);

CREATE TABLE IF NOT EXISTS actividad (
  id      INTEGER PRIMARY KEY AUTOINCREMENT,
  fecha   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  email   TEXT NOT NULL,
  tipo    TEXT NOT NULL CHECK (tipo IN ('ingreso','solicitud','aprobado','rechazado','revocado','restaurado')),
  detalle TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS actividad_fecha ON actividad (fecha DESC);

-- Administrador raíz (no se puede cambiar desde la app)
INSERT INTO usuarios (email, nombre, estado, rol)
VALUES ('mevs1900@gmail.com', 'Administrador', 'aprobado', 'admin')
ON CONFLICT (email) DO UPDATE SET estado = 'aprobado', rol = 'admin';
