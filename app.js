// Lógica principal de Momo Finance (etapa 1):
// anotar, editar y borrar gastos, mostrar totales y la lista del mes.

import { leerGastos, guardarGastos, leerIngresos, guardarIngresos } from './storage.js';
import { CATEGORIAS, TIPOS, buscarCategoria } from './categorias.js';
import { crearMomoSVG } from './momo.js';
import { iniciarBloqueo } from './bloqueo.js';
import {
  descargarRespaldo, restaurarRespaldo, pedirAlmacenamientoPersistente, diasDesdeUltimoBackup,
} from './respaldo.js';

// ---------- Estado de la app ----------
// Todo lo que la pantalla necesita saber vive acá.
// Cuando algo cambia, actualizamos el estado y volvemos a dibujar (render).
const estado = {
  gastos: leerGastos(),
  ingresos: leerIngresos(), // ingreso por mes: { "2026-12": 2400000 }
  categoriaElegida: null,
  editandoId: null,
  mostrarIngreso: false, // el ingreso arranca oculto con "••••"
};

// ---------- Atajos al HTML ----------
const $ = (selector) => document.querySelector(selector);
const el = {
  momo: $('#momo'),
  frase: $('#momo-frase'),
  bloquear: $('#bloquear'),
  ingresoTitulo: $('#ingreso-titulo'),
  ingresoInfo: $('#ingreso-info'),
  editarIngreso: $('#editar-ingreso'),
  verIngreso: $('#ver-ingreso'),
  estadoBackup: $('#estado-backup'),
  descargarBackup: $('#descargar-backup'),
  restaurarBackup: $('#restaurar-backup'),
  archivoBackup: $('#archivo-backup'),
  errorBackup: $('#error-backup'),
  formIngreso: $('#form-ingreso'),
  ingresoInput: $('#ingreso-input'),
  ingresoError: $('#ingreso-error'),
  totalHoy: $('#total-hoy'),
  totalMes: $('#total-mes'),
  porTipo: $('#por-tipo'),
  form: $('#form-gasto'),
  formTitulo: $('#form-titulo'),
  monto: $('#monto'),
  categorias: $('#categorias'),
  nota: $('#nota'),
  fecha: $('#fecha'),
  error: $('#error'),
  cancelar: $('#cancelar'),
  guardar: $('#guardar'),
  lista: $('#lista'),
};

// ---------- Utilidades ----------
const formatoPesos = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  minimumFractionDigits: 0, // sin ",00" cuando el monto es redondo
  maximumFractionDigits: 2,
});
const pesos = (n) => formatoPesos.format(n);

// Fecha local en formato AAAA-MM-DD (sin problemas de zona horaria)
function fechaISO(fecha = new Date()) {
  const a = fecha.getFullYear();
  const m = String(fecha.getMonth() + 1).padStart(2, '0');
  const d = String(fecha.getDate()).padStart(2, '0');
  return `${a}-${m}-${d}`;
}

// Acepta "1500", "1.500" o "1500,50" (formato argentino)
function parsearMonto(texto) {
  const limpio = texto.trim().replace(/\./g, '').replace(',', '.');
  const n = Number(limpio);
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null;
}

