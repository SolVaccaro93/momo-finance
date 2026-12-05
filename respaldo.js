// Backup de los datos.
//
// Los gastos viven en el navegador del dispositivo (localStorage).
// Eso tiene dos riesgos: borrar los datos de Safari o cambiar de celu.
// Por eso:
// 1. Pedimos al navegador "almacenamiento persistente", para que no borre
//    los datos por su cuenta cuando necesita espacio.
// 2. Podés descargar un backup (un archivo .json) y restaurarlo cuando quieras.

import { leerGastos, guardarGastos, leerIngresos, guardarIngresos } from './storage.js';

const CLAVE_ULTIMO_BACKUP = 'momo-finance:ultimo-backup';

function fechaHoy() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export async function pedirAlmacenamientoPersistente() {
  try {
    if (navigator.storage?.persist) return await navigator.storage.persist();
  } catch {
    // Si el navegador no lo soporta, seguimos igual
  }
  return false;
}

export function descargarRespaldo() {
  const datos = {
    app: 'momo-finance',
    version: 1,
    creado: new Date().toISOString(),
    gastos: leerGastos(),
    ingresos: leerIngresos(),
  };

  // Armamos un archivo en memoria y simulamos un clic en un link de descarga
  const archivo = new Blob([JSON.stringify(datos, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(archivo);
  const link = document.createElement('a');
  link.href = url;
  link.download = `momo-finance-backup-${fechaHoy()}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  localStorage.setItem(CLAVE_ULTIMO_BACKUP, String(Date.now()));
}

export async function restaurarRespaldo(archivo) {
  let datos;
  try {
    datos = JSON.parse(await archivo.text());
  } catch {
    throw new Error('No pude leer el archivo.');
  }
  if (datos?.app !== 'momo-finance' || !Array.isArray(datos.gastos)) {
    throw new Error('Ese archivo no es un backup de Momo Finance.');
  }
  guardarGastos(datos.gastos);
  guardarIngresos(datos.ingresos ?? {});
  return datos;
}

// Días desde el último backup (null si nunca se hizo)
export function diasDesdeUltimoBackup() {
  const ultimo = Number(localStorage.getItem(CLAVE_ULTIMO_BACKUP));
  if (!ultimo) return null;
  return Math.floor((Date.now() - ultimo) / 86400000);
}
