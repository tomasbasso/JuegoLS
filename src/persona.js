import * as THREE from 'three';
import { unirMallas } from './unir.js';

// Personas de la oficina, modeladas en el estilo simple del resto (no se usa ninguna foto).
// Todas miran a +z.
const PI = Math.PI;
const V = (a) => new THREE.Vector3(...a);
const mat = (color, roughness = 0.8, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
const suave = THREE.MathUtils.smoothstep;

// ---------- Piezas ----------
const pon = (g, geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
const bola = (g, m, x, y, z, r, sx = 1, sy = 1, sz = 1) => { const o = pon(g, new THREE.SphereGeometry(r, r < 0.012 ? 10 : 24, r < 0.012 ? 8 : 18), m, x, y, z); o.scale.set(sx, sy, sz); return o; };
const entre = (o, a, b) => { // orienta una pieza hecha sobre +y para que vaya de a hasta b
  const A = V(a), B = V(b);
  o.position.copy(A); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); return o;
};
const largo = (a, b) => V(a).distanceTo(V(b));
const tubo = (g, m, a, b, r1, r2) => { const l = largo(a, b), geo = new THREE.CylinderGeometry(r2, r1, l, r1 < 0.015 ? 8 : 20); geo.translate(0, l / 2, 0); return entre(pon(g, geo, m), a, b); };
const linea = (g, m, pts, r) => pon(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(V)), 16, r, 6), m);
// La veta de la textura de pelo va en vertical: se gira para que siga el largo del mechón.
let mechones = 0;
const veta = (geo) => { const uv = geo.attributes.uv, d = (mechones++ * 0.37) % 1; for (let i = 0; i < uv.count; i++) { const l = uv.getX(i), a = uv.getY(i); uv.setXY(i, d + a * 0.09, d * 3 + l * 0.45); } return geo; };
const mechon = (g, m, pts, r, n = 14, k = 6) => { // tubo que se afina en la punta
  const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(V)), n, 1, k), q = geo.attributes.position, c = new THREE.CatmullRomCurve3(pts.map(V));
  for (let i = 0; i <= n; i++) { const e = c.getPointAt(i / n), f = r * Math.min(1, 0.45 + i / 5) * (1 - 0.88 * (i / n) ** 2); for (let j = 0; j <= k; j++) { const h = i * (k + 1) + j; q.setXYZ(h, e.x + (q.getX(h) - e.x) * f, e.y + (q.getY(h) - e.y) * f, e.z + (q.getZ(h) - e.z) * f); } }
  return pon(g, veta(geo), m);
};
const mechonDoble = (g, m, pts, r) => { // tubo que se afina en las dos puntas
  const n = 28, k = 8, c = new THREE.CatmullRomCurve3(pts.map(V)), geo = new THREE.TubeGeometry(c, n, 1, k), q = geo.attributes.position;
  for (let i = 0; i <= n; i++) { const e = c.getPointAt(i / n), f = r * (0.25 + 0.75 * Math.sin((i / n) * PI) ** 0.7); for (let j = 0; j <= k; j++) { const h = i * (k + 1) + j; q.setXYZ(h, e.x + (q.getX(h) - e.x) * f, e.y + (q.getY(h) - e.y) * f, e.z + (q.getZ(h) - e.z) * f); } }
  return pon(g, veta(geo), m);
};
const mano = (g, piel, a, b, dedos) => {
  tubo(g, piel, a, b, 0.024, 0.032).scale.z = 0.72; bola(g, piel, ...a, 0.0245); bola(g, piel, ...b, 0.0275, 1, 0.9, 1);
  for (const [p, q] of dedos) { tubo(g, piel, p, q, 0.0102, 0.0086); bola(g, piel, ...q, 0.0088); bola(g, piel, ...p, 0.0112); }
};
// Superficie armada con una función (u, v) -> punto.
const superficie = (g, m, f, nu, nv) => {
  const p = [], uv = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { p.push(...f(i / nu, j / nv)); uv.push(i / nu, j / nv); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  return pon(g, geo, m);
};

// ---------- Cabeza ----------
// Se arma con un perfil por alturas (ancho, frente y nuca) más relieves de la cara. Unidades en metros,
// con el origen de la cara entre los ojos y la nariz. La piel se pinta en un lienzo con las mismas coordenadas.
let semilla = 7;
const azar = () => { semilla = (semilla * 16807) % 2147483647; return semilla / 2147483647; };
const T = 1024, PX = (x) => (x / 0.22 + 0.5) * T, PY = (y) => (0.5 - y / 0.28) * T, ESC = T / 0.25;
const lienzo = (pintar, color = true) => {
  const c = document.createElement('canvas'); c.width = c.height = T;
  pintar(c.getContext('2d', { willReadFrequently: true }));
  const t = new THREE.CanvasTexture(c); if (color) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
};
const mancha = (g, x, y, rx, ry, color, a) => {
  g.save(); g.translate(PX(x), PY(y)); g.scale(rx * ESC, ry * ESC);
  const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, `rgba(${color},${a})`); q.addColorStop(0.5, `rgba(${color},${a * 0.55})`); q.addColorStop(1, `rgba(${color},0)`);
  g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore();
};
const curva = (g, pts, ancho, estilo) => { // trazo suave, más fino en las puntas
  const c = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0))), n = 40;
  g.strokeStyle = estilo; g.lineCap = 'round';
  for (let i = 0; i < n; i++) { const a = c.getPoint(i / n), b = c.getPoint((i + 1) / n); g.lineWidth = Math.max(0.6, ancho * ESC * Math.sin(((i + 0.5) / n) * PI) ** 0.6); g.beginPath(); g.moveTo(PX(a.x), PY(a.y)); g.lineTo(PX(b.x), PY(b.y)); g.stroke(); }
};
const pelito = (g, x, y, ang, l, w, estilo) => { g.strokeStyle = estilo; g.lineWidth = w; g.beginPath(); g.moveTo(PX(x), PY(y)); g.quadraticCurveTo(PX(x + Math.cos(ang) * l * 0.6), PY(y + Math.sin(ang) * l * 0.6 + l * 0.12), PX(x + Math.cos(ang) * l), PY(y + Math.sin(ang) * l)); g.stroke(); };

