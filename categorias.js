// Categorías y tipos de gasto.
// Cada categoría ya tiene su tipo asignado, así cargar un gasto es un solo toque.
// Para agregar o cambiar categorías, solo editás esta lista.

export const TIPOS = {
  fijo:         { nombre: 'Fijos',         color: '#2b3f6b' },
  necesario:    { nombre: 'Necesarios',    color: '#3a7d44' },
  prescindible: { nombre: 'Prescindibles', color: '#c0392b' },
};

export const CATEGORIAS = [
  // Fijos: no los podés evitar este mes
  { id: 'facu',          nombre: 'Facu',          emoji: '🎓', tipo: 'fijo' },
  { id: 'tarjeta',       nombre: 'Tarjeta',       emoji: '💳', tipo: 'fijo' },
  { id: 'prestamo',      nombre: 'Préstamo',      emoji: '🏦', tipo: 'fijo' },
  { id: 'servicios',     nombre: 'Servicios',     emoji: '💡', tipo: 'fijo' },
  { id: 'alquiler',      nombre: 'Alquiler',      emoji: '🏠', tipo: 'fijo' },
  { id: 'clases',        nombre: 'Clases',        emoji: '📚', tipo: 'fijo' },
  { id: 'gym',           nombre: 'Gym',           emoji: '🏋️', tipo: 'fijo' },

  // Necesarios: del día a día
  { id: 'super',         nombre: 'Super',         emoji: '🛒', tipo: 'necesario' },
  { id: 'transporte',    nombre: 'Transporte',    emoji: '🚌', tipo: 'necesario' },
  { id: 'salud',         nombre: 'Salud',         emoji: '💊', tipo: 'necesario' },
  { id: 'momo',          nombre: 'Momo',          emoji: '🐶', tipo: 'necesario' },

  // Prescindibles: donde está el ahorro
  { id: 'delivery',      nombre: 'Delivery',      emoji: '🛵', tipo: 'prescindible' },
  { id: 'comida-afuera', nombre: 'Comida afuera', emoji: '🍽️', tipo: 'prescindible' },
  { id: 'ocio',          nombre: 'Ocio',          emoji: '🎮', tipo: 'prescindible' },
  { id: 'compras',       nombre: 'Compras',       emoji: '🛍️', tipo: 'prescindible' },
];

// Categorías renombradas: el id viejo apunta al nuevo,
// así los gastos que ya estaban guardados siguen apareciendo bien.
const RENOMBRADAS = {
  piano: 'clases',
};

export function buscarCategoria(id) {
  const idActual = RENOMBRADAS[id] ?? id;
  return CATEGORIAS.find((c) => c.id === idActual);
}
