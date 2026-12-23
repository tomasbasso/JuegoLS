import * as THREE from 'three';
import { M } from './medidas.js';
import { dibujarSobre } from './papeles.js';

// Mario ordena pólizas en el mostrador: saca de a una de la pila revuelta, la mira y la acomoda en la otra pila.
// Al terminar empareja la pila, la guarda abajo del mostrador y sube otra para ordenar. Todo sale del reloj, sin estado.
// Coordenadas de Mario: x+ es su izquierda, z+ hacia el cliente.
const PI = Math.PI, v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const CUANTAS = 6, ANCHO = 0.22, FONDO = 0.152, GRUESO = 0.007, MESA = M.mostrador.alto + 0.001;
const CADA = 3.5, FINAL = CADA * CUANTAS, VUELTA = FINAL + 7.2;
const REVUELTA = { x: 0.24, z: 0.5 }, ORDENADA = { x: -0.24, z: 0.5 };
const TORCIDAS = [[0.012, 0.01, 0.22], [-0.014, -0.006, -0.3], [0.006, 0.012, 0.1], [0.016, -0.01, -0.16], [-0.012, 0.006, 0.32], [0.004, -0.004, -0.08]]; // x, z, giro
const suave = (k) => { k = THREE.MathUtils.clamp(k, 0, 1); return k * k * (3 - 2 * k); };

const pose = (x, y, z, giro = 0, vuelco = 0) => ({ p: v3(x, y, z), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(vuelco, giro, 0, 'YXZ')) });
const entre = (a, b, k, arco = 0) => { const s = suave(k), p = a.p.clone().lerp(b.p, s); p.y += arco * Math.sin(PI * s); return { p, q: a.q.clone().slerp(b.q, s) }; };

// Cómo agarra cada mano: muñeca, hacia dónde apuntan los dedos y hacia dónde mira el dorso. `s`: 1 izquierda, -1 derecha.
const mezclarMano = (a, b, k, arco = 0) => { const s = suave(k), m = a.muneca.clone().lerp(b.muneca, s); m.y += arco * Math.sin(PI * s); return { muneca: m, dedos: a.dedos.clone().lerp(b.dedos, s).normalize(), dorso: a.dorso.clone().lerp(b.dorso, s).normalize() }; };
const deArriba = (o, s) => ({ muneca: v3(s * 0.05, 0.056, -0.165).applyQuaternion(o.q).add(o.p), dedos: v3(s * -0.12, -0.08, 1).applyQuaternion(o.q).normalize(), dorso: v3(0, 1, 0).applyQuaternion(o.q) });
const deCostado = (o, s) => ({ muneca: o.p.clone().add(v3(s * 0.145, 0.035, -0.09)), dedos: v3(s * -0.25, -0.05, 1).normalize(), dorso: v3(s, 0.55, 0).normalize() });
const porAbajo = (o, s) => ({ muneca: o.p.clone().add(v3(s * 0.145, 0.06, -0.03)), dedos: v3(s * -0.15, -0.75, 0.6).normalize(), dorso: v3(s, 0.3, 0.3).normalize() });
const quieta = (s) => ({ muneca: v3(s * 0.2, MESA + 0.042, 0.33), dedos: v3(s * -0.25, -0.06, 1).normalize(), dorso: v3(0, 1, 0) });

const enRevuelta = (i) => { const [x, z, g] = TORCIDAS[i]; return pose(REVUELTA.x + x, MESA + GRUESO * (CUANTAS - 1 - i + 0.5), REVUELTA.z + z, g); }; // la 0 es la de arriba
const enOrdenada = (i) => pose(ORDENADA.x, MESA + GRUESO * (i + 0.5), ORDENADA.z);
const LEYENDO = pose(0, MESA + 0.13, 0.42, 0, -0.65);

// La pila entera, al final: se levanta parada, dos golpecitos para emparejar, va abajo y vuelve otra.
const ALTO_PILA = GRUESO * CUANTAS, PARADA = -1.45, APOYADA = MESA + FONDO / 2 + 0.004;
const PILA = [ // segundo, dónde está
  [0.9, pose(ORDENADA.x, MESA + ALTO_PILA / 2, ORDENADA.z)], [1.7, pose(0, APOYADA + 0.05, 0.42, 0, PARADA)],
  [1.95, pose(0, APOYADA, 0.42, 0, PARADA)], [2.2, pose(0, APOYADA + 0.045, 0.42, 0, PARADA)], [2.45, pose(0, APOYADA, 0.42, 0, PARADA)], [2.7, pose(0, APOYADA, 0.42, 0, PARADA)],
  [3.3, pose(0, APOYADA + 0.07, 0.235, 0, PARADA)], [3.9, pose(0, 0.93, 0.235, 0, PARADA)], [4.5, pose(0, 0.93, 0.235, 0, PARADA)],
  [5.1, pose(0, APOYADA + 0.07, 0.235, 0, PARADA)], [6.1, pose(REVUELTA.x, MESA + ALTO_PILA / 2, REVUELTA.z)],
];
const CAMBIO = 4.2; // abajo del mostrador, donde no se ve: la ordenada pasa a ser la revuelta
const pilaEn = (f) => { const n = PILA.findIndex(([t]) => t > f); return n < 0 ? PILA.at(-1)[1] : n === 0 ? PILA[0][1] : entre(PILA[n - 1][1], PILA[n][1], (f - PILA[n - 1][0]) / (PILA[n][0] - PILA[n - 1][0])); };