function crearCabeza({ perfil, relieve, pintarPiel, pintarBulto, tonoPiel, iris, ojo, oreja, cejas, pelo, hayPelo, volumen, extra, escala = 1 }) {
  const g = new THREE.Group(), CY = 0.108, YT = 0.125, YB = -0.124, YM = (YT + YB) / 2, YH = (YT - YB) / 2;
  // perfil: filas [alto, medio ancho, z del frente, z de la nuca], de arriba hacia abajo.
  const filas = perfil.map(([y, ...r]) => [Math.acos(THREE.MathUtils.clamp((y - YM) / YH, -1, 1)), ...r]);
  const corte = (phi) => {
    let i = 1; while (i < filas.length - 1 && filas[i][0] < phi) i++;
    const a = filas[i - 1], b = filas[i], z = filas[Math.max(0, i - 2)], c = filas[Math.min(filas.length - 1, i + 1)], h = b[0] - a[0], t = THREE.MathUtils.clamp((phi - a[0]) / h, 0, 1), t2 = t * t, t3 = t2 * t;
    return [1, 2, 3].map((k) => { const m0 = ((b[k] - z[k]) / (b[0] - z[0] || 1)) * h, m1 = ((c[k] - a[k]) / (c[0] - a[0] || 1)) * h; return (2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * b[k] + (t3 - t2) * m1; });
  };
  const E = 0.9, pot = (v) => Math.sign(v) * Math.abs(v) ** E;
  const punto = (th, phi, afuera = 0) => {
    const [w, zf, zb] = corte(phi), c = (zf + zb) / 2, y = YM + YH * Math.cos(phi), sx = pot(Math.sin(th)), sz = pot(Math.cos(th));
    const x = Math.max(0, w) * sx, frente = suave(sz, 0, 0.45);
    let z = c + ((zf - zb) / 2) * sz;
    if (frente) z += relieve(x, y, Math.abs(x)) * frente;
    const nx = sx * Math.sin(phi), ny = Math.cos(phi), nz = sz * Math.sin(phi), n = Math.hypot(nx, ny, nz) || 1;
    return [x + (nx / n) * afuera, y + (ny / n) * afuera + CY, z + (nz / n) * afuera];
  };
  const cara = (x, y, afuera = 0) => { const phi = Math.acos(THREE.MathUtils.clamp((y - YM) / YH, -1, 1)), w = corte(phi)[0]; return punto(Math.asin(THREE.MathUtils.clamp(Math.abs(x) / w, 0, 1) ** (1 / E)) * Math.sign(x), phi, afuera); };

  // Piel
  const bulto = lienzo((q) => { q.fillStyle = '#808080'; q.fillRect(0, 0, T, T); for (let i = 0; i < 9000; i++) { q.fillStyle = azar() > 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.06)'; q.fillRect(azar() * T, azar() * T, 2 + azar() * 2, 2 + azar() * 2); } pintarBulto?.(q); }, false);
  const piel = new THREE.MeshStandardMaterial({ map: lienzo((q) => { q.fillStyle = tonoPiel; q.fillRect(0, 0, T, T); pintarPiel(q); }), bumpMap: bulto, bumpScale: 0.0022, roughness: 0.6 });
  const liso = mat(tonoPiel, 0.6);
  const cabeza = superficie(g, piel, (u, v) => { const w = u * 2 - 1; return punto(PI * (0.42 * w + 0.58 * w ** 3), PI * (1 - v)); }, 100, 116);
  { const p = cabeza.geometry.attributes.position, uv = cabeza.geometry.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 0.22 + 0.5, (p.getY(i) - CY) / 0.28 + 0.5); }

  // Ojos: globo hundido en la cuenca y dos párpados que lo cubren.
  const blanco = mat('#ddd3ca', 0.3), negro = mat('#141114', 0.25), brillo = new THREE.MeshBasicMaterial({ color: '#ffffff' }), parpado = mat(ojo.parpado, 0.65);
  for (const s of [-1, 1]) {
    const [ex, ey, ez] = cara(s * 0.0315, ojo.y), o = new THREE.Group(); o.position.set(ex, ey, ez - 0.0076); o.scale.set(1.36, 1, 1); o.rotation.set(0, s * 0.3, -s * ojo.caida); g.add(o);
    const R = 0.0125;
    bola(o, blanco, 0, 0, 0, R);
    const disco = (r, z, m) => { const d = pon(o, new THREE.SphereGeometry(R + z, 24, 8, 0, 2 * PI, 0, r / R), m); d.rotation.x = PI / 2; d.scale.set(1 / 1.36, 1, 1); };
    disco(0.0063, 0.0005, mat(iris[1], 0.25)); disco(0.0053, 0.0007, mat(iris[0], 0.25)); disco(0.0025, 0.0009, negro);
    bola(o, brillo, 0.0016, 0.0022, R + 0.0004, 0.0008);
    const tapa = (borde, m, r, a = 1.08) => { const c = pon(o, new THREE.SphereGeometry(r, 28, 14, 0, 2 * PI, 0, a), m); c.rotation.x = borde > 0 ? PI / 2 - borde - a : PI / 2 - borde + a; if (borde < 0) c.scale.y = 1; return c; };
    tapa(ojo.arriba, parpado, R + 0.0011); tapa(-ojo.abajo, parpado, R + 0.0008);
    if (ojo.pestanas) tapa(ojo.arriba - 0.07, negro, R + 0.0007);
    // Oreja
    const e = new THREE.Group(), w = corte(PI / 2)[0]; e.position.set(s * (w + 0.0035), CY + oreja.y, -0.006); e.rotation.set(-0.16, s * (PI / 2 - 0.42), 0); e.scale.setScalar(oreja.tam); g.add(e);
    bola(e, liso, 0, 0.002, -0.003, 0.021, 0.68, 1.25, 0.25); bola(e, liso, 0.0, -0.019, -0.001, 0.0125, 0.72, 1.1, 0.42);
    const aro = pon(e, new THREE.TorusGeometry(0.0165, 0.0032, 10, 32), liso, 0, 0.004, 0); aro.scale.set(0.78, 1.32, 1);
    bola(e, mat(ojo.sombra, 0.8), 0, 0.001, 0.0006, 0.0115, 0.62, 1.25, 0.24); bola(e, liso, -s * 0.0055, -0.004, 0.003, 0.0045, 0.7, 1.3, 0.7);
    // Cejas con pelitos
    for (let i = 0; i < cejas.n; i++) {
      const k = i / (cejas.n - 1), x = 0.012 + k * 0.042, y = cejas.y(k) + (azar() - 0.5) * cejas.alto, a = 0.75 - k * 1.05, l = cejas.largo * (0.75 + azar() * 0.5);
      mechon(g, cejas.m, [cara(s * x, y, 0.0002), cara(s * (x + Math.cos(a) * l * 0.5), y + Math.sin(a) * l * 0.5, cejas.vuelo), cara(s * (x + Math.cos(a) * l), y + Math.sin(a) * l, cejas.vuelo * 0.7)], cejas.r, 5, 4);
    }
  }

  // Pelo: la superficie corrida hacia afuera y recortada justo en la línea donde hayPelo vale 0.
  { const nu = 84, nv = 60, P = [], N = [], U = [], dato = (th, phi) => { const d = { x: Math.sin(th) * Math.sin(phi), y: Math.cos(phi), z: Math.cos(th) * Math.sin(phi) }; return { th, phi, b: hayPelo(d), d }; };
    const pos = (q) => punto(q.th, q.phi, 0.0002 + volumen(q.d) * suave(q.b, 0, 0.22));
    const vert = (q) => { q.v ??= calcular(q); const [a, n, u] = q.v; P.push(...a); N.push(n.x, n.y, n.z); U.push(...u); };
    const calcular = (q) => { const h = 0.004, a = pos(q), t1 = dato(q.th + h, q.phi), t2 = dato(q.th - h, q.phi), f1 = dato(q.th, Math.min(PI - 0.001, q.phi + h)), f2 = dato(q.th, Math.max(0.001, q.phi - h));
      const n = V(pos(f1)).sub(V(pos(f2))).cross(V(pos(t1)).sub(V(pos(t2)))).normalize(); return [a, n, [Math.atan2(q.d.x, q.d.y + 0.35) / (2 * PI) + 0.5, q.d.z * 0.5 + 0.5]]; };
    const medio = (a, b) => { const k = a.b / (a.b - b.b); return { ...dato(a.th + (b.th - a.th) * k, a.phi + (b.phi - a.phi) * k), b: 0 }; };
    const tri = (t) => { const p = []; for (let i = 0; i < 3; i++) { const a = t[i], b = t[(i + 1) % 3]; if (a.b > 0) p.push(a); if (a.b > 0 !== b.b > 0) p.push(medio(a, b)); } for (let i = 1; i + 1 < p.length; i++) { vert(p[0]); vert(p[i]); vert(p[i + 1]); } };
    const G = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) G.push(dato(-PI + (2 * PI * i) / nu, 0.001 + (PI - 0.002) * (j / nv)));
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = G[j * (nu + 1) + i], b = G[j * (nu + 1) + i + 1], c = G[(j + 1) * (nu + 1) + i], e = G[(j + 1) * (nu + 1) + i + 1]; tri([a, c, b]); tri([b, c, e]); }
    const geo = new THREE.BufferGeometry(); for (const [k, v, n] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2]]) geo.setAttribute(k, new THREE.Float32BufferAttribute(v, n));
    pon(g, geo, pelo); }
  extra?.({ g, cara, punto, liso });
  g.scale.setScalar(escala);
  const afuera = new THREE.Group(); afuera.add(g); // unirMallas aplica la escala una sola vez
  return afuera;
}
const loma = (x, y, x0, y0, ax, ay) => Math.exp(-(((x - x0) / ax) ** 2) - ((y - y0) / ay) ** 2);
const surco = (x, y, pts, ancho) => { // cercanía a una línea quebrada
  let m = 1; for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], k = THREE.MathUtils.clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2), 0, 1); m = Math.min(m, Math.hypot(x - ax - (bx - ax) * k, y - ay - (by - ay) * k)); }
  return Math.exp(-((m / ancho) ** 2));
};
const texPelo = (base, claro, oscuro) => lienzo((q) => {
  q.fillStyle = base; q.fillRect(0, 0, T, T);
  for (let i = 0; i < 2600; i++) { q.strokeStyle = azar() > 0.5 ? claro : oscuro; q.globalAlpha = 0.1 + azar() * 0.35; q.lineWidth = 0.7 + azar() * 1.8; const x = azar() * T, y = azar() * T, l = 150 + azar() * 400, d = (azar() - 0.5) * 26; q.beginPath(); q.moveTo(x, y); q.quadraticCurveTo(x + d, y + l / 2, x + d * 0.4, y + l); q.stroke(); }
  q.globalAlpha = 1;
});

// ---------- Armado final: sombra, mirada y respiración ----------
function terminar(cuerpo, cabeza, alturaCabeza, { sombraZ = 0, reposo = 0, baja = 0, alcance = 6, tope = 1.05, alza = 0.42 }) {
  const persona = new THREE.Group();
  for (const g of [cuerpo, cabeza]) { unirMallas(g); persona.add(g); }
  cabeza.position.set(0, alturaCabeza, 0.012);
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 4, 32, 32, 31);
  gr.addColorStop(0, 'rgba(0,0,0,.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  const sombra = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.65), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  sombra.rotation.x = -PI / 2; sombra.position.set(0, 0.006, sombraZ); persona.add(sombra);
  persona.traverse((o) => { o.userData.suelto = true; o.castShadow = false; });

  let giro = 0, cabeceo = baja;
  const mover = (t, dt, camara) => { // sigue con la mirada a quien se acerca y saluda con la cabeza
    const dx = camara.x - persona.position.x, dz = camara.z - persona.position.z, d = Math.hypot(dx, dz);
    let g = Math.atan2(dx, dz) - persona.rotation.y; g = Math.atan2(Math.sin(g), Math.cos(g));
    const ve = d < alcance && Math.abs(g) < 1.9, k = 1 - Math.exp(-4 * dt);
    giro += ((ve ? THREE.MathUtils.clamp(g, -tope, tope) : reposo + Math.sin(t * 0.3) * Math.min(0.12, tope)) - giro) * k;
    const altura = 1.6 - alturaCabeza - 0.12; // cuánto más arriba están los ojos de quien mira
    cabeceo += ((ve ? 0.025 * Math.sin(t * 1.1) - THREE.MathUtils.clamp(Math.atan2(altura, d) * 0.75, -0.1, alza) : baja) - cabeceo) * k;
    cabeza.rotation.set(cabeceo, giro, 0, 'YXZ');
    cuerpo.scale.z = 1 + Math.sin(t * 1.5) * 0.004;
  };
  return { persona, mover };
}

