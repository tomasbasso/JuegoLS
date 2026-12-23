import * as THREE from 'three';
import { M, alturaPiso } from './medidas.js';

// El joven se levanta, sale a la vereda, le saca fotos al auto a asegurar y vuelve a su puesto.
const SALIDA = [[-4.24, -2.5], [-2.6, -2.45], [-1.4, -1.9], [0.0, -0.5], [0.0, 1.5], [-0.2, 2.45]];
const TOMAS = [ // los cuatro lados: dónde se para, y desde ahí le apunta al auto. El frente mira hacia x-.
  { nombre: 'Lado derecho', ir: [[M.auto.x, 2.6]] },
  { nombre: 'Frente', ir: [[-2.1, 4.75], [-3.7, 4.95], [-5.2, M.auto.z]] },
  { nombre: 'Lado izquierdo', ir: [[-3.6, 8.7], [M.auto.x, 10.5]] },
  { nombre: 'Atrás', ir: [[3.0, 8.7], [4.6, M.auto.z]] },
];
const REGRESO = [[3.1, 4.8], [1.4, 4.6], [-0.1, 2.75], [0.0, 1.5], [0.0, -0.5], [-1.4, -1.9], [-2.6, -2.45], [-4.24, -2.5], [M.joven.x, M.joven.z]];
const PASO = 1.9;

