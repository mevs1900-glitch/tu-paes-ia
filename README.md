# Tu PAES IA

Práctica de las cinco pruebas PAES (Competencia Lectora, M1, M2, Ciencias e Historia)
para estudiantes de 1° a 4° medio y egresados. Preguntas creadas con IA (DeepSeek, con
Gemini de respaldo) y un banco manual por si la IA no responde.

**Autor:** Manuel Valenzuela · Chile · 2026 · Uso gratuito, sin cobro.

## Qué archivo editar

| Quiero cambiar… | Archivo |
|---|---|
| Textos de la portada | `client/src/pages/Inicio.tsx` |
| Pruebas, colores, niveles | `client/src/lib/pruebas.ts` |
| Colores y estilos generales | `client/src/index.css` |
| Preguntas del banco de respaldo | `client/src/data/*.ts` |
| Cómo se piden las preguntas a la IA | `api/preguntas.js` |
| Claves, proveedores de IA, administrador | `api/_comun.js` (y variables en Vercel) |
| Panel de administración | `client/src/pages/Admin.tsx` y `AdminAlumno.tsx` |
| Temarios oficiales (fuentes de cada pregunta) | `api/_temarios.js` y `client/src/data/fuentes.ts` |
| Base de datos (Cloudflare D1) | `d1/1-esquema.sql` (la app la crea sola) |

## Variables en Vercel (sin prefijo VITE_)

- `SESSION_SECRET` (obligatoria): texto al azar de 40+ caracteres.
- `DEEPSEEK_API_KEY`: proveedor principal.
- `GEMINI_API_KEY`: primer respaldo (opcional, recomendado).
- `GROQ_API_KEY`: segundo respaldo (opcional).
- `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_D1_ID` y `CLOUDFLARE_API_TOKEN` (obligatorias): base de datos D1. El token solo con permiso "D1: Edit".

Administrador: mevs1900@gmail.com (fijado en `d1/1-esquema.sql` y `api/_comun.js`).
Cada cuenta nueva queda "pendiente" hasta que el administrador la aprueba en /admin.

## Versiones

- v5 (29-11-2026): diseño "Hoja de respuestas", 5 pruebas, IA en servidor (DeepSeek, con Gemini y Groq de respaldo), base de datos Cloudflare D1, administrador con aprobación de cuentas, avance por alumno y fuentes oficiales DEMRE.
- v1 a v3: maqueta inicial con Lectora y M1.