// Todo lo que pasa en el segundo `t`: pose de cada póliza, de cada mano y qué está mirando.
export function ordenEn(t) {
  t = ((t % VUELTA) + VUELTA) % VUELTA;
  if (t < FINAL) {
    const n = Math.floor(t / CADA), u = t - n * CADA, origen = enRevuelta(n), destino = enOrdenada(n);
    const actual = u < 0.7 ? origen : u < 1.5 ? entre(origen, LEYENDO, (u - 0.7) / 0.8, 0.03) : u < 2.35 ? LEYENDO : entre(LEYENDO, destino, (u - 2.35) / 0.75, 0.03);
    const polizas = Array.from({ length: CUANTAS }, (_, i) => (i < n ? enOrdenada(i) : i > n ? enRevuelta(i) : actual));
    const izquierda = u < 0.7 ? mezclarMano(quieta(1), deArriba(origen, 1), u / 0.7, 0.05) : u < 2.2 ? deArriba(actual, 1) : mezclarMano(deArriba(LEYENDO, 1), quieta(1), (u - 2.2) / 0.8, 0.03);
    const derecha = u < 1.1 ? quieta(-1) : u < 1.8 ? mezclarMano(quieta(-1), deArriba(LEYENDO, -1), (u - 1.1) / 0.7, 0.03) : u < 3.1 ? deArriba(actual, -1) : mezclarMano(deArriba(destino, -1), quieta(-1), (u - 3.1) / 0.4, 0.03);
    return { polizas, izquierda, derecha, mira: actual.p };
  }
  const f = t - FINAL, pila = pilaEn(f), revuelta = f > CAMBIO, base = revuelta ? REVUELTA : ORDENADA;
  const polizas = Array.from({ length: CUANTAS }, (_, i) => {
    const o = revuelta ? enRevuelta(i) : enOrdenada(i);
    return { p: o.p.sub(v3(base.x, MESA + ALTO_PILA / 2, base.z)).applyQuaternion(pila.q).add(pila.p), q: pila.q.clone().multiply(o.q) };
  });
  const abajo = suave((f - 2.7) / 0.6) * (1 - suave((f - 5.1) / 0.7));
  const mano = (s) => {
    const m = mezclarMano(deCostado(pila, s), porAbajo(pila, s), abajo);
    return f < 0.9 ? mezclarMano(quieta(s), m, f / 0.9, 0.05) : f > 6.2 ? mezclarMano(m, quieta(s), f - 6.2, 0.04) : m;
  };
  return { polizas, izquierda: mano(1), derecha: mano(-1), mira: pila.p };
}

export function crearOrden({ persona, gesto, brazos, logo }) {
  // Una sola caja con el sobre dibujado arriba; los demás lados toman el rojo de una esquina.
  const g = new THREE.BoxGeometry(ANCHO, GRUESO - 0.001, FONDO), uv = g.attributes.uv, n = g.attributes.normal;
  for (let i = 0; i < uv.count; i++) if (n.getY(i) < 0.5) uv.setXY(i, 0.01, 0.985);
  g.rotateY(PI); // derecho para él
  const mapa = new THREE.CanvasTexture(dibujarSobre(logo, true)); mapa.colorSpace = THREE.SRGBColorSpace; mapa.anisotropy = 8;
  const material = new THREE.MeshStandardMaterial({ map: mapa, roughness: 0.6 });
  const sobres = Array.from({ length: CUANTAS }, () => { const o = new THREE.Mesh(g, material); o.receiveShadow = true; persona.add(o); return o; });

  let cerca = false, saludo = 0, torsion = 0;
  const mirada = v3(0, 0, 0);
  const mover = (t, dt, camara) => {
    const e = ordenEn(t);
    sobres.forEach((o, i) => { o.position.copy(e.polizas[i].p); o.quaternion.copy(e.polizas[i].q); });
    torsion += (Math.atan2(e.mira.x, e.mira.z) * 0.8 - torsion) * (1 - Math.exp(-5 * dt)); // el torso acompaña
    brazos(e.izquierda, e.derecha, torsion);
    // Mira lo que hace; cuando llega alguien levanta la vista, y después cada tanto. Las manos no paran.
    const d = Math.hypot(camara.x - M.senor.x, camara.z - M.senor.z), llega = d < (cerca ? 3.4 : 3);
    saludo = llega && !cerca ? 0 : saludo + dt; cerca = llega;
    gesto.mirada = cerca && saludo % 9 < 2.4 ? null : persona.localToWorld(mirada.copy(e.mira));
  };
  return { mover };
}