// Evita que una nota con caracteres raros rompa el HTML
function escaparHTML(texto) {
  return texto.replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

function nombreDelDia(iso) {
  const hoy = fechaISO();
  const ayer = fechaISO(new Date(Date.now() - 86400000));
  if (iso === hoy) return 'Hoy';
  if (iso === ayer) return 'Ayer';
  const [a, m, d] = iso.split('-').map(Number);
  return new Date(a, m - 1, d).toLocaleDateString('es-AR', {
    weekday: 'long', day: 'numeric', month: 'short',
  });
}

const sumar = (lista) => lista.reduce((total, g) => total + g.monto, 0);
const gastosDelDia = (iso) => estado.gastos.filter((g) => g.fecha === iso);
const gastosDelMes = (mes) => estado.gastos.filter((g) => g.fecha.startsWith(mes));
const tipoDe = (gasto) => buscarCategoria(gasto.categoria)?.tipo ?? 'necesario';
const mesActual = () => fechaISO().slice(0, 7);

// Qué porcentaje del ingreso del mes ya se gastó (null si no cargaste el ingreso)
function porcentajeDelIngreso() {
  const ingreso = estado.ingresos[mesActual()];
  if (!ingreso) return null;
  return Math.round((sumar(gastosDelMes(mesActual())) / ingreso) * 100);
}

// ---------- Momo ----------
function elegirAnimo() {
  const deHoy = gastosDelDia(fechaISO());
  const prescindibles = deHoy.filter((g) => tipoDe(g) === 'prescindible').length;
  const pct = porcentajeDelIngreso();

  // Primero mira el mes completo: es lo más importante
  if (pct !== null && pct >= 100) {
    return { animo: 'alarma', frase: 'Ya gastaste más que el ingreso de este mes 🚨 Frenemos los prescindibles.' };
  }
  if (pct !== null && pct >= 90) {
    return { animo: 'alarma', frase: `¡Guau! Ya usaste el ${pct}% del ingreso 🚨` };
  }
  if (pct !== null && pct >= 75) {
    return { animo: 'preocupado', frase: `Va el ${pct}% del ingreso. Vamos con cuidado 🐾` };
  }

  if (deHoy.length === 0) {
    return { animo: 'contento', frase: '¡Hola Sol! ¿Anotamos lo de hoy? 🐾' };
  }
  if (prescindibles >= 3) {
    return { animo: 'alarma', frase: `¡Guau! Ya van ${prescindibles} gastos prescindibles hoy 🚨` };
  }
  if (prescindibles === 2) {
    return { animo: 'preocupado', frase: 'Mmm... ojo con los gustitos de hoy 👀' };
  }
  const n = deHoy.length;
  return { animo: 'contento', frase: `¡Bien! Llevás ${n} ${n === 1 ? 'gasto anotado' : 'gastos anotados'} hoy.` };
}

function renderMomo() {
  const { animo, frase } = elegirAnimo();
  el.momo.innerHTML = crearMomoSVG(animo, 4);
  el.frase.textContent = frase;
}

// ---------- Ingreso ----------
function renderIngreso() {
  const mes = mesActual();
  const nombreMes = new Date().toLocaleDateString('es-AR', { month: 'long' });
  el.ingresoTitulo.textContent = `Ingreso mensual · ${nombreMes}`;

  const ingreso = estado.ingresos[mes];
  if (!ingreso) {
    el.ingresoInfo.innerHTML = `
      <button type="button" class="boton secundario" data-accion="cargar-ingreso">
        Cargar ingreso mensual
      </button>`;
    return;
  }

  const gastado = sumar(gastosDelMes(mes));
  const disponible = ingreso - gastado;
  const pct = porcentajeDelIngreso();
  const nivel = pct >= 90 ? 'alto' : pct >= 75 ? 'medio' : 'bajo';

  el.ingresoInfo.innerHTML = `
    <strong class="disponible ${disponible < 0 ? 'negativo' : ''}">${pesos(disponible)}</strong>
    <span class="etiqueta">${disponible < 0 ? 'por encima del ingreso' : 'disponible'}</span>
    <div class="barra" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.min(pct, 100)}">
      <div class="barra-relleno ${nivel}" style="width:${Math.min(pct, 100)}%"></div>
    </div>
    <p class="ingreso-detalle">Gastaste el ${pct}% de
      <span class="${estado.mostrarIngreso ? '' : 'oculto'}">${estado.mostrarIngreso ? pesos(ingreso) : '$ ••••••'}</span>
    </p>`;
}

el.verIngreso.addEventListener('click', () => {
  estado.mostrarIngreso = !estado.mostrarIngreso;
  el.verIngreso.textContent = estado.mostrarIngreso ? '🙈' : '👁️';
  el.verIngreso.setAttribute('aria-pressed', String(estado.mostrarIngreso));
  el.verIngreso.setAttribute('aria-label', estado.mostrarIngreso ? 'Ocultar ingreso' : 'Mostrar ingreso');
  renderIngreso();
});

function abrirFormIngreso() {
  const ingreso = estado.ingresos[mesActual()];
  el.ingresoInput.value = ingreso ? String(ingreso).replace('.', ',') : '';
  el.ingresoError.textContent = '';
  el.formIngreso.hidden = false;
  el.ingresoInput.focus();
}

el.editarIngreso.addEventListener('click', abrirFormIngreso);

el.ingresoInfo.addEventListener('click', (evento) => {
  if (evento.target.closest('[data-accion="cargar-ingreso"]')) abrirFormIngreso();
});

el.formIngreso.addEventListener('submit', (evento) => {
  evento.preventDefault();
  const ingreso = parsearMonto(el.ingresoInput.value);
  if (ingreso === null) {
    el.ingresoError.textContent = 'Poné un monto válido, por ejemplo 1.000.000';
    return;
  }
  estado.ingresos[mesActual()] = ingreso;
  guardarIngresos(estado.ingresos);
  el.formIngreso.hidden = true;
  el.ingresoError.textContent = '';
  renderTodo();
});

// ---------- Resumen ----------
function renderResumen() {
  const mes = fechaISO().slice(0, 7);
  const delMes = gastosDelMes(mes);

  el.totalHoy.textContent = pesos(sumar(gastosDelDia(fechaISO())));
  el.totalMes.textContent = pesos(sumar(delMes));

  el.porTipo.innerHTML = Object.entries(TIPOS).map(([id, tipo]) => {
    const total = sumar(delMes.filter((g) => tipoDe(g) === id));
    return `
      <div class="pildora" style="--color:${tipo.color}">
        <span>${tipo.nombre}</span>
        <strong>${pesos(total)}</strong>
      </div>`;
  }).join('');
}

// ---------- Categorías (botones) ----------
function renderCategorias() {
  el.categorias.innerHTML = Object.entries(TIPOS).map(([idTipo, tipo]) => {
    const botones = CATEGORIAS
      .filter((c) => c.tipo === idTipo)
      .map((c) => `
        <button type="button" class="chip ${estado.categoriaElegida === c.id ? 'activo' : ''}"
                data-categoria="${c.id}" style="--color:${tipo.color}"
                aria-pressed="${estado.categoriaElegida === c.id}">
          <span aria-hidden="true">${c.emoji}</span> ${c.nombre}
        </button>`)
      .join('');
    return `<p class="grupo-titulo" style="color:${tipo.color}">${tipo.nombre}</p><div class="grupo">${botones}</div>`;
  }).join('');
}

// ---------- Lista del mes ----------
function renderLista() {
  const mes = fechaISO().slice(0, 7);
  const delMes = gastosDelMes(mes).sort((a, b) =>
    b.fecha.localeCompare(a.fecha) || b.creado - a.creado);

  if (delMes.length === 0) {
    el.lista.innerHTML = '<p class="vacio">Todavía no hay gastos este mes.</p>';
    return;
  }

  // Agrupamos por día
  const porDia = {};
  delMes.forEach((g) => { (porDia[g.fecha] ??= []).push(g); });

  el.lista.innerHTML = Object.entries(porDia).map(([dia, gastos]) => `
    <div class="dia">
      <div class="dia-titulo">
        <span>${nombreDelDia(dia)}</span>
        <span>${pesos(sumar(gastos))}</span>
      </div>
      <ul>
        ${gastos.map((g) => {
          const cat = buscarCategoria(g.categoria) ?? { nombre: g.categoria, emoji: '❓' };
          const color = TIPOS[tipoDe(g)].color;
          return `
            <li class="item" style="--color:${color}">
              <span class="item-emoji" aria-hidden="true">${cat.emoji}</span>
              <span class="item-texto">
                <strong>${cat.nombre}</strong>
                ${g.nota ? `<small>${escaparHTML(g.nota)}</small>` : ''}
              </span>
              <span class="item-monto">${pesos(g.monto)}</span>
              <button class="icono" data-accion="editar" data-id="${g.id}" aria-label="Editar">✏️</button>
              <button class="icono" data-accion="borrar" data-id="${g.id}" aria-label="Borrar">🗑️</button>
            </li>`;
        }).join('')}
      </ul>
    </div>`).join('');
}

// ---------- Backup ----------
function renderBackup() {
  const dias = diasDesdeUltimoBackup();
  el.estadoBackup.textContent =
    dias === null ? 'Todavía no hiciste ningún backup.'
    : dias === 0 ? 'Último backup: hoy ✅'
    : `Último backup: hace ${dias} ${dias === 1 ? 'día' : 'días'}${dias >= 7 ? ' — ¡hacé uno nuevo! 🐾' : ''}`;
}

el.descargarBackup.addEventListener('click', () => {
  descargarRespaldo();
  renderBackup();
});

el.restaurarBackup.addEventListener('click', () => el.archivoBackup.click());

el.archivoBackup.addEventListener('change', async () => {
  const archivo = el.archivoBackup.files[0];
  el.archivoBackup.value = ''; // permite elegir el mismo archivo otra vez
  if (!archivo) return;
  if (!confirm('Esto reemplaza todos los datos actuales por los del backup. ¿Seguimos?')) return;
  try {
    await restaurarRespaldo(archivo);
    estado.gastos = leerGastos();
    estado.ingresos = leerIngresos();
    el.errorBackup.textContent = '';
    limpiarFormulario();
    renderTodo();
  } catch (error) {
    el.errorBackup.textContent = error.message;
  }
});

function renderTodo() {
  renderBackup();
  renderMomo();
  renderIngreso();
  renderResumen();
  renderCategorias();
  renderLista();
}

// ---------- Formulario ----------
function limpiarFormulario() {
  estado.categoriaElegida = null;
  estado.editandoId = null;
  el.form.reset();
  el.fecha.value = fechaISO();
  el.error.textContent = '';
  el.formTitulo.textContent = 'Nuevo gasto';
  el.guardar.textContent = 'Anotar';
  el.cancelar.hidden = true;
}

function mostrarError(mensaje) {
  el.error.textContent = mensaje;
}

el.form.addEventListener('submit', (evento) => {
  evento.preventDefault(); // que no recargue la página

  const monto = parsearMonto(el.monto.value);
  if (monto === null) return mostrarError('Poné un monto válido, por ejemplo 1500 o 1.500,50');
  if (!estado.categoriaElegida) return mostrarError('Elegí una categoría 🐶');

  const datos = {
    monto,
    categoria: estado.categoriaElegida,
    nota: el.nota.value.trim(),
    fecha: el.fecha.value || fechaISO(),
  };

  if (estado.editandoId) {
    estado.gastos = estado.gastos.map((g) =>
      g.id === estado.editandoId ? { ...g, ...datos } : g);
  } else {
    estado.gastos.push({ id: crypto.randomUUID(), creado: Date.now(), ...datos });
  }

  if (!guardarGastos(estado.gastos)) {
    return mostrarError('No pude guardar el gasto. ¿El navegador está en modo privado?');
  }

  limpiarFormulario();
  renderTodo();
});

el.cancelar.addEventListener('click', () => {
  limpiarFormulario();
  renderCategorias();
});

// Un solo "escuchador" para todos los botones de categoría (delegación de eventos)
el.categorias.addEventListener('click', (evento) => {
  const boton = evento.target.closest('[data-categoria]');
  if (!boton) return;
  estado.categoriaElegida = boton.dataset.categoria;
  el.error.textContent = '';
  renderCategorias();
});

// Lo mismo para los botones de editar y borrar de la lista
el.lista.addEventListener('click', (evento) => {
  const boton = evento.target.closest('[data-accion]');
  if (!boton) return;
  const gasto = estado.gastos.find((g) => g.id === boton.dataset.id);
  if (!gasto) return;

  if (boton.dataset.accion === 'borrar') {
    const cat = buscarCategoria(gasto.categoria)?.nombre ?? '';
    if (!confirm(`¿Borrar ${cat} de ${pesos(gasto.monto)}?`)) return;
    estado.gastos = estado.gastos.filter((g) => g.id !== gasto.id);
    guardarGastos(estado.gastos);
    if (estado.editandoId === gasto.id) limpiarFormulario();
    renderTodo();
  }

  if (boton.dataset.accion === 'editar') {
    estado.editandoId = gasto.id;
    estado.categoriaElegida = gasto.categoria;
    el.monto.value = String(gasto.monto).replace('.', ',');
    el.nota.value = gasto.nota ?? '';
    el.fecha.value = gasto.fecha;
    el.formTitulo.textContent = 'Editar gasto';
    el.guardar.textContent = 'Guardar cambios';
    el.cancelar.hidden = false;
    renderCategorias();
    el.form.scrollIntoView({ behavior: 'smooth' });
  }
});

// ---------- Arranque ----------
// La app se dibuja recién cuando se desbloquea con el PIN
const { bloquear } = iniciarBloqueo(() => {
  pedirAlmacenamientoPersistente();
  limpiarFormulario();
  renderTodo();
});

el.bloquear.addEventListener('click', bloquear);