// Señor canoso de campera inflable, parado con la mano derecha apoyada a 1,10 m de alto.
export function crearSenor() {
  const piel = mat('#d9a184', 0.65), campera = mat('#2b282a', 0.72), oscuro = mat('#19181a', 0.7), pantalon = mat('#232b42', 0.9);
  const zapa = mat('#7b8089', 0.85), suela = mat('#e4e4e2', 0.8), caja0 = (g, m, x, y, z, w, h, d) => pon(g, new THREE.BoxGeometry(w, h, d), m, x, y, z);
  const cuerpo = new THREE.Group();
  const inflado = (alto, radio, rollos, bulto) => { // tela inflada: cilindro con rollos
    const p = [], n = rollos * 8;
    for (let i = 0; i <= n; i++) p.push(new THREE.Vector2(radio(i / n) + bulto * Math.abs(Math.sin((i / n) * rollos * PI)) ** 0.7, (i / n) * alto));
    return new THREE.LatheGeometry(p, 32);
  };
  const manga = (a, b, r1, r2, rollos) => entre(pon(cuerpo, inflado(largo(a, b), (t) => r1 + (r2 - r1) * t, rollos, 0.008), campera), a, b);
  for (const s of [-1, 1]) {
    tubo(cuerpo, pantalon, [s * 0.095, 0.07, 0], [s * 0.09, 0.47, 0.012], 0.066, 0.075);
    tubo(cuerpo, pantalon, [s * 0.09, 0.47, 0.012], [s * 0.085, 0.9, 0], 0.075, 0.098);
    bola(cuerpo, pantalon, s * 0.09, 0.47, 0.012, 0.075);
    bola(cuerpo, zapa, s * 0.105, 0.052, 0.05, 0.062, 0.85, 0.75, 2.05); bola(cuerpo, suela, s * 0.105, 0.02, 0.05, 0.064, 0.88, 0.32, 2.08);
  }
  bola(cuerpo, pantalon, 0, 0.88, 0, 0.165, 1.02, 0.6, 0.72);
  pon(cuerpo, inflado(0.63, (t) => (t < 0.68 ? 0.176 + 0.022 * Math.sin((t / 0.68) * PI * 0.75) : 0.1915 - 0.112 * ((t - 0.68) / 0.32) ** 1.8), 10, 0.0095), campera, 0, 0.82, 0).scale.z = 0.72;
  for (const s of [-1, 1]) bola(cuerpo, campera, s * 0.16, 1.355, 0, 0.064, 1, 0.9, 0.95);
  // Polera negra y campera con el cierre abierto arriba
  const radioT = (t) => (t < 0.68 ? 0.176 + 0.022 * Math.sin((t / 0.68) * PI * 0.75) : 0.1915 - 0.112 * ((t - 0.68) / 0.32) ** 1.8) + 0.0095 * Math.abs(Math.sin(t * 10 * PI)) ** 0.7;
  const sobre = (a, y, af) => { const q = radioT((y - 0.82) / 0.63) + af; return [Math.sin(a) * q, y, Math.cos(a) * q * 0.72]; };
  const abre = (y) => 0.03 + 0.4 * suave(y, 1.12, 1.44) ** 1.3, punto0 = mat('#141416', 0.95), diente = mat('#77787b', 0.4, { metalness: 0.6 });
  superficie(cuerpo, punto0, (u, v) => { const y = 1.12 + 0.325 * v; return sobre((u * 2 - 1) * abre(y), y, 0.003 + 0.002 * (1 - (u * 2 - 1) ** 2)); }, 14, 40);
  for (const s of [-1, 1]) { const p = []; for (let i = 0; i <= 14; i++) { const y = 1.115 + 0.325 * (i / 14); p.push(sobre(s * abre(y), y, 0.006)); } linea(cuerpo, oscuro, p, 0.006); linea(cuerpo, diente, p.map(([x, y, z]) => [x - s * 0.005, y, z + 0.003]), 0.0016); }
  linea(cuerpo, oscuro, [0.835, 0.9, 0.97, 1.04, 1.115].map((y) => sobre(0, y, 0.002)), 0.0045); caja0(cuerpo, diente, 0, 1.095, 0.72 * (radioT(0.436) + 0.012), 0.007, 0.026, 0.004);
  tubo(cuerpo, punto0, [0, 1.41, 0.004], [0, 1.476, 0.006], 0.068, 0.0605); pon(cuerpo, new THREE.TorusGeometry(0.058, 0.0055, 8, 32), punto0, 0, 1.476, 0.006).rotation.x = PI / 2;
  pon(cuerpo, new THREE.CylinderGeometry(0.083, 0.098, 0.07, 28, 1, true, 0.5, 2 * PI - 1.0), campera, 0, 1.452, -0.006); campera.side = THREE.DoubleSide;
  pon(cuerpo, new THREE.TorusGeometry(0.083, 0.0095, 8, 32, 2 * PI - 1.0), campera, 0, 1.488, -0.006).rotation.set(PI / 2, 0, PI / 2 + 0.5);
  bola(cuerpo, campera, 0, 1.43, -0.06, 0.082, 0.95, 0.5, 0.55); // capucha doblada
  // Anteojos colgados del cordón
  { const ny = 1.2, nz = 0.72 * (radioT((ny - 0.82) / 0.63) + 0.014), marco = mat('#3a3c40', 0.35, { metalness: 0.4 });
    for (const s of [-1, 1]) { const a = pon(cuerpo, new THREE.TorusGeometry(0.0165, 0.0014, 6, 26), marco, 0.02 + s * 0.02, ny, nz); a.scale.set(1.12, 0.78, 1);
      linea(cuerpo, oscuro, [[0.02 + s * 0.039, ny + 0.003, nz], [0.03 + s * 0.036, 1.28, nz + 0.004], [s * 0.062, 1.38, 0.128], [s * 0.07, 1.46, 0.066], [s * 0.074, 1.5, 0.02]], 0.0018); }
    linea(cuerpo, marco, [[0.0165, ny + 0.002, nz], [0.02, ny + 0.005, nz + 0.001], [0.0235, ny + 0.002, nz]], 0.0012); }
  tubo(cuerpo, mat('#cf957a', 0.65), [0, 1.4, 0], [0, 1.56, 0.004], 0.056, 0.0525);
  for (const s of [-1, 1]) linea(cuerpo, mat('#cf957a', 0.65), [[s * 0.017, 1.485, 0.056], [s * 0.022, 1.515, 0.052], [s * 0.031, 1.545, 0.043]], 0.0055); // tendones
  manga([-0.175, 1.35, 0], [-0.315, 1.165, 0.07], 0.06, 0.052, 5); bola(cuerpo, campera, -0.315, 1.165, 0.07, 0.057);
  manga([-0.315, 1.165, 0.07], [-0.27, 1.158, 0.31], 0.052, 0.04, 5); bola(cuerpo, oscuro, -0.27, 1.158, 0.305, 0.0385, 1, 1, 0.3);
  mano(cuerpo, piel, [-0.27, 1.15, 0.3], [-0.255, 1.13, 0.385], [0, 1, 2, 3].map((i) => [[-0.284 + i * 0.019, 1.128, 0.385], [-0.287 + i * 0.022, 1.113, 0.452 - Math.abs(i - 1.4) * 0.007]]).concat([[[-0.232, 1.13, 0.345], [-0.198, 1.114, 0.385]]]));
  manga([0.175, 1.35, 0], [0.25, 1.1, -0.02], 0.06, 0.052, 5); bola(cuerpo, campera, 0.25, 1.1, -0.02, 0.057);
  manga([0.25, 1.1, -0.02], [0.27, 0.865, 0.045], 0.052, 0.042, 5);
  mano(cuerpo, piel, [0.27, 0.875, 0.043], [0.275, 0.79, 0.062], [0, 1, 2, 3].map((i) => [[0.277, 0.79, 0.037 + i * 0.017], [0.262, 0.728, 0.05 + i * 0.016]]).concat([[[0.268, 0.835, 0.085], [0.255, 0.782, 0.102]]]));

  const R1 = [[0.0185, -0.028], [0.027, -0.043], [0.0335, -0.06], [0.034, -0.073]]; // surco de la nariz a la boca
  const R2 = [[0.029, -0.076], [0.032, -0.088], [0.0315, -0.099]]; // de la boca al mentón
  const R3 = [[0.015, -0.002], [0.024, -0.0085], [0.036, -0.01], [0.046, -0.005]]; // ojeras
  const cabeza = crearCabeza({
    perfil: [[0.125, 0, -0.012, -0.012], [0.12, 0.031, 0.026, -0.048], [0.105, 0.0525, 0.055, -0.076], [0.08, 0.0675, 0.076, -0.094], [0.05, 0.0745, 0.0865, -0.101], [0.02, 0.0755, 0.0885, -0.101], [-0.01, 0.0745, 0.086, -0.096], [-0.04, 0.0705, 0.084, -0.084], [-0.065, 0.066, 0.083, -0.066], [-0.09, 0.0575, 0.0805, -0.044], [-0.108, 0.0455, 0.077, -0.022], [-0.119, 0.029, 0.066, 0.004], [-0.124, 0, 0.034, 0.034]],
    relieve: (x, y, ax) => 0.0052 * loma(ax, y, 0.027, 0.0265, 0.02, 0.0085) + 0.002 * loma(x, y, 0, 0.028, 0.012, 0.012) - 0.0105 * loma(ax, y, 0.031, 0.007, 0.0155, 0.0115)
      + 0.0052 * loma(ax, y, 0.047, -0.018, 0.016, 0.014) - 0.0062 * loma(ax, y, 0.05, -0.053, 0.0125, 0.021) + 0.0022 * loma(ax, y, 0.031, -0.0055, 0.012, 0.0035)
      + 0.0145 * loma(x, y, 0, 0.004, 0.0075, 0.02) + 0.004 * loma(x, y, 0, -0.008, 0.008, 0.008) + 0.0235 * loma(x, y, 0, -0.0275, 0.0125, 0.0125) + 0.0115 * loma(ax, y, 0.0145, -0.0325, 0.0062, 0.0075)
      - 0.003 * loma(x, y, 0, -0.0475, 0.006, 0.007) + 0.0055 * loma(x, y, 0, -0.063, 0.031, 0.019)
      + 0.0022 * loma(x, y, 0, -0.0655, 0.021, 0.0035) - 0.0032 * loma(x, y - 4.5 * x * x, 0, -0.072, 0.027, 0.0024) + 0.0034 * loma(x, y, 0, -0.0765, 0.0165, 0.0045) - 0.0045 * loma(x, y, 0, -0.0875, 0.019, 0.0055)
      + 0.0078 * loma(x, y, 0, -0.1045, 0.021, 0.0115) - 0.0034 * surco(ax, y, R1, 0.0036) + 0.0024 * surco(ax, y, R1.map(([a, b]) => [a + 0.0075, b + 0.001]), 0.006) - 0.0022 * surco(ax, y, R2, 0.0032) - 0.0014 * surco(ax, y, R3, 0.0024)
      - 0.0012 * surco(ax, y, [[0.0045, 0.02], [0.006, 0.034]], 0.0018),
    tonoPiel: '#d9a083',
    pintarPiel: (q) => {
      mancha(q, 0, 0.075, 0.09, 0.05, '236,184,152', 0.55);
      for (const s of [-1, 1]) { mancha(q, s * 0.045, -0.025, 0.034, 0.03, '200,98,78', 0.26); mancha(q, s * 0.031, 0.006, 0.022, 0.015, '150,84,70', 0.4); mancha(q, s * 0.05, -0.058, 0.02, 0.028, '160,98,78', 0.3); mancha(q, s * 0.067, 0.035, 0.02, 0.04, '190,120,95', 0.3); }
      mancha(q, 0, -0.027, 0.022, 0.02, '200,96,78', 0.3); mancha(q, 0, -0.037, 0.016, 0.006, '130,66,54', 0.4); mancha(q, 0, 0.026, 0.018, 0.018, '196,110,86', 0.35);
      mancha(q, 0, -0.088, 0.024, 0.008, '140,82,66', 0.35); mancha(q, 0, -0.125, 0.07, 0.02, '150,92,74', 0.4);
      for (let i = 0; i < 70; i++) mancha(q, (azar() - 0.5) * 0.14, -0.07 + azar() * 0.18, 0.001 + azar() * 0.0022, 0.001 + azar() * 0.0018, '150,85,60', 0.12 + azar() * 0.16);
      // Labios finos y boca cerrada con media sonrisa
      curva(q, [[-0.024, -0.0685], [-0.01, -0.0665], [0, -0.0675], [0.01, -0.0665], [0.024, -0.0685]], 0.0042, 'rgba(186,112,96,.38)'); curva(q, [[-0.021, -0.0735], [0, -0.0775], [0.021, -0.0735]], 0.005, 'rgba(192,112,97,.42)');
      curva(q, [[-0.031, -0.0655], [-0.025, -0.0695], [-0.011, -0.0712], [0, -0.0724], [0.011, -0.0712], [0.025, -0.0695], [0.031, -0.0655]], 0.0015, 'rgba(104,54,46,.8)');
      const arr = 'rgba(150,84,64,.3)';
      for (const s of [-1, 1]) {
        const e = (p) => p.map(([x, y]) => [s * x, y]);
        curva(q, e(R1), 0.0026, arr); curva(q, e(R2), 0.002, arr); curva(q, e(R3), 0.0016, arr); curva(q, e([[0.017, -0.006], [0.028, -0.0145], [0.041, -0.0145]]), 0.0012, 'rgba(128,66,50,.28)');
        for (const [a, b, c, d] of [[0.05, 0.012, 0.066, 0.02], [0.051, 0.006, 0.069, 0.006], [0.05, 0, 0.067, -0.009], [0.047, -0.006, 0.061, -0.02]]) curva(q, e([[a, b], [(a + c) / 2, (b + d) / 2 + 0.001], [c, d]]), 0.001, 'rgba(150,84,64,.24)');
        for (let i = 0; i < 3; i++) curva(q, e([[0.047 + i * 0.006, -0.04 - i * 0.006], [0.051 + i * 0.005, -0.06], [0.047 + i * 0.005, -0.08]]), 0.001, 'rgba(150,84,64,.14)');
        curva(q, e([[0.0045, 0.018], [0.0055, 0.028], [0.0075, 0.036]]), 0.0014, 'rgba(150,84,64,.2)');
      }
      for (const [y, a, w] of [[0.045, 0.034, 0.32], [0.055, 0.045, 0.38], [0.066, 0.042, 0.3], [0.077, 0.03, 0.2]]) curva(q, [[-a, y - 0.002], [-a * 0.45, y + 0.002], [0, y], [a * 0.5, y + 0.0025], [a, y - 0.001]], 0.0012, `rgba(150,86,66,${w * 0.7})`);
      // Barba apenas crecida, canosa
      for (let i = 0; i < 5200; i++) { const x = (azar() - 0.5) * 0.13, y = -0.043 - azar() * 0.085, ax = Math.abs(x), big = y > -0.064 && ax < 0.03, men = y < -0.082, lado = ax > 0.04 && y < -0.04; if (!(big || men || lado) || (y > -0.05 && ax < 0.004)) continue; pelito(q, x, y, -PI / 2 + x * 6 + (azar() - 0.5) * 0.7, 0.0014 + azar() * 0.0018, 1, azar() > 0.35 ? `rgba(226,218,208,${big ? 0.55 : 0.34})` : 'rgba(96,78,70,.3)'); }
      // Nacimiento del pelo
      for (let i = 0; i < 900; i++) { const x = (azar() - 0.5) * 0.15, y = 0.088 + azar() * 0.03; pelito(q, x, y, PI / 2 + x * 9, 0.004 + azar() * 0.007, 1, 'rgba(200,192,182,.4)'); }
    },
    pintarBulto: (q) => {
      const n = (a) => `rgba(0,0,0,${a})`;
      for (const [y, a] of [[0.045, 0.034], [0.055, 0.045], [0.066, 0.042], [0.077, 0.03]]) curva(q, [[-a, y - 0.002], [-a * 0.45, y + 0.002], [0, y], [a * 0.5, y + 0.0025], [a, y - 0.001]], 0.0022, n(0.5));
      for (const s of [-1, 1]) { const e = (p) => p.map(([x, y]) => [s * x, y]); curva(q, e(R3), 0.002, n(0.5)); for (const [a, b, c, d] of [[0.05, 0.012, 0.066, 0.02], [0.051, 0.006, 0.069, 0.006], [0.05, 0, 0.067, -0.009]]) curva(q, e([[a, b], [(a + c) / 2, (b + d) / 2 + 0.001], [c, d]]), 0.0018, n(0.5)); for (let i = 0; i < 3; i++) curva(q, e([[0.047 + i * 0.006, -0.04 - i * 0.006], [0.051 + i * 0.005, -0.06], [0.047 + i * 0.005, -0.08]]), 0.002, n(0.35)); }
    },
    iris: ['#6f8088', '#3d484e'], ojo: { y: 0.0065, arriba: 0.2, abajo: 0.24, caida: 0.12, parpado: '#cf9277', sombra: '#a8644f' }, oreja: { y: -0.006, tam: 1.22 },
    cejas: { n: 34, y: (k) => 0.0235 + 0.0065 * Math.sin(k * 2.3) - k * 0.004, alto: 0.0045, largo: 0.009, vuelo: 0.0022, r: 0.00065, m: mat('#a89d90', 0.9) },
    pelo: new THREE.MeshStandardMaterial({ map: texPelo('#8f877d', '#cfc8bd', '#544d46'), roughness: 0.85, side: THREE.DoubleSide }),
    volumen: (d) => 0.0024 + 0.0045 * Math.max(0, d.y),
    hayPelo: (d) => Math.max(
      d.y - (0.79 - 0.05 * Math.exp(-((d.x / 0.22) ** 2)) + 0.012 * Math.sin(d.x * 31)), // frente despejada, con entradas
      Math.min(d.y - 0.1 + Math.max(0, d.z) * 1.25 + 0.01 * Math.sin(d.y * 60), 0.36 - d.z), // costados, dejando libres las orejas
      Math.min(d.y + 0.52, -0.2 - d.z)), // nuca
  });
  return terminar(cuerpo, cabeza, 1.524, { alcance: 6 });
}

