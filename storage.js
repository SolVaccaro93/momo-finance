// Guarda y lee los datos en el almacenamiento del navegador (localStorage).
// Los datos quedan en el dispositivo: no viajan a ningún servidor.
// localStorage solo guarda texto, por eso convertimos a JSON al guardar y al leer.

const CLAVE_GASTOS = 'momo-finance:gastos';
const CLAVE_INGRESOS = 'momo-finance:ingresos'; // { "2026-12": 1000000, ... }

function leer(clave, porDefecto) {
  try {
    const texto = localStorage.getItem(clave);
    return texto ? JSON.parse(texto) : porDefecto;
  } catch {
    // Si el dato está corrupto o el navegador no deja leer, arrancamos vacío
    return porDefecto;
  }
}

function guardar(clave, valor) {
  try {
    localStorage.setItem(clave, JSON.stringify(valor));
    return true;
  } catch {
    return false;
  }
}

export const leerGastos = () => leer(CLAVE_GASTOS, []);
export const guardarGastos = (gastos) => guardar(CLAVE_GASTOS, gastos);

export const leerIngresos = () => leer(CLAVE_INGRESOS, {});
export const guardarIngresos = (ingresos) => guardar(CLAVE_INGRESOS, ingresos);
