import { M } from './medidas.js';

// Conversación con quien atiende: el panel, el botón para hablar, y sentarse y levantarse de la silla.
// Cada escritorio se suma con `sumar({ persona, silla, sentado, empezar, alIrse, cuadro })`.
export const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const mezclar = (a, b, k) => a + (b - a) * k;
const cerrado = (a) => Math.atan2(Math.sin(a), Math.cos(a)); // por el lado más corto

export const crear = (tipo, props = {}, ...hijos) => { const e = Object.assign(document.createElement(tipo), props); e.append(...hijos); return e; };
export const boton = (texto, accion, clase = '') => crear('button', { type: 'button', textContent: texto, className: clase, onclick: accion });
export const fila = (...hijos) => crear('div', { className: 'fila' }, ...hijos);
export const imagen = (lienzo, texto, clase) => { lienzo.className = clase; lienzo.setAttribute('role', 'img'); lienzo.setAttribute('aria-label', texto); return lienzo; };

export function crearCharla({ j, alEmpezar, alTerminar }) {
  const $ = (id) => document.getElementById(id);
  const hablar = $('hablar'), panel = $('tramite'), dice = $('dice'), cuerpo = $('cuerpo'), quien = $('quien');
  const puestos = [], vista = { baja: 0, avance: 1, alto: null, guia: null }; // `guia` toma el control de la vista en cada cuadro
  let actual = null, ofrecido = null, volviendo = false, desde = null, hacia = null, lugar = null, espera = 0;

  const decir = (nombre, texto, ...hijos) => {
    quien.textContent = nombre; dice.textContent = texto; cuerpo.replaceChildren(...hijos); panel.scrollTop = 0;
    const foco = cuerpo.querySelector('input') ?? cuerpo.querySelector('button');
    if (foco && !(foco.tagName === 'INPUT' && matchMedia('(pointer: coarse)').matches)) foco.focus({ preventScroll: true });
    else panel.focus({ preventScroll: true });
  };
  const luego = (ms, f) => { clearTimeout(espera); espera = setTimeout(f, ms); };

  const viajar = (meta) => {
    desde = { x: j.x, z: j.z, giro: j.giro, inclinacion: j.inclinacion, baja: vista.baja };
    hacia = { ...meta, giro: j.giro + cerrado(meta.giro - j.giro) }; vista.guia = null; vista.avance = calmo ? 1 : 0;
    if (calmo) ponerse(hacia);
  };
  const ponerse = ({ x, z, giro, inclinacion, baja }) => { Object.assign(j, { x, z, giro, inclinacion }); vista.baja = baja; vista.avance = 1; };
  // Se levanta, camina por los puntos dados y se acomoda en `meta`.
  const caminar = (puntos, meta, alLlegar, mira) => { // `mira`: hacia quién va mirando
    if (calmo) { ponerse(meta); return luego(300, alLlegar); }
    const quedan = [...puntos]; vista.avance = 1;
    vista.guia = (dt) => {
      const [x, z] = quedan[0], dx = x - j.x, dz = z - j.z, d = Math.hypot(dx, dz), n = 2.1 * dt, k = 1 - Math.exp(-5 * dt);
      vista.baja = mezclar(vista.baja, 0, k); j.inclinacion = mezclar(j.inclinacion, -0.16, k);
      const [mx, mz] = mira ? [mira.x - j.x, mira.z - j.z] : [dx, dz];
      if (mira || d > 0.05) j.giro += cerrado(Math.atan2(-mx, -mz) - j.giro) * k;
      if (d > n) { j.x += dx / d * n; j.z += dz / d * n; return; }
      j.x = x; j.z = z; quedan.shift();
      if (!quedan.length) { viajar(meta); luego(1000, alLlegar); }
    };
  };

  function empezar() {
    if (actual || volviendo || !ofrecido || hablar.hidden) return;
    actual = ofrecido; hablar.hidden = true; lugar = { x: j.x, z: j.z, giro: j.giro, inclinacion: j.inclinacion, baja: 0 };
    alEmpezar(); viajar(actual.sentado); panel.hidden = false; actual.empezar();
  }
  function terminar() {
    if (!actual) return;
    clearTimeout(espera); vista.guia = null;
    if (vista.alto !== null) ponerse(actual.sentado); // estaba mirando la calle
    vista.alto = null; const p = actual; actual = null; volviendo = true;
    panel.hidden = true; cuerpo.replaceChildren(); p.alIrse(); viajar(lugar); alTerminar();
  }
  hablar.addEventListener('click', empezar);
  addEventListener('keydown', (e) => {
    if (e.code === 'Escape' && actual) { e.preventDefault(); terminar(); }
    if (e.code === 'KeyE' && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey && !hablar.hidden) { e.preventDefault(); empezar(); }
  });

  const mover = (dt, caminando) => {
    vista.guia?.(dt);
    if (vista.avance < 1) {
      vista.avance = Math.min(1, vista.avance + dt / 0.9); const k = vista.avance ** 2 * (3 - 2 * vista.avance);
      for (const e of ['x', 'z', 'giro', 'inclinacion']) j[e] = mezclar(desde[e], hacia[e], k);
      vista.baja = mezclar(desde.baja, hacia.baja, k);
    }
    if (volviendo && vista.avance >= 1) volviendo = false;
    let mejor = 0.5; ofrecido = null;
    if (caminando && !actual && !volviendo) for (const p of puestos) {
      const dx = p.persona.x - j.x, dz = p.persona.z - j.z;
      if (Math.hypot(j.x - p.silla.x, j.z - p.silla.z) > 1.15 || j.z < M.escritorioDer.z) continue;
      const mira = (-Math.sin(j.giro) * dx - Math.cos(j.giro) * dz) / Math.hypot(dx, dz);
      if (mira > mejor) { mejor = mira; ofrecido = p; }
    }
    if (ofrecido) { const t = `Hablar con ${ofrecido.persona.nombre}`; if (hablar.textContent !== t) hablar.textContent = t; }
    if (hablar.hidden === !!ofrecido) hablar.hidden = !ofrecido;
    for (const p of puestos) p.cuadro?.(dt);
  };
  return { sumar: (p) => puestos.push(p), decir, luego, viajar, ponerse, caminar, terminar, mover, vista, dice, cuerpo, ocupado: () => !!actual || volviendo };
}