// Piernas, torso y cuello de alguien sentado a 0,52 m del piso.
const SILUETA = [[0.55, 0.172, 0.135], [0.63, 0.165, 0.128], [0.74, 0.152, 0.117], [0.86, 0.162, 0.128], [0.96, 0.17, 0.116], [1.03, 0.158, 0.096], [1.075, 0.118, 0.078], [1.105, 0.07, 0.06], [1.14, 0.052, 0.052]];
function cuerpoSentado({ piel, remera, jean, zapa, suela, hondo, silueta = SILUETA, pecho = 0.017, base = 1.072, ribete = 0.0042, cuello = 0.052 }) {
  const cuerpo = new THREE.Group();
  for (const s of [-1, 1]) {
    tubo(cuerpo, jean, [s * 0.085, 0.585, -0.02], [s * 0.095, 0.575, 0.4], 0.078, 0.06); bola(cuerpo, jean, s * 0.095, 0.572, 0.4, 0.061);
    tubo(cuerpo, jean, [s * 0.095, 0.572, 0.4], [s * 0.095, 0.09, 0.42], 0.06, 0.042);
    bola(cuerpo, zapa, s * 0.095, 0.05, 0.465, 0.055, 0.82, 0.78, 2); bola(cuerpo, suela, s * 0.095, 0.02, 0.465, 0.057, 0.85, 0.34, 2.03);
  }
  bola(cuerpo, jean, 0, 0.59, -0.015, 0.165, 1.02, 0.5, 0.85);
  // Torso: [alto, medio ancho, medio fondo]. La remera llega hasta el escote y desde ahí sigue la piel.
  const cortes = new THREE.CatmullRomCurve3(silueta.map(V));
  const tabla = cortes.getPoints(160);
  const torso = (ang, y, afuera = 0) => { // ang = 0 es el frente
    let i = 1; while (i < 160 && tabla[i].x < y) i++;
    const A = tabla[i - 1], B = tabla[i], k = THREE.MathUtils.clamp((y - A.x) / (B.x - A.x), 0, 1), w = A.y + (B.y - A.y) * k + afuera, d = A.z + (B.z - A.z) * k + afuera;
    const busto = pecho * Math.exp(-(((y - 0.885) / 0.06) ** 2)) * Math.exp(-(((Math.abs(ang) - 0.5) / 0.42) ** 2));
    return [Math.sin(ang) * (w + busto), y, Math.cos(ang) * (d + busto)];
  };
  const escote = (ang) => base - hondo * Math.exp(-((ang / 0.62) ** 2));
  const vuelta = (u) => (u * 2 - 1) * PI;
  superficie(cuerpo, remera, (u, v) => torso(vuelta(u), 0.55 + (escote(vuelta(u)) - 0.55) * v), 72, 48);
  superficie(cuerpo, piel, (u, v) => torso(vuelta(u), escote(vuelta(u)) - 0.004 + (silueta.at(-1)[0] + 0.002 - escote(vuelta(u))) * v, -0.0015), 72, 16);
  { const p = []; for (let i = 0; i < 48; i++) { const a = vuelta(i / 48); p.push(V(torso(a, escote(a), 0.0005))); } pon(cuerpo, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p, true), 96, ribete, 6, true), remera); }
  tubo(cuerpo, piel, [0, 1.1, 0], [0, 1.2 + (base - 1.072), 0.012], cuello, cuello - 0.004);
  return { cuerpo, torso, escote };
}