// Sirve para cualquiera que se levante de su silla: `casa` es su lugar, `corre` hacia dónde corre la silla y `regreso` el camino de vuelta desde la sala.
export function crearEncargo({ persona, cuerpo, silla, sacarFoto, casa = M.joven, corre = [-0.42, 0], regreso = REGRESO.slice(-3) }) {
  let pasos = [], alFoto = null, alVolver = null, apuro = 1, pie = 0, marcha = 0, apunta = 0, tiende = 0, fase = 0, reloj = 0, piso = 0, entro = true, carga = 0; // `carga`: lleva algo en la mano
  const lente = new THREE.Vector3(), auto = new THREE.Vector3(M.auto.x, 0.18, M.auto.z), sillaEn = silla?.position.clone();
  const correr = (k) => silla?.position.set(sillaEn.x + corre[0] * k, sillaEn.y, sillaEn.z + corre[1] * k); // hace lugar para pararse
  const girar = (hacia, dt, k = 7) => { const d = hacia - persona.rotation.y; persona.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-k * dt)); };
  const sentar = () => {
    pasos = []; alFoto = alVolver = null; pie = marcha = apunta = tiende = piso = carga = 0; entro = true;
    persona.position.set(casa.x, 0, casa.z); persona.rotation.y = casa.giro;
    correr(0);
    cuerpo.postura(0, 0, 0, 0);
  };
  const pedir = ({ foto, vuelve }) => {
    if (pasos.length) sentar();
    alFoto = foto; alVolver = vuelve; apuro = 1; entro = false; reloj = 0;
    pasos = [{ parar: 1 }, ...SALIDA.map((ir) => ({ ir })), ...TOMAS.flatMap((t) => [...t.ir.map((ir) => ({ ir })), { toma: t.nombre }]), ...REGRESO.map((ir) => ({ ir })), { parar: 0 }];
  };
  // Lleva algo en la mano hasta un lugar, lo entrega y vuelve a sentarse.
  const llevar = ({ espera, hasta, mira, sale, entrega }) => {
    if (pasos.length) sentar();
    alFoto = alVolver = null; entro = true; apuro = 1; reloj = 0;
    const camino = [[-4.24, -2.5], [-3.0, -2.75], [-2.62, -3.9]];
    pasos = [{ espera, al: () => { carga = 0.8; sale?.(); } }, { parar: 1 }, ...camino.map((ir) => ({ ir })), { ir: hasta }, { dar: mira, al: () => { carga = 0; entrega?.(); } }, ...camino.slice().reverse().map((ir) => ({ ir })), { ir: [M.joven.x, M.joven.z] }, { parar: 0 }];
  };
  // Una caminata cualquiera, paso por paso, y a sentarse de nuevo.
  const hacer = (lista, alSentarse) => { if (pasos.length) sentar(); alFoto = alVolver = null; entro = true; apuro = 1; reloj = 0; pasos = [{ parar: 1 }, ...lista, { ir: [casa.x, casa.z] }, { parar: 0, al: alSentarse }]; };
  const mover = (real) => {
    if (!pasos.length) return;
    const dt = real * apuro, p = persona.position, a = pasos[0];
    let camina = 0, levanta = 0, da = a.parar === undefined ? carga : 0;
    if (a.parar !== undefined) {
      if (!a.parar) girar(casa.giro, dt);
      const listo = a.parar || Math.abs(Math.sin((persona.rotation.y - casa.giro) / 2)) < 0.06;
      if (listo) pie = THREE.MathUtils.clamp(pie + (a.parar ? dt : -dt) / 0.9, 0, 1);
      if (listo && pie === a.parar) { pasos.shift(); if (!a.parar) { const listo = a.al; sentar(); listo?.(); return; } }
    } else if (a.espera) {
      reloj += dt; if (reloj > a.espera) { reloj = 0; a.al?.(); pasos.shift(); }
    } else if (a.dar) {
      girar(Math.atan2(a.dar[0] - p.x, a.dar[1] - p.z), dt, 9); reloj += dt; da = reloj < 1.1 ? 1 : carga;
      if (reloj > 1 && !a.lista) { a.lista = true; if (a.agarra) carga = 0.8; a.al?.(); }
      if (reloj > 1.6) { reloj = 0; pasos.shift(); }
    } else if (a.ir) {
      const dx = a.ir[0] - p.x, dz = a.ir[1] - p.z, d = Math.hypot(dx, dz), n = PASO * dt;
      camina = 1; girar(Math.atan2(dx, dz), dt);
      if (d <= n) { p.x = a.ir[0]; p.z = a.ir[1]; pasos.shift(); a.al?.(); } else { p.x += dx / d * n; p.z += dz / d * n; }
      fase += dt * PASO * 4.6;
      if (!entro && !pasos.some((q) => q.toma) && p.z < 2.2) { entro = true; alVolver?.(); }
    } else {
      levanta = 1; girar(Math.atan2(auto.x - p.x, auto.z - p.z), dt, 9); reloj += dt;
      if (reloj > 0.9 && !a.lista) {
        a.lista = true; lente.set(p.x, p.y + 1.5, p.z); persona.visible = false;
        try { alFoto?.(a.toma, sacarFoto(lente, auto)); } finally { persona.visible = true; }
      }
      if (reloj > 1.5) { reloj = 0; pasos.shift(); }
    }
    marcha += (camina - marcha) * (1 - Math.exp(-9 * dt)); apunta += (levanta - apunta) * (1 - Math.exp(-7 * dt)); tiende += (da - tiende) * (1 - Math.exp(-6 * dt));
    piso += (alturaPiso(p.x, p.z) - piso) * (1 - Math.exp(-11 * dt)); p.y = piso;
    const k = pie * pie * (3 - 2 * pie); correr(k);
    cuerpo.postura(k, marcha, fase, apunta, tiende);
  };
  const irse = () => { // corta lo que estaba haciendo y vuelve a su silla
    if (!pasos.length) return;
    if (persona.position.z > 0.6 || (pie === 0 && !pasos[0].parar)) return sentar();
    const enCasa = Math.hypot(persona.position.x - casa.x, persona.position.z - casa.z) < 0.6;
    pasos = [...(enCasa ? [] : [{ parar: 1 }, ...regreso.map((ir) => ({ ir }))]), { parar: 0 }]; alFoto = alVolver = null; reloj = carga = 0; entro = true;
  };
  return { pedir, llevar, hacer, dejarDeLlevar: irse, listo: () => { if (pasos.length) sentar(); }, mover, apurar: () => { apuro = 3.5; }, cancelar: irse, donde: persona.position, parado: () => pie, afuera: () => pasos.length > 0 && persona.position.z > 1.3 };
}
