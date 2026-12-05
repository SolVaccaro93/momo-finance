// Pantalla de bloqueo con PIN.
// - La primera vez te pide crear un PIN (y repetirlo).
// - Después te lo pide cada vez que abrís la app,
//   o si la dejaste en segundo plano más de 1 minuto.
// - Después de 5 intentos fallidos hay que esperar 30 segundos.

import { tienePin, crearPin, verificarPin } from './auth.js';
import { crearMomoSVG } from './momo.js';

const MINUTOS_PARA_BLOQUEAR = 1;
const MAX_INTENTOS = 5;
const ESPERA_MS = 30000;

export function iniciarBloqueo(alDesbloquear) {
  const pantalla = document.querySelector('#bloqueo');
  const app = document.querySelector('#app');
  const form = document.querySelector('#form-pin');
  const input = document.querySelector('#pin');
  const titulo = document.querySelector('#bloqueo-titulo');
  const error = document.querySelector('#bloqueo-error');
  const momo = document.querySelector('#bloqueo-momo');

  let modo = 'entrar';     // 'crear' o 'entrar'
  let pinNuevo = null;     // primer PIN escrito al crearlo
  let intentos = 0;
  let esperarHasta = 0;
  let yaArranco = false;
  let ocultoDesde = null;

  function bloquear() {
    modo = tienePin() ? 'entrar' : 'crear';
    pinNuevo = null;
    titulo.textContent = modo === 'crear' ? 'Creá un PIN de 4 a 6 números' : 'Ingresá tu PIN';
    momo.innerHTML = crearMomoSVG('contento', 3);
    input.value = '';
    error.textContent = '';
    app.hidden = true;
    pantalla.hidden = false;
    input.focus();
  }

  function desbloquear() {
    pantalla.hidden = true;
    app.hidden = false;
    intentos = 0;
    if (!yaArranco) {
      yaArranco = true;
      alDesbloquear();
    }
  }

  form.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    const pin = input.value.trim();
    input.value = '';

    if (!/^\d{4,6}$/.test(pin)) {
      error.textContent = 'El PIN tiene que tener entre 4 y 6 números.';
      return;
    }

    if (modo === 'crear') {
      if (pinNuevo === null) {
        pinNuevo = pin;
        titulo.textContent = 'Repetí el PIN';
        error.textContent = '';
        return;
      }
      if (pin !== pinNuevo) {
        pinNuevo = null;
        titulo.textContent = 'Creá un PIN de 4 a 6 números';
        error.textContent = 'No coinciden, probemos de nuevo.';
        return;
      }
      await crearPin(pin);
      desbloquear();
      return;
    }

    if (Date.now() < esperarHasta) {
      const segundos = Math.ceil((esperarHasta - Date.now()) / 1000);
      error.textContent = `Esperá ${segundos} segundos.`;
      return;
    }

    if (await verificarPin(pin)) {
      desbloquear();
      return;
    }

    intentos++;
    if (intentos >= MAX_INTENTOS) {
      intentos = 0;
      esperarHasta = Date.now() + ESPERA_MS;
      error.textContent = 'Demasiados intentos. Esperá 30 segundos.';
      momo.innerHTML = crearMomoSVG('alarma', 3);
    } else {
      error.textContent = 'PIN incorrecto.';
      momo.innerHTML = crearMomoSVG('preocupado', 3);
    }
  });

  // Si la app estuvo en segundo plano un rato, se vuelve a bloquear
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      ocultoDesde = Date.now();
    } else if (ocultoDesde && tienePin() && Date.now() - ocultoDesde > MINUTOS_PARA_BLOQUEAR * 60000) {
      bloquear();
    }
  });

  bloquear();
  return { bloquear };
}
