// Dibuja a Momo en pixel art como un SVG.
//
// Cómo funciona:
// - Momo es simétrico, así que solo dibujamos la mitad izquierda (16 columnas)
//   y la espejamos para armar las 32 columnas completas.
// - Cada letra es un píxel de un color (ver PALETA). Un punto "." es transparente.
// - Los ojos se copian sin espejar, para que el brillito quede del mismo lado en los dos.
// - Cada estado de ánimo reemplaza algunas filas (cejas, ojos, boca) y puede sumar extras (la gota).

const PALETA = {
  o: '#141414', // contorno
  f: '#3b3b3e', // pelo
  h: '#6a6a70', // pelo claro
  g: '#a9a9a9', // barba y cejas grises
  w: '#ffffff', // blanco
  k: '#2a1508', // pupila
  s: '#2b3f6b', // traje
  l: '#4a68a8', // brillo del traje
  t: '#f2f2f2', // camisa
  r: '#c0392b', // corbata
  p: '#e8788a', // lengua
  d: '#5aa9e6', // gotita
};

const BASE = [
  '..............oo',
  '.............ogg',
  '..........oooogg',
  '........oohfffff',
  '.......ohfffffff',
  '..ooo.ohffffffff',
  '.offfoofffffffff',
  'offfffofffgggfff',
  'offfffofffhhffff',
  'offffoffhhoohfff',
  '.offfoffhowoohff',
  '.offofffhoooohff',
  '..oo.offhhoohfff',
  '.....offfhhhhfgg',
  '.....offfffgggoo',
  '.....offffgggggo',
  '.....offfgggwwwg',
  '......offgwwowwo',
  '......offggwwoow',
  '.......oogwwwwww',
  '.......ooowwwwww',
  '.....oosssoowwwt',
  '...oossssssssotr',
  '..oslsssssssottr',
  '.osllssssssssotr',
  '.oslsssssssssotr',
  'osssssssssssssor',
  'oooooooooooooooo',
];

const ESTADOS = {
  contento: { cambios: {}, extras: [] },
  preocupado: {
    cambios: {
      7: 'offfffofffffggff',
      17: '......offgwwwwoo',
      18: '......offggwwwww',
    },
    extras: [[25, 9, 'd'], [25, 10, 'd'], [24, 10, 'd']],
  },
  alarma: {
    cambios: {
      7: 'offfffoggggfffff',
      9: 'offffoffhoooohff',
      10: '.offfoffhowwohff',
      11: '.offofffhowkohff',
      12: '..oo.offhoooohff',
      17: '......offgwwwooo',
      18: '......offggwwopp',
    },
    extras: [],
  },
};

export function crearMomoSVG(estado = 'contento', tamPixel = 4) {
  const def = ESTADOS[estado] ?? ESTADOS.contento;

  // 1. Mitad izquierda con los cambios del estado de ánimo
  const mitad = BASE.map((fila, i) => (def.cambios[i] ?? fila).padEnd(16, '.').slice(0, 16));

  // 2. Espejamos para armar la cara completa
  const grilla = mitad.map((m) => [...m, ...[...m].reverse()]);

  // 3. Ojo derecho sin espejar (brillito del mismo lado)
  for (let y = 8; y <= 13; y++) {
    for (let i = 0; i < 6; i++) grilla[y][18 + i] = mitad[y][8 + i];
  }

  // 4. Extras (gotita, etc.)
  def.extras.forEach(([x, y, c]) => { grilla[y][x] = c; });

  // 5. Pasamos cada píxel a un <rect>
  const ancho = 32 * tamPixel;
  const alto = grilla.length * tamPixel;
  let rects = '';
  grilla.forEach((fila, y) => fila.forEach((c, x) => {
    if (PALETA[c]) {
      rects += `<rect x="${x * tamPixel}" y="${y * tamPixel}" width="${tamPixel}" height="${tamPixel}" fill="${PALETA[c]}"/>`;
    }
  }));

  return `<svg width="${ancho}" height="${alto}" viewBox="0 0 ${ancho} ${alto}" shape-rendering="crispEdges" role="img" aria-label="Momo ${estado}">${rects}</svg>`;
}