// Chica sentada escribiendo: remera blanca, pelo oscuro recogido con flequillo y collar con corazón.
export function crearChica() {
  const piel = mat('#dfa58b', 0.62), remera = mat('#f1ede8', 0.9), jean = mat('#2f3f5c', 0.9), zapa = mat('#e9e7e3', 0.8), suela = mat('#bdbab4', 0.8);
  const pelo = new THREE.MeshStandardMaterial({ map: texPelo('#33282a', '#5c4743', '#120d0f'), roughness: 0.6, side: THREE.DoubleSide }), plata = mat('#c4c8cc', 0.3, { metalness: 0.75 });
  const { cuerpo, torso } = cuerpoSentado({ piel, remera, jean, zapa, suela, hondo: 0.105 });
  // Collar con corazón
  linea(cuerpo, plata, Array.from({ length: 31 }, (_, i) => -1.5 + i / 10).map((a) => torso(a, 0.99 + 0.1 * (1 - Math.exp(-((a / 0.75) ** 2))), 0.0025)), 0.0011);
  { const f = new THREE.Shape(), r = 0.0095; f.moveTo(0, -r * 1.1); f.bezierCurveTo(-r * 1.7, r * 0.1, -r * 0.9, r * 1.3, 0, r * 0.45); f.bezierCurveTo(r * 0.9, r * 1.3, r * 1.7, r * 0.1, 0, -r * 1.1);
    const [px, py, pz] = torso(0, 0.985, 0.002); pon(cuerpo, new THREE.ExtrudeGeometry(f, { depth: 0.002, bevelEnabled: false }), plata, px, py, pz).rotation.x = -0.35; }
  // Brazos sobre el escritorio
  for (const s of [-1, 1]) {
    const hombro = [s * 0.15, 1.025, 0], codo = [s * 0.205, 0.805, 0.1], muneca = [s * 0.115, 0.787, 0.36];
    bola(cuerpo, remera, ...hombro, 0.055, 1, 0.95, 1); const medio = hombro.map((h, i) => h + (codo[i] - h) * 0.62);
    tubo(cuerpo, remera, hombro, medio, 0.055, 0.056); tubo(cuerpo, piel, hombro, codo, 0.044, 0.037); bola(cuerpo, piel, ...codo, 0.0375);
    tubo(cuerpo, piel, codo, muneca, 0.037, 0.024);
    mano(cuerpo, piel, muneca, [s * 0.1, 0.785, 0.43], [0, 1, 2, 3].map((i) => [[s * (0.127 - i * 0.017), 0.783, 0.43], [s * (0.122 - i * 0.018), 0.77, 0.485 - Math.abs(i - 1.6) * 0.006]]).concat([[[s * 0.078, 0.783, 0.395], [s * 0.058, 0.772, 0.435]]]));
  }

  const G1 = [[0.017, -0.03], [0.027, -0.042], [0.0355, -0.056]];
  const arribaS = (x) => -0.0655 + 0.0085 * (x / 0.0275) ** 2, abajoS = (x) => -0.0785 + 0.0215 * (x / 0.0275) ** 2;
  const cabeza = crearCabeza({
    escala: 0.955,
    perfil: [[0.125, 0, -0.012, -0.012], [0.12, 0.031, 0.026, -0.048], [0.105, 0.0525, 0.055, -0.076], [0.08, 0.067, 0.0755, -0.094], [0.05, 0.0735, 0.0855, -0.101], [0.02, 0.0752, 0.087, -0.101], [-0.01, 0.0755, 0.0855, -0.096], [-0.04, 0.074, 0.084, -0.084], [-0.065, 0.0695, 0.0825, -0.066], [-0.09, 0.0585, 0.0795, -0.044], [-0.108, 0.043, 0.0755, -0.022], [-0.119, 0.026, 0.065, 0.004], [-0.124, 0, 0.034, 0.034]],
    relieve: (x, y, ax) => 0.0025 * loma(ax, y, 0.029, 0.027, 0.02, 0.009) - 0.0092 * loma(ax, y, 0.031, 0.007, 0.0155, 0.0115) + 0.0068 * loma(ax, y, 0.043, -0.029, 0.018, 0.016)
      + 0.0105 * loma(x, y, 0, 0.002, 0.0072, 0.02) + 0.0195 * loma(x, y, 0, -0.026, 0.011, 0.0115) + 0.009 * loma(ax, y, 0.0125, -0.031, 0.0058, 0.0068)
      + 0.005 * loma(x, y, 0, -0.066, 0.031, 0.019) - 0.0035 * loma(x, y, 0, -0.0885, 0.018, 0.005) + 0.0062 * loma(x, y, 0, -0.1045, 0.019, 0.0115) - 0.0018 * surco(ax, y, G1, 0.0036),
    tonoPiel: '#e2aa90',
    pintarPiel: (q) => {
      mancha(q, 0, 0.07, 0.08, 0.05, '240,192,166', 0.5);
      for (const s of [-1, 1]) { mancha(q, s * 0.044, -0.028, 0.03, 0.025, '226,122,106', 0.28); mancha(q, s * 0.031, 0.009, 0.021, 0.014, '150,92,84', 0.32); curva(q, G1.map(([x, y]) => [s * x, y]), 0.0016, 'rgba(170,98,82,.26)'); curva(q, [[s * 0.018, -0.0065], [s * 0.031, -0.0105], [s * 0.043, -0.006]], 0.0013, 'rgba(160,88,72,.3)'); curva(q, [[s * 0.018, 0.0185], [s * 0.031, 0.0225], [s * 0.046, 0.0165]], 0.0013, 'rgba(120,68,58,.45)'); }
      mancha(q, 0, -0.027, 0.016, 0.014, '216,112,96', 0.32); mancha(q, 0, -0.036, 0.013, 0.005, '140,70,60', 0.5); mancha(q, 0, -0.125, 0.07, 0.018, '170,108,90', 0.35);
      for (let i = 0; i < 40; i++) mancha(q, (azar() - 0.5) * 0.1, -0.04 + azar() * 0.05, 0.0009 + azar() * 0.0008, 0.0009 + azar() * 0.0008, '165,95,70', 0.2);
    },
    iris: ['#5a4a3e', '#2c2320'], ojo: { y: 0.007, arriba: 0.34, abajo: 0.27, caida: 0.02, parpado: '#d79b84', sombra: '#b87560', pestanas: true }, oreja: { y: -0.006, tam: 1 },
    cejas: { n: 30, y: (k) => 0.0335 + 0.0035 * Math.sin(k * 2.8) - k * 0.0075, alto: 0.0022, largo: 0.0065, vuelo: 0.0008, r: 0.0006, m: mat('#3f2e2a', 0.9) },
    pelo, volumen: () => 0.0085,
    hayPelo: (d) => Math.max(
      d.y - (0.77 - 0.5 * d.x * d.x),
      Math.min(d.y - 0.02 + Math.max(0, d.z) * 0.9, 0.34 - d.z),
      Math.min(d.y + 0.42, -0.16 - d.z)),
    extra: ({ g, cara }) => {
      // Sonrisa con dientes
      const dientes = new THREE.MeshStandardMaterial({ roughness: 0.3, map: lienzo((q) => { q.fillStyle = '#f7f1e8'; q.fillRect(0, 0, T, T); for (let i = -5; i <= 5; i++) { const x = T / 2 + Math.sign(i) * (Math.abs(i) * 118 - Math.abs(i) ** 2 * 5) ; q.fillStyle = 'rgba(150,110,95,.4)'; q.fillRect(x - 3, 0, 6, T); } const d = q.createLinearGradient(0, 0, T, 0); d.addColorStop(0, 'rgba(70,25,25,.85)'); d.addColorStop(0.2, 'rgba(70,25,25,0)'); d.addColorStop(0.8, 'rgba(70,25,25,0)'); d.addColorStop(1, 'rgba(70,25,25,.85)'); q.fillStyle = d; q.fillRect(0, 0, T, T); }) });
      superficie(g, dientes, (u, v) => { const x = (u * 2 - 1) * 0.0272; return cara(x, abajoS(x) + (arribaS(x) - abajoS(x)) * v, 0.0006); }, 30, 5);
      const labio = mat('#c9736a', 0.5), fila = (f, k) => mechonDoble(g, labio, [-1, -0.75, -0.4, 0, 0.4, 0.75, 1].map((q) => cara(q * 0.0285, f(q * 0.0275), 0.0006)), k);
      fila((x) => arribaS(x) + 0.001, 0.0016); fila((x) => abajoS(x) - 0.0012, 0.0024);
      // Flequillo que cae hacia los costados desde la raya, y mechones sueltos delante de las orejas.
      for (const s of [-1, 1]) for (let i = 0; i < 7; i++) {
        const k = i / 6, x0 = -0.012 + s * (0.002 + k * 0.012);
        mechon(g, pelo, [cara(x0, 0.107 - k * 0.004, 0.009), cara(s * (0.034 + k * 0.01), 0.088 - k * 0.003, 0.0095), cara(s * (0.058 + k * 0.006), 0.058, 0.0085), cara(s * (0.0705 + k * 0.004), 0.018 - k * 0.014, 0.007)], 0.0068);
      }
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) mechon(g, pelo, [[s * 0.076, 0.145, 0.04 - i * 0.008], [s * (0.089 + i * 0.001), 0.1, 0.037 - i * 0.009], [s * (0.088 - i * 0.003), 0.05, 0.03 - i * 0.008], [s * (0.083 + i * 0.002), 0.0 - i * 0.012, 0.026 - i * 0.004]], 0.0036);
      // Cola de caballo
      pon(g, new THREE.TorusGeometry(0.017, 0.006, 8, 20), mat('#7a2436', 0.8), 0, 0.118, -0.108).rotation.x = 0.35;
      for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI, cx = Math.cos(a), cy = Math.sin(a); mechon(g, pelo, [[cx * 0.01, 0.118 + cy * 0.01, -0.1], [cx * 0.024, 0.112 + cy * 0.016, -0.142], [cx * 0.03, 0.045 + cy * 0.012, -0.158 + cy * 0.014], [cx * 0.018, -0.055 - (i % 3) * 0.012, -0.135 + cy * 0.012]], 0.0145); }
    },
  });
  return terminar(cuerpo, cabeza, 1.156, { sombraZ: 0.15, reposo: -0.06, baja: 0.12, alcance: 3.8 });
}

