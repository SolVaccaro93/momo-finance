# Momo Finance 🐶💸

Mi app personal para controlar gastos, con Momo como asistente.

## Cómo correrla en la compu

1. Abrí esta carpeta en VS Code (Archivo → Abrir carpeta).
2. Instalá la extensión **Live Server** (de Ritwick Dey).
3. Clic derecho en `index.html` → **Open with Live Server**.

> No funciona con doble clic sobre `index.html`, porque usa módulos de JavaScript (`import`/`export`) y esos necesitan un servidor.

## Archivos

| Archivo         | Qué hace                                        |
|-----------------|-------------------------------------------------|
| `index.html`    | Estructura de la pantalla                       |
| `styles.css`    | Estilos (pensados para el celu)                 |
| `app.js`        | Lógica: anotar, editar, borrar, totales, lista  |
| `storage.js`    | Guarda y lee los gastos del navegador           |
| `categorias.js` | Categorías y tipos (fijo, necesario, prescindible) |
| `momo.js`       | Dibuja a Momo en pixel art                      |
| `auth.js`       | Crea y verifica el PIN (guarda solo un hash)    |
| `bloqueo.js`    | Pantalla de bloqueo con PIN                     |
| `respaldo.js`   | Descargar y restaurar backups (.json)           |

## Si me olvido el PIN

En el navegador: F12 → Application → Local Storage → borrar la clave `momo-finance:pin`.
Al recargar, la app pide crear un PIN nuevo y los gastos siguen ahí.

## Instalar en el iPhone

Abrir el link en Safari → Compartir → "Agregar a pantalla de inicio".

## Etapas

- [x] 1. Cargar gastos y ver la lista
- [ ] 2. Resúmenes y gráficos semanales y mensuales
- [ ] 3. Gastos fijos recurrentes y presupuesto
- [ ] 4. Momo con más reacciones y recordatorios
- [x] 5. Instalarla en el iPhone y exportar backup
