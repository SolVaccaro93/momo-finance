// PIN de acceso.
//
// Nunca guardamos el PIN tal cual: guardamos un "hash", que es como una huella
// digital del PIN. Para verificar, calculamos la huella de lo que escribiste
// y la comparamos con la guardada.
// La "sal" es un valor al azar que se mezcla con el PIN, así la huella
// es distinta aunque dos personas usen el mismo PIN.

const CLAVE_PIN = 'momo-finance:pin';

const aHex = (buffer) =>
  [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('');

async function hashear(pin, sal) {
  const datos = new TextEncoder().encode(sal + pin);
  return aHex(await crypto.subtle.digest('SHA-256', datos));
}

export function tienePin() {
  return localStorage.getItem(CLAVE_PIN) !== null;
}

export async function crearPin(pin) {
  const sal = aHex(crypto.getRandomValues(new Uint8Array(16)));
  const hash = await hashear(pin, sal);
  localStorage.setItem(CLAVE_PIN, JSON.stringify({ sal, hash }));
}

export async function verificarPin(pin) {
  try {
    const { sal, hash } = JSON.parse(localStorage.getItem(CLAVE_PIN));
    return (await hashear(pin, sal)) === hash;
  } catch {
    return false;
  }
}