// Señora hablando por teléfono, sentada: pelo castaño largo con flequillo, anteojos bordó, saco negro.
export function crearSenora() {
  const piel = mat('#d9a48b', 0.62), saco = mat('#1b1b20', 0.9), blusa = mat('#6d1d33', 0.85), pantalon = mat('#20222b', 0.9), zapa = mat('#2a2628', 0.7), suela = mat('#151415', 0.8);
  const pelo = new THREE.MeshStandardMaterial({ map: texPelo('#8a5f3c', '#cf9f68', '#4e3220'), roughness: 0.6, side: THREE.DoubleSide });
  const oro = mat('#d3a748', 0.3, { metalness: 0.8 }), perla = mat('#f1ebe0', 0.25), negro = mat('#121214', 0.4);
  const { cuerpo, torso } = cuerpoSentado({ piel, remera: saco, jean: pantalon, zapa, suela, hondo: 0.075 });
  // Blusa bordó entre los bordes del saco abierto
  const abre = (y) => 0.5 + 0.12 * suave(y, 0.7, 1.0), cuelloY = (a) => 1.0705 - 0.075 * Math.exp(-((a / 0.62) ** 2));
  superficie(cuerpo, blusa, (u, v) => { const k = u * 2 - 1, y0 = 0.56 + (cuelloY(k * 0.6) - 0.56) * v; return torso(k * abre(y0), y0, 0.0028); }, 30, 40);
  for (const s of [-1, 1]) linea(cuerpo, saco, Array.from({ length: 14 }, (_, i) => { const y = 0.57 + (0.465 * i) / 13; return torso(s * abre(y), y, 0.003); }), 0.0055);

  const brazo = (hombro, codo, muneca) => {
    bola(cuerpo, saco, ...hombro, 0.055, 1, 0.95, 1); tubo(cuerpo, saco, hombro, codo, 0.054, 0.046); bola(cuerpo, saco, ...codo, 0.0465);
    const puno = codo.map((c, i) => c + (muneca[i] - c) * 0.8); tubo(cuerpo, saco, codo, puno, 0.046, 0.034); tubo(cuerpo, piel, codo, muneca, 0.036, 0.024);
    return (k) => codo.map((c, i) => c + (muneca[i] - c) * k);
  };
  const aroEn = (m, a, b, k, radio, grosor) => { const o = pon(cuerpo, new THREE.TorusGeometry(radio, grosor, 8, 22), m); o.position.copy(V(a)).lerp(V(b), k); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), V(b).sub(V(a)).normalize()); return o; };
  // Brazo derecho: sostiene el teléfono en la oreja
  { const codo = [-0.235, 0.86, 0.15], mu = [-0.142, 1.105, 0.078], en = brazo([-0.15, 1.025, 0], codo, mu);
    const palma = [-0.127, 1.178, 0.056];
    mano(cuerpo, piel, mu, palma, [0, 1, 2, 3].map((i) => [[-0.125, 1.168 + i * 0.0165, 0.07 - i * 0.003], [-0.108, 1.176 + i * 0.021, 0.106 - i * 0.004]]).concat([[[-0.127, 1.165, 0.036], [-0.115, 1.212, 0.004]]]));
    const tel = new THREE.Group(); tel.position.set(-0.103, 1.212, 0.045); tel.rotation.set(-0.42, 0.1, -0.1); cuerpo.add(tel);
    pon(tel, new THREE.BoxGeometry(0.0085, 0.146, 0.07), mat('#d9b3a4', 0.35, { metalness: 0.3 })); pon(tel, new THREE.BoxGeometry(0.001, 0.138, 0.064), negro, 0.0046, 0, 0);
    pon(tel, new THREE.BoxGeometry(0.002, 0.026, 0.024), negro, -0.0048, 0.054, -0.016);
    const c = V(en(0.86)), eje = V(mu).sub(V(codo)).normalize(), u = new THREE.Vector3(1, 0, 0).cross(eje).normalize(), w = eje.clone().cross(u);
    for (let i = 0; i < 20; i++) { const a = (i / 20) * 2 * PI, q = c.clone().addScaledVector(u, Math.cos(a) * 0.033).addScaledVector(w, Math.sin(a) * 0.033); bola(cuerpo, perla, q.x, q.y, q.z, 0.0049); } }
  // Brazo izquierdo: apoyado sobre el escritorio
  { const codo = [0.232, 0.803, 0.17], mu = [0.03, 0.786, 0.345]; brazo([0.15, 1.025, 0], codo, mu);
    const dedos = [0, 1, 2, 3].map((i) => [[-0.045 - i * 0.002, 0.785, 0.352 + i * 0.0165], [-0.104 + Math.abs(i - 2) * 0.005, 0.7665, 0.366 + i * 0.0185]]);
    mano(cuerpo, piel, mu, [-0.043, 0.785, 0.377], dedos.concat([[[-0.005, 0.783, 0.338], [-0.052, 0.769, 0.324]]]));
    aroEn(oro, ...dedos[1], 0.35, 0.0108, 0.0016); aroEn(oro, ...dedos[2], 0.35, 0.0108, 0.0022); aroEn(oro, ...dedos[2], 0.5, 0.0104, 0.0014);
    aroEn(negro, codo, mu, 0.93, 0.0265, 0.0065); const reloj = bola(cuerpo, negro, 0.044, 0.8145, 0.334, 0.017, 1, 0.3, 1); reloj.rotation.y = 0.7; }

  const N1 = [[0.0175, -0.029], [0.0265, -0.043], [0.0325, -0.058], [0.033, -0.07]], N3 = [[0.017, -0.004], [0.028, -0.0105], [0.042, -0.008]];
  const cabeza = crearCabeza({
    escala: 0.955,
    perfil: [[0.125, 0, -0.012, -0.012], [0.12, 0.031, 0.026, -0.048], [0.105, 0.0525, 0.055, -0.076], [0.08, 0.067, 0.0755, -0.094], [0.05, 0.0735, 0.0855, -0.101], [0.02, 0.0752, 0.087, -0.101], [-0.01, 0.0768, 0.0855, -0.096], [-0.04, 0.0772, 0.084, -0.084], [-0.065, 0.0752, 0.0825, -0.066], [-0.09, 0.0665, 0.0795, -0.044], [-0.108, 0.0505, 0.0755, -0.022], [-0.119, 0.031, 0.065, 0.004], [-0.124, 0, 0.034, 0.034]],
    relieve: (x, y, ax) => 0.003 * loma(ax, y, 0.029, 0.027, 0.02, 0.009) - 0.0096 * loma(ax, y, 0.031, 0.007, 0.0155, 0.0115) + 0.0068 * loma(ax, y, 0.045, -0.029, 0.018, 0.017) + 0.0015 * loma(ax, y, 0.031, -0.0055, 0.012, 0.0035)
      + 0.0112 * loma(x, y, 0, 0.002, 0.0074, 0.02) + 0.0212 * loma(x, y, 0, -0.0265, 0.0118, 0.0118) + 0.0098 * loma(ax, y, 0.0135, -0.0315, 0.006, 0.007)
      + 0.005 * loma(x, y, 0, -0.063, 0.03, 0.019) + 0.0024 * loma(x, y, 0, -0.0655, 0.02, 0.0036) - 0.0032 * loma(x, y - 6 * x * x, 0, -0.072, 0.026, 0.0024) + 0.0034 * loma(x, y, 0, -0.0765, 0.0165, 0.0046) - 0.0038 * loma(x, y, 0, -0.088, 0.018, 0.005)
      + 0.0062 * loma(x, y, 0, -0.1045, 0.02, 0.0115) - 0.0018 * surco(ax, y, N1, 0.0045) + 0.0026 * loma(ax, y, 0.044, -0.079, 0.012, 0.012) - 0.0011 * surco(ax, y, N3, 0.0024),
    tonoPiel: '#dda68d',
    pintarPiel: (q) => {
      mancha(q, 0, 0.07, 0.08, 0.05, '238,188,160', 0.5);
      for (const s of [-1, 1]) {
        const e = (p) => p.map(([x, y]) => [s * x, y]), l = 'rgba(166,98,78,.16)';
        mancha(q, s * 0.045, -0.027, 0.03, 0.026, '214,108,92', 0.28); mancha(q, s * 0.031, 0.007, 0.021, 0.014, '146,88,80', 0.36);
        curva(q, e(N1), 0.002, l); curva(q, e(N3), 0.0014, l); curva(q, e([[0.018, 0.0185], [0.031, 0.022], [0.046, 0.0155]]), 0.0013, 'rgba(120,68,58,.42)');
        for (const [c, d] of [[0.063, 0.014], [0.065, 0.004], [0.062, -0.007]]) curva(q, e([[0.05, 0.006 + (d - 0.004) * 0.4], [c, d]]), 0.0009, 'rgba(150,84,64,.2)');
      }
      mancha(q, 0, -0.027, 0.017, 0.015, '208,106,90', 0.3); mancha(q, 0, -0.0365, 0.014, 0.0055, '136,68,58', 0.45); mancha(q, 0, -0.125, 0.07, 0.018, '164,102,84', 0.38);
      curva(q, [[-0.026, -0.0655], [-0.01, -0.0662], [0, -0.068], [0.01, -0.0662], [0.026, -0.0655]], 0.0046, 'rgba(188,92,86,.6)'); curva(q, [[-0.022, -0.0735], [0, -0.0772], [0.022, -0.0735]], 0.0062, 'rgba(194,98,92,.6)');
      curva(q, [[-0.031, -0.0645], [-0.025, -0.068], [-0.011, -0.0712], [0, -0.0724], [0.011, -0.0712], [0.025, -0.068], [0.031, -0.0645]], 0.0015, 'rgba(100,46,44,.82)');
    },
    iris: ['#6a5a48', '#33291f'], ojo: { y: 0.0065, arriba: 0.3, abajo: 0.26, caida: 0.07, parpado: '#d0977f', sombra: '#b06f5a', pestanas: true }, oreja: { y: -0.006, tam: 1 },
    cejas: { n: 26, y: (k) => 0.031 + 0.0035 * Math.sin(k * 2.7) - k * 0.006, alto: 0.002, largo: 0.0065, vuelo: 0.0008, r: 0.0006, m: mat('#6b4f3c', 0.9) },
    pelo, volumen: (d) => 0.0095 + 0.003 * Math.max(0, d.y),
    hayPelo: (d) => Math.max(d.y - (0.62 - 0.45 * d.x * d.x), 0.5 - d.z - 3 * Math.max(0, -d.y - 0.45)),
    extra: ({ g, cara }) => {
      const C = 0.108;
      // Flequillo tupido hasta las cejas: una capa continua y puntas sueltas
      const borde = (k) => 0.034 - 0.006 * k * k + 0.0022 * Math.sin(k * 19) + 0.0014 * Math.sin(k * 43);
      superficie(g, pelo, (u, v) => { const k = 1 - u * 2, y = 0.114 + (borde(k) - 0.114) * v; return cara(k * (0.036 + 0.026 * Math.sin(v * 1.57)), y, 0.0095 + 0.0045 * Math.sin(v * PI) - 0.003 * v + 0.0007 * Math.sin(k * 47)); }, 90, 16);
      for (let i = 0; i < 22; i++) { const k = (i / 21) * 2 - 1, x = k * 0.06; mechon(g, pelo, [cara(x * 0.8, 0.088, 0.0118), cara(x * 0.95, 0.062, 0.0122), cara(x + 0.0015 * Math.sin(i * 1.9), borde(k) - 0.004 - 0.003 * Math.abs(Math.sin(i * 2.7)), 0.0075)], 0.0042); }
      // Melena: cortina que envuelve los costados y mechones largos que caen adelante de los hombros
      superficie(g, pelo, (u, v) => { const a = 0.98 + u * (2 * PI - 1.96), onda = 0.0018 * Math.sin(u * 95) * v; return [Math.sin(a) * (0.0835 + 0.016 * Math.sin(v * 2.2) + onda), C + 0.05 - v * (0.24 + 0.008 * Math.sin(u * 60)), -0.01 + Math.cos(a) * (0.099 + 0.012 * Math.sin(v * 2.4) + onda)]; }, 110, 18);
      for (const s of [-1, 1]) for (let i = 0; i < 16; i++) { const k = i / 15, o = Math.sin(i * 2.3); mechon(g, pelo, [[s * (0.066 + k * 0.012), C + 0.066 - k * 0.01, 0.052 - k * 0.04], [s * (0.0825 + k * 0.006), C - 0.01, 0.05 - k * 0.04], [s * (0.087 + k * 0.012), C - 0.09, 0.062 - k * 0.04], [s * (0.074 + k * 0.034), C - 0.175, 0.106 - k * 0.045], [s * (0.056 + k * 0.05), C - 0.25 + 0.012 * o, 0.128 - k * 0.045]], 0.0125, 18, 7); }
      // Anteojos: arriba bordó, abajo dorado
      const bordo = mat('#7a1f35', 0.35), vidrio = new THREE.MeshStandardMaterial({ color: '#dfe7ea', roughness: 0.05, transparent: true, opacity: 0.14, depthWrite: false }), zl = (x) => 0.1055 - 0.28 * Math.max(0, Math.abs(x) - 0.02);
      for (const s of [-1, 1]) {
        const p = (a) => { const cx = Math.cos(a), cy = Math.sin(a), x = 0.0345 + cx * 0.0262; return [s * x, C + 0.0035 + cy * 0.0192 + (cy > 0 ? 0.0035 * Math.max(0, cx) : 0), zl(x)]; };
        const arco = (a, b) => Array.from({ length: 19 }, (_, i) => p(a + ((b - a) * i) / 18));
        linea(g, bordo, arco(-0.12, PI + 0.12), 0.0017); linea(g, oro, arco(PI + 0.12, 2 * PI - 0.12), 0.0009);
        superficie(g, vidrio, (u, v) => { const q = p(u * 2 * PI), c = [s * 0.034, C + 0.0035, zl(0.034)]; return c.map((h, i) => h + (q[i] - h) * (s > 0 ? v : 1 - v)); }, 24, 3);
        linea(g, bordo, [p(0.25), [s * 0.069, C + 0.011, 0.082], [s * 0.081, C + 0.008, 0.03], [s * 0.085, C + 0.004, -0.004]], 0.0015);
      }
      linea(g, bordo, [[-0.0105, C + 0.0085, 0.1055], [0, C + 0.0115, 0.1075], [0.0105, C + 0.0085, 0.1055]], 0.0014);
    },
  });
  // Con el teléfono en la oreja casi no gira la cabeza.
  return terminar(cuerpo, cabeza, 1.156, { sombraZ: 0.15, baja: 0.06, alcance: 3.5, tope: 0.1, alza: 0.08 });
}

// Joven sentado en el puesto del frente: pelo corto oscuro peinado hacia arriba, barba de unos días, camisa celeste y sweater negro.
export function crearJoven() {
  const piel = mat('#d9a287', 0.62), sweater = mat('#1a1b1d', 0.95), camisa = mat('#c3d8f0', 0.85), pantalon = mat('#262b38', 0.9), zapa = mat('#2b2523', 0.6), suela = mat('#141212', 0.8);
  const pelo = new THREE.MeshStandardMaterial({ map: texPelo('#33271f', '#5f483a', '#130d0a'), roughness: 0.65, side: THREE.DoubleSide }), plata = mat('#c4c8cc', 0.3, { metalness: 0.75 });
  camisa.side = THREE.DoubleSide;
  const { cuerpo, torso, escote } = cuerpoSentado({ piel, remera: sweater, jean: pantalon, zapa, suela, hondo: 0.05, pecho: 0.004, base: 1.124, ribete: 0.0075, cuello: 0.058,
    silueta: [[0.55, 0.172, 0.134], [0.63, 0.172, 0.128], [0.74, 0.178, 0.126], [0.86, 0.191, 0.131], [0.96, 0.2, 0.125], [1.04, 0.19, 0.106], [1.095, 0.142, 0.086], [1.13, 0.08, 0.068], [1.17, 0.06, 0.059]] });
  // Camisa: el frente que asoma en el escote y el cuello doblado con sus dos puntas
  superficie(cuerpo, camisa, (u, v) => { const a = (u * 2 - 1) * 0.75, y0 = escote(a) - 0.004, y1 = Math.max(y0, Math.min(1.15, 1.088 + Math.abs(a) * 0.2)); return torso(a, y0 + (y1 - y0) * v, 0.0022); }, 40, 8);
  for (const s of [-1, 1]) superficie(cuerpo, camisa, (u, v) => {
    const k = s > 0 ? u : 1 - u, a0 = 0.16 + 0.3 * v, a = a0 + k * (PI - a0), punta = Math.max(0, 1 - k / 0.3);
    return torso(s * a, 1.166 - 0.022 * punta - v * (0.027 + 0.033 * punta), 0.006 + 0.009 * Math.sin(v * PI * 0.8));
  }, 40, 10);
  linea(cuerpo, plata, Array.from({ length: 33 }, (_, i) => -1.6 + i / 10).map((a) => torso(a, 1.118 + 0.045 * (1 - Math.exp(-((a / 0.6) ** 2))), 0.002)), 0.0018);
  // Brazos sobre el teclado
  for (const s of [-1, 1]) {
    const hombro = [s * 0.172, 1.035, 0], codo = [s * 0.235, 0.808, 0.1], muneca = [s * 0.115, 0.79, 0.36], puno = codo.map((c, i) => c + (muneca[i] - c) * 0.86);
    bola(cuerpo, sweater, ...hombro, 0.062, 1, 0.98, 1); tubo(cuerpo, sweater, hombro, codo, 0.06, 0.049); bola(cuerpo, sweater, ...codo, 0.0495);
    tubo(cuerpo, sweater, codo, puno, 0.049, 0.035); tubo(cuerpo, camisa, codo, codo.map((c, i) => c + (muneca[i] - c) * 0.89), 0.036, 0.0315); tubo(cuerpo, piel, codo, muneca, 0.036, 0.026);
    mano(cuerpo, piel, muneca, [s * 0.1, 0.787, 0.432], [0, 1, 2, 3].map((i) => [[s * (0.129 - i * 0.018), 0.785, 0.432], [s * (0.124 - i * 0.019), 0.772, 0.492 - Math.abs(i - 1.6) * 0.006]]).concat([[[s * 0.076, 0.785, 0.397], [s * 0.056, 0.774, 0.438]]]));
  }

  const S1 = [[0.0175, -0.029], [0.0265, -0.042], [0.0325, -0.056]];
  const cabeza = crearCabeza({
    perfil: [[0.125, 0, -0.012, -0.012], [0.12, 0.031, 0.026, -0.048], [0.105, 0.0525, 0.055, -0.076], [0.08, 0.0668, 0.0755, -0.094], [0.05, 0.0732, 0.086, -0.101], [0.02, 0.0745, 0.0875, -0.101], [-0.01, 0.0742, 0.0855, -0.096], [-0.04, 0.0718, 0.084, -0.084], [-0.065, 0.0682, 0.083, -0.066], [-0.09, 0.0585, 0.0805, -0.044], [-0.108, 0.0445, 0.077, -0.022], [-0.119, 0.0275, 0.066, 0.004], [-0.124, 0, 0.034, 0.034]],
    relieve: (x, y, ax) => 0.0046 * loma(ax, y, 0.029, 0.0245, 0.021, 0.008) - 0.0102 * loma(ax, y, 0.031, 0.007, 0.0155, 0.0115) + 0.0042 * loma(ax, y, 0.047, -0.022, 0.018, 0.015)
      + 0.0142 * loma(x, y, 0, 0.002, 0.0073, 0.021) + 0.0218 * loma(x, y, 0, -0.027, 0.0115, 0.012) + 0.0098 * loma(ax, y, 0.0135, -0.032, 0.006, 0.0072)
      - 0.0022 * loma(x, y, 0, -0.0475, 0.0055, 0.007) + 0.0055 * loma(x, y, 0, -0.064, 0.031, 0.019)
      + 0.0028 * loma(x, y, 0, -0.0652, 0.0205, 0.0038) - 0.0033 * loma(x, y - 5 * x * x, 0, -0.0718, 0.026, 0.0024) + 0.0044 * loma(x, y, 0, -0.0778, 0.0175, 0.0052) - 0.0045 * loma(x, y, 0, -0.0895, 0.018, 0.0052)
      + 0.0076 * loma(x, y, 0, -0.105, 0.021, 0.0115) - 0.0014 * surco(ax, y, S1, 0.0042),
    tonoPiel: '#dca58a',
    pintarPiel: (q) => {
      mancha(q, 0, 0.07, 0.08, 0.05, '238,190,162', 0.5);
      for (const s of [-1, 1]) {
        const e = (p) => p.map(([x, y]) => [s * x, y]);
        mancha(q, s * 0.046, -0.026, 0.03, 0.026, '208,108,90', 0.24); mancha(q, s * 0.031, 0.008, 0.021, 0.014, '146,88,76', 0.36); mancha(q, s * 0.058, -0.066, 0.024, 0.034, '120,86,74', 0.3);
        curva(q, e(S1), 0.0016, 'rgba(160,92,74,.2)'); curva(q, e([[0.018, -0.005], [0.03, -0.0095], [0.042, -0.006]]), 0.0012, 'rgba(150,84,68,.24)'); curva(q, e([[0.018, 0.018], [0.031, 0.0215], [0.046, 0.015]]), 0.0013, 'rgba(110,62,50,.42)');
      }
      mancha(q, 0, -0.027, 0.017, 0.015, '206,106,88', 0.26); mancha(q, 0, -0.0375, 0.0145, 0.0055, '134,68,56', 0.45); mancha(q, 0, -0.1, 0.045, 0.026, '120,86,74', 0.3); mancha(q, 0, -0.05, 0.028, 0.009, '120,84,72', 0.24); mancha(q, 0, -0.125, 0.07, 0.02, '140,92,76', 0.4);
      // Labios con media sonrisa
      curva(q, [[-0.025, -0.0668], [-0.01, -0.0645], [0, -0.0662], [0.01, -0.0645], [0.025, -0.0668]], 0.0056, 'rgba(192,104,96,.6)'); curva(q, [[-0.022, -0.0735], [0, -0.0785], [0.022, -0.0735]], 0.0076, 'rgba(200,112,104,.62)');
      curva(q, [[-0.0305, -0.0645], [-0.025, -0.068], [-0.011, -0.0708], [0, -0.0718], [0.011, -0.0708], [0.025, -0.068], [0.0305, -0.0645]], 0.0015, 'rgba(98,46,42,.82)');
      // Barba de unos días: bigote, mentón y mandíbula hasta la patilla
      for (let i = 0; i < 9000; i++) {
        const x = (azar() - 0.5) * 0.146, y = 0.0 - azar() * 0.125, ax = Math.abs(x), bigote = y > -0.0605 && y < -0.045 && ax < 0.031, menton = y < -0.087 || (y < -0.082 && ax > 0.024), lado = ax > 0.038 + 0.026 * suave(y, -0.07, -0.02) && y < -0.004;
        if (!(bigote || menton || lado) || (bigote && ax < 0.003)) continue;
        pelito(q, x, y, -PI / 2 + x * 6 + (azar() - 0.5) * 0.8, 0.0012 + azar() * 0.0016, 1, `rgba(52,36,30,${(bigote ? 0.34 : 0.4) * (0.5 + azar() * 0.5)})`);
      }
      for (const [x, y, t] of [[0.003, -0.1035, 0.0014], [0.058, -0.052, 0.0012], [-0.036, -0.034, 0.0008]]) mancha(q, x, y, t, t, '92,52,40', 0.9); // lunares
    },
    iris: ['#4a3324', '#1f1510'], ojo: { y: 0.0065, arriba: 0.37, abajo: 0.27, caida: 0.0, parpado: '#cf967c', sombra: '#b06d57', pestanas: true }, oreja: { y: -0.004, tam: 1.12 },
    cejas: { n: 85, y: (k) => 0.0234 + 0.005 * Math.sin(k * 2.4) - k * 0.002, alto: 0.0062, largo: 0.0085, vuelo: 0.001, r: 0.0008, m: mat('#2c201a', 0.9) },
    pelo, volumen: (d) => 0.0022 + 0.0085 * suave(d.y, 0.42, 0.85),
    hayPelo: (d) => Math.max(
      d.y - (0.69 - 0.03 * Math.exp(-((d.x / 0.3) ** 2)) - 0.35 * Math.max(0, Math.abs(d.x) - 0.5) + 0.008 * Math.sin(d.x * 37)),
      Math.min(d.y + 0.02 + Math.max(0, d.z) * 0.95, 0.38 - d.z), // costados cortos y patillas
      Math.min(d.y + 0.5, -0.18 - d.z)),
    extra: ({ g, punto }) => {
      // Mechones cortos, peinados hacia adelante y apenas levantados en el frente
      for (let i = 0; i < 560; i++) {
        const th = (azar() * 2 - 1) * PI, frente = (Math.cos(th) + 1) / 2, phi = Math.sqrt(azar()) * (0.98 - 0.2 * frente ** 3), a = punto(th, phi, 0.006), n = V(punto(th, phi, 0.016)).sub(V(a)).normalize();
        const l = 0.013 + 0.008 * frente + 0.006 * azar(), dir = new THREE.Vector3((azar() - 0.5) * 0.8 - n.x * 0.25, 0.3 + 0.3 * frente, 0.7 + (azar() - 0.5) * 0.5).addScaledVector(n, 0.35).normalize();
        const en = (k, sube) => [0, 1, 2].map((q) => a[q] + dir.getComponent(q) * l * k + n.getComponent(q) * sube);
        mechon(g, pelo, [en(-0.25, -0.002), en(0.4, 0.003), en(1, 0.0005)], 0.0047, 5, 4);
      }
    },
  });
  return terminar(cuerpo, cabeza, 1.186, { sombraZ: 0.15, baja: 0.08, alcance: 3.8 });
}
