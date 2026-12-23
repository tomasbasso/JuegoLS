import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { M } from './medidas.js';
import { unirMallas } from './unir.js';
import { acomodarAvatar } from './avatar.js';
import { crearCuadra, crearRamo } from './cuadra.js';
import { crearOrden } from './orden.js';
import { crearKala, crearMarron } from './perro.js';
import { crearSenor, crearChica, crearSenora, crearJoven } from './persona.js';

// Números "al azar" repetibles, para que la oficina se vea siempre igual.
let semilla = 7;
const azar = () => ((semilla = (semilla * 16807) % 2147483647) / 2147483647);
const PI = Math.PI;

function lienzo(w, h, dibujar) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  dibujar(c.getContext('2d', { willReadFrequently: true }), w, h); // en memoria: se sube más rápido a la placa
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// Porcelanato con vetas grises y marrones.
const texPiso = () => lienzo(2048, 2048, (g, w) => {
  const n = 3, t = w / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    g.save();
    g.beginPath(); g.rect(i * t, j * t, t, t); g.clip();
    g.fillStyle = `hsl(24 9% ${70 + azar() * 5}%)`;
    g.fillRect(i * t, j * t, t, t);
    g.translate((i + 0.5) * t, (j + 0.5) * t); g.rotate(-0.5 + azar() * 0.5);
    for (let k = 0; k < 34; k++) {
      let x = (azar() - 0.5) * t * 1.5, y = (azar() - 0.5) * t * 1.5;
      g.strokeStyle = azar() > 0.45 ? `rgba(112,94,82,${0.08 + azar() * 0.2})` : `rgba(255,252,248,${0.12 + azar() * 0.2})`;
      g.lineWidth = 1 + azar() * azar() * 24;
      g.lineCap = 'round';
      g.beginPath(); g.moveTo(x, y);
      for (let s = 0; s < 6; s++) { x += 20 + azar() * 55; y += (azar() - 0.5) * 50; g.lineTo(x, y); }
      g.stroke();
    }
    g.restore();
    g.strokeStyle = '#8f857d'; g.lineWidth = 5;
    g.strokeRect(i * t, j * t, t, t);
  }
});

const texMadera = (tono, veta = 'rgba(255,190,140,.06)') => lienzo(256, 1024, (g, w, h) => {
  g.fillStyle = `hsl(${tono})`; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 150; i++) {
    const x = azar() * w, d = azar() * 10 - 5;
    g.strokeStyle = azar() > 0.5 ? 'rgba(0,0,0,.13)' : veta;
    g.lineWidth = 0.5 + azar() * 2.5;
    g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + d, h * 0.3, x - d, h * 0.7, x + d, h); g.stroke();
  }
});

// Estampados de las cajas del mostrador.
const texVaca = () => lienzo(512, 256, (g) => {
  g.fillStyle = '#f2f1ec'; g.fillRect(0, 0, 512, 256); g.fillStyle = '#17171a';
  for (let k = 0; k < 17; k++) {
    const x = (k % 6) * 95 + azar() * 40, y = Math.floor(k / 6) * 95 + azar() * 40;
    g.beginPath();
    for (let i = 0; i <= 10; i++) { const a = (i / 10) * PI * 2, q = 24 + Math.abs(Math.sin(a * 1.5 + k)) * 26; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q * 1.15, y + Math.sin(a) * q); }
    g.lineJoin = 'round'; g.lineWidth = 14; g.strokeStyle = '#17171a'; g.stroke(); g.fill();
  }
});
const texArabesco = () => lienzo(512, 256, (g) => {
  g.fillStyle = '#efeee9'; g.fillRect(0, 0, 512, 256); g.strokeStyle = g.fillStyle = '#17171a';
  for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) {
    g.save(); g.translate(i * 64 + (j % 2) * 32, j * 64);
    for (let k = 0; k < 6; k++) { g.rotate(PI / 3); g.beginPath(); g.ellipse(0, 15, 5, 12, 0, 0, 7); g.fill(); g.lineWidth = 3; g.beginPath(); g.arc(9, 27, 6, 0, 4.6); g.stroke(); }
    g.restore();
  }
});
const texLetras = () => lienzo(512, 256, (g) => {
  g.fillStyle = '#17171a'; g.fillRect(0, 0, 512, 256); g.textAlign = 'center';
  for (let i = 0; i < 130; i++) { g.save(); g.translate(azar() * 512, azar() * 256); g.rotate(azar() * 6); g.fillStyle = `hsl(${azar() * 360} 70% 62%)`; g.font = `700 ${20 + azar() * 26}px Georgia`; g.fillText('ABEKLMRSTXZ'[Math.floor(azar() * 11)], 0, 0); g.restore(); }
});

// Hiladas finas de piedra partida, entre gris y marrón rosado.
const texPiedra = (filas) => lienzo(1024, 1024, (g) => {
  g.fillStyle = '#5b4d49'; g.fillRect(0, 0, 1024, 1024);
  const h = 1024 / filas;
  for (let f = 0; f < filas; f++) for (let x = -azar() * 120; x < 1024;) {
    const w = 50 + azar() * 190;
    g.fillStyle = `hsl(${14 + azar() * 16} ${5 + azar() * 8}% ${36 + azar() * 17}%)`;
    g.fillRect(x + 1, f * h + 1, w - 2, h - 2); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x + 1, f * h + 1, w - 2, 3);
    x += w;
  }
});
const texRevoque = () => lienzo(512, 512, (g) => {
  g.fillStyle = '#8d8a8b'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1500; i++) { g.fillStyle = azar() > 0.5 ? 'rgba(255,255,255,.018)' : 'rgba(30,25,30,.02)'; g.beginPath(); g.ellipse(azar() * 512, azar() * 512, 8 + azar() * 26, 4 + azar() * 12, azar() * 3, 0, 7); g.fill(); }
});

export function crearOficina(imgLogo, avatares = {}) {
  const oficina = new THREE.Group();
  const choques = []; // rectángulos en el piso: {x0,x1,z0,z1}
  const S = M.sala;

  const mat = (color, roughness = 0.8, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
  const conMapa = (map, roughness = 0.8, extra = {}) => new THREE.MeshStandardMaterial({ map, roughness, ...extra });
  const m = {
    roja: mat('#ad1231', 0.85),
    blanca: mat('#e6e1e0', 0.92),
    beige: mat('#dccbb0', 0.92),
    techo: mat('#f6f3f1', 0.95, { emissive: '#f6f0ea', emissiveIntensity: 0.12 }),
    negro: mat('#1b1c1f', 0.45),
    crema: mat('#ebe7d8', 0.5),
    borde: mat('#c8171d', 0.35),
    gris: mat('#4b5058', 0.65),
    metal: mat('#b9bcc0', 0.3, { metalness: 0.9 }),
    blanco: mat('#f1f1ee', 0.5),
    papel: mat('#f4f2ec', 0.9),
    tela: mat('#701229', 0.95),
    persiana: mat('#85857c', 0.95, { side: THREE.DoubleSide }),
    pino: conMapa(texMadera('29 52% 47%', 'rgba(255,220,160,.12)'), 0.55),
    vidrio: mat('#cfdde0', 0.05, { transparent: true, opacity: 0.16, depthWrite: false }),
    hoja: mat('#4c6b3b', 0.8),
    hojaSeca: mat('#8b7440', 0.9),
    flor: mat('#a81f35', 0.8),
    rama: mat('#4d3526', 0.9),
    mimbre: mat('#6d4126', 0.9),
    maceta: mat('#a39d8c', 0.8),
    azul: mat('#1d63b5', 0.55),
    dorado: mat('#d2a94e', 0.3, { metalness: 0.7 }),
    puerta: conMapa(texMadera('14 45% 13%'), 0.4),
    zocalo: mat('#33201a', 0.5),
    pantalla: mat('#0b0d11', 0.15),
    oscuro: mat('#120d0b', 0.9),
    cobre: mat('#d08a70', 0.35, { metalness: 0.35 }),
    vaca: conMapa(texVaca(), 0.7), arabesco: conMapa(texArabesco(), 0.7), letras: conMapa(texLetras(), 0.7),
    amarillo: mat('#e0ac1c', 0.5), verde: mat('#1c7a4c', 0.5), fluo: mat('#d8ee3a', 0.5), celeste: mat('#2f9fd8', 0.45),
    carton: mat('#c9a04c', 0.8), rosa: mat('#dc7fa8', 0.7), piel: mat('#e3b08d', 0.8), violeta: mat('#5b4a9c', 0.7), rojoLogo: mat('#c4122f', 0.5), marino: mat('#23304f', 0.85), barro: mat('#8a4a3a', 0.75),
  };

  // Formulario genérico: renglones, sin datos.
  m.formulario = conMapa(lienzo(420, 594, (g) => {
    g.fillStyle = '#f6f4ef'; g.fillRect(0, 0, 420, 594);
    g.fillStyle = '#3a3a3e'; g.fillRect(30, 30, 110, 16); g.fillStyle = '#b9b7b2';
    for (let b = 0; b < 4; b++) { g.fillStyle = '#77777c'; g.fillRect(30, 85 + b * 125, 360, 9); g.fillStyle = '#c4c2bd'; for (let i = 0; i < 5; i++) g.fillRect(30, 108 + b * 125 + i * 18, 150 + azar() * 200, 6); }
  }), 0.9);

  // ---------- Herramientas ----------
  const poner = (geo, material, x, y, z, padre = oficina) => {
    const o = new THREE.Mesh(geo, material);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    padre.add(o);
    return o;
  };
  const caja = (w, h, d, material, x, y, z, padre, r = 0) =>
    poner(r ? new RoundedBoxGeometry(w, h, d, 3, r) : new THREE.BoxGeometry(w, h, d), material, x, y, z, padre);
  const cil = (r1, r2, h, material, x, y, z, padre, lados = 24) =>
    poner(new THREE.CylinderGeometry(r1, r2, h, lados), material, x, y, z, padre);
  const bola = (r, material, x, y, z, padre) => poner(new THREE.SphereGeometry(r, 12, 9), material, x, y, z, padre);
  const lamina = (w, h, material, x, y, z, padre) => {
    const o = poner(new THREE.PlaneGeometry(w, h), material, x, y, z, padre);
    o.castShadow = false;
    return o;
  };
  const barra = (a, b, r, material, padre, lados = 8) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
    const o = cil(r, r, A.distanceTo(B), material, 0, 0, 0, padre, lados);
    o.position.copy(A).add(B).multiplyScalar(0.5);
    o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
    return o;
  };
  const grupo = (x, y, z, giro = 0, padre = oficina) => {
    const g = new THREE.Group();
    g.position.set(x, y, z); g.rotation.y = giro;
    padre.add(g);
    return g;
  };
  // Grupos apoyados en una pared, con +z hacia adentro de la sala.
  const enFondo = (x, y = 0) => grupo(x, y, S.fondo);
  const enFrente = (x, y = 0) => grupo(x, y, S.frente, PI);
  const enIzq = (z, y = 0) => grupo(S.izq, y, z, PI / 2);
  const enDer = (z, y = 0) => grupo(S.der, y, z, -PI / 2);
  const choque = (x0, x1, z0, z1) => choques.push({ x0, x1, z0, z1 });

  const cargador = new THREE.TextureLoader();
  const imagen = (ruta) => {
    const t = cargador.load(ruta);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  };
  const texLogo = imagen('./marca/logo-blanco.png'); // 1891 x 435

  // ---------- Sala ----------
  const ancho = S.der - S.izq, largo = S.frente - S.fondo, e = 0.15;
  const cx = (S.der + S.izq) / 2, cz = (S.frente + S.fondo) / 2;
  const piso = texPiso();
  piso.wrapS = piso.wrapT = THREE.RepeatWrapping;
  piso.repeat.set(ancho / 1.65, largo / 1.65);
  caja(ancho, 0.1, largo, conMapa(piso, 0.35), cx, -0.05, cz);
  const plano = (o) => { o.castShadow = false; return o; };
  plano(caja(ancho, 0.1, largo, m.techo, cx, S.alto + 0.05, cz));
  plano(caja(e, S.alto, largo, m.blanca, S.izq - e / 2, S.alto / 2, cz));
  plano(caja(e, S.alto, largo, m.blanca, S.der + e / 2, S.alto / 2, cz));
  // Pared roja con una abertura: tramo izquierdo, tramo derecho y dintel.
  const paredConHueco = (z, x0, x1, alto) => {
    plano(caja(x0 - S.izq, S.alto, e, m.roja, (S.izq + x0) / 2, S.alto / 2, z));
    plano(caja(S.der - x1, S.alto, e, m.roja, (x1 + S.der) / 2, S.alto / 2, z));
    plano(caja(x1 - x0, S.alto - alto, e, m.roja, (x0 + x1) / 2, (S.alto + alto) / 2, z));
  };
  const F = M.frente, PF = M.puertaFondo;
  paredConHueco(S.fondo - e / 2, PF.x0, PF.x1, PF.alto);
  paredConHueco(S.frente + e / 2, F.vidrioIzq, F.puertaDer, F.alto);
  // Moldura del techo y zócalos de madera oscura.
  for (const [w, d, x, z] of [[ancho, 0.05, cx, S.fondo + 0.025], [ancho, 0.05, cx, S.frente - 0.025], [0.05, largo, S.izq + 0.025, cz], [0.05, largo, S.der - 0.025, cz]])
    plano(caja(w, 0.05, d, m.techo, x, S.alto - 0.025, z));
  const zocX = (x0, x1, z) => caja(x1 - x0, 0.08, 0.015, m.zocalo, (x0 + x1) / 2, 0.04, z);
  zocX(S.izq, PF.x0 - 0.08, S.fondo + 0.008); zocX(PF.x1 + 0.08, S.der, S.fondo + 0.008);
  zocX(S.izq, F.vidrioIzq, S.frente - 0.008); zocX(F.puertaDer, S.der, S.frente - 0.008);
  for (const x of [S.izq + 0.008, S.der - 0.008]) caja(0.015, 0.08, largo, m.zocalo, x, 0.04, cz);

  // ---------- Puertas de madera ----------
  // Hoja con cuatro varillas metálicas. La bisagra está en x = 0 y la hoja va hacia +x.
  const hojaPuerta = (a, alto, padre) => {
    caja(a, alto, 0.04, m.puerta, a / 2, alto / 2, 0, padre);
    for (let i = 1; i <= 4; i++) caja(a - 0.01, 0.01, 0.046, m.dorado, a / 2, (alto * i) / 5, 0, padre);
    for (const s of [-1, 1]) {
      for (const y of [1.04, 0.93]) cil(0.026, 0.026, 0.01, m.metal, a - 0.08, y, s * 0.024, padre).rotation.x = PI / 2;
      barra([a - 0.08, 1.04, s * 0.02], [a - 0.08, 1.04, s * 0.065], 0.011, m.metal, padre);
      barra([a - 0.08, 1.04, s * 0.065], [a - 0.21, 1.04, s * 0.065], 0.01, m.metal, padre);
    }
  };
  const marco = (a, alto, padre, madera = m.puerta) => {
    for (const s of [-1, 1]) caja(0.08, alto + 0.08, 0.06, madera, s * (a / 2 + 0.04), (alto + 0.08) / 2, 0.02, padre);
    caja(a, 0.08, 0.06, madera, 0, alto + 0.04, 0.02, padre);
  };
  {
    const { z0, z1, alto } = M.puertaCerca, a = z1 - z0;
    const p = enDer((z0 + z1) / 2);
    marco(a, alto, p);
    hojaPuerta(a, alto, grupo(-a / 2, 0, 0.012, 0, p));
  }
  { // Al lado del reloj, con marco de madera más clara.
    const { z0, z1, alto } = M.puertaReloj, a = z1 - z0;
    const p = enDer((z0 + z1) / 2);
    marco(a, alto, p, conMapa(texMadera('22 48% 27%'), 0.5));
    hojaPuerta(a, alto, grupo(-a / 2, 0, 0.012, 0, p));
  }
  { // La del fondo.
    const a = PF.x1 - PF.x0, p = enFondo((PF.x0 + PF.x1) / 2);
    marco(a, PF.alto, p);
    hojaPuerta(a, PF.alto, grupo(-a / 2, 0, 0.012, 0, p));
  }

  // ---------- Pared del fondo ----------
  { // Letras corpóreas: el logo oficial con una segunda capa atrás que hace de canto.
    const w = 1.78, h = (w * 435) / 1891;
    const g = enFondo(-1.83, 2.13);
    lamina(w, h, conMapa(texLogo, 0.7, { transparent: true }), 0, 0, 0.024, g);
    for (let i = 1; i <= 3; i++) lamina(w, h, conMapa(texLogo, 0.8, { transparent: true, color: '#b9b0b0' }), 0, 0, 0.024 - i * 0.005, g);
  }
  const llave = (g) => {
    caja(0.075, 0.12, 0.012, m.blanco, 0, 0, 0.006, g, 0.004);
    caja(0.04, 0.06, 0.016, m.papel, 0, 0, 0.007, g);
  };
  for (const x of [-3.55, -3.43]) llave(enFondo(x, 1.22));
  for (const x of [-2.42, -2.25, -2.08, -0.68, -0.44, 0.16]) { const g = enFondo(x, 0.42); g.rotation.z = PI / 2; llave(g); }

  { // Mesa alta con el árbol de listones.
    const { x, z, ancho: w, prof, alto } = M.mesaArbol;
    caja(w + 0.08, 0.035, prof + 0.04, m.pino, x, alto - 0.018, z);
    caja(w - 0.04, 0.08, 0.025, m.pino, x, alto - 0.08, z + prof / 2 - 0.03);
    for (const s of [-1, 1]) {
      caja(0.04, alto - 0.035, prof - 0.03, m.pino, x + s * (w / 2 - 0.03), (alto - 0.035) / 2, z);
      caja(0.07, 0.12, prof, m.pino, x + s * (w / 2 - 0.03), 0.06, z);
    }
    choque(x - w / 2 - 0.04, S.der, S.fondo, z + prof / 2 + 0.02);

    const a = grupo(x - 0.24, alto, z);
    const alt = 0.88, b = 0.33;
    for (const s of [-1, 1]) {
      // Tres tramos escalonados por lado, como las ramas de un pino.
      let y0 = 0, x0 = b;
      for (const [y1, x1, salto] of [[0.3, 0.21, 0.035], [0.58, 0.115, 0.03], [alt, 0, 0]]) {
        barra([s * x0, y0, 0], [s * x1, y1, 0], 0.013, m.pino, a, 6);
        if (salto) barra([s * x1, y1, 0], [s * (x1 + salto), y1, 0], 0.012, m.pino, a, 6);
        y0 = y1; x0 = x1 + salto;
      }
    }
    caja(b * 2, 0.022, 0.05, m.pino, 0, 0.011, 0, a);
    const lucecita = mat('#fff1d6', 0.4, { emissive: '#ffe0a6', emissiveIntensity: 1.4 });
    const bolas = [m.dorado, m.negro, mat('#cfc7b8', 0.25, { metalness: 0.6 })];
    for (let f = 0; f < 7; f++) {
      const y = 0.09 + f * 0.105, r = b * (1 - y / alt) * 0.95;
      let previo = null;
      for (let i = 0; i <= 8; i++) {
        const t = i / 8, p = [-r + 2 * r * t, y - Math.sin(t * PI) * 0.035 + t * 0.03, 0.012];
        if (previo) barra(previo, p, 0.0015, m.pino, a, 4).castShadow = false;
        if (i % 2) bola(0.008, lucecita, ...p, a).castShadow = false;
        previo = p;
      }
      if (f < 6) bola(0.021 + azar() * 0.008, bolas[f % 3], (azar() - 0.5) * r * 1.2, y - 0.05, 0.02, a);
      if (f < 4) bola(0.02, bolas[(f + 1) % 3], (f % 2 ? 0.55 : -0.55) * r, y - 0.045, 0.02, a);
    }
    // Duende de tela, almanaque de adviento, macetas y portarretrato.
    const d = grupo(x + 0.06, alto, z + 0.1);
    const verde = m.verde, piel = m.piel;
    cil(0.02, 0.035, 0.1, verde, 0, 0.06, 0, d); bola(0.028, piel, 0, 0.135, 0, d);
    cil(0.001, 0.03, 0.06, m.flor, 0, 0.175, 0, d);
    for (const s of [-1, 1]) barra([s * 0.015, 0.02, 0.02], [-0.1, 0.012, 0.06 + s * 0.02], 0.009, s > 0 ? m.flor : m.blanco, d);
    caja(0.09, 0.06, 0.05, m.flor, x - 0.24, alto + 0.03, z + 0.1);
    bola(0.032, m.blanco, x - 0.24, alto + 0.09, z + 0.1);
    cil(0.05, 0.04, 0.08, m.blanco, x + 0.2, alto + 0.04, z);
    for (let i = 0; i < 9; i++) bola(0.024, i % 3 ? m.hoja : m.flor, x + 0.2 + (azar() - 0.5) * 0.1, alto + 0.1 + azar() * 0.04, z + (azar() - 0.5) * 0.08);
    cil(0.045, 0.035, 0.07, m.flor, x + 0.34, alto + 0.035, z + 0.05);
    for (let i = 0; i < 4; i++) cil(0.004, 0.075 - i * 0.014, 0.09, m.hoja, x + 0.34, alto + 0.11 + i * 0.05, z + 0.05, undefined, 9);
    const c = grupo(x + 0.5, alto, z + 0.05, -0.15);
    caja(0.23, 0.19, 0.018, m.pino, 0, 0.095, 0, c); caja(0.185, 0.145, 0.004, m.papel, 0, 0.095, 0.009, c);
  }

  const bandejas = (x, y, z, n, padre) => {
    for (let i = 0; i < n; i++) {
      caja(0.34, 0.01, 0.26, m.negro, x, y + 0.02 + i * 0.075, z, padre);
      for (const s of [-1, 1]) caja(0.008, 0.035, 0.26, m.negro, x + s * 0.166, y + 0.035 + i * 0.075, z, padre);
      caja(0.27, 0.022 + azar() * 0.012, 0.21, m.papel, x, y + 0.04 + i * 0.075, z, padre).rotation.y = (azar() - 0.5) * 0.2;
    }
    for (const sz of [-1, 1]) {
      const alto = y + n * 0.075 + 0.07, pz = z + sz * 0.135;
      const p = [[-0.13, y], [-0.09, alto - 0.03], [-0.05, alto], [0.05, alto], [0.09, alto - 0.03], [0.13, y]];
      for (let i = 1; i < p.length; i++) barra([x + p[i - 1][0], p[i - 1][1], pz], [x + p[i][0], p[i][1], pz], 0.006, m.negro, padre, 6);
    }
  };
  { // Mesita rodante, papelero y computadora sobre su caja de madera
    const x = -1.05, z = S.fondo + 0.23;
    for (const y of [0.12, 0.4, 0.64]) caja(0.44, 0.022, 0.36, m.pino, x, y, z);
    for (const s of [-1, 1]) caja(0.022, 0.6, 0.38, m.pino, x + s * 0.22, 0.36, z);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) bola(0.028, m.negro, x + sx * 0.18, 0.028, z + sz * 0.13);
    for (let i = 0; i < 4; i++) caja(0.26, 0.018, 0.22, i % 2 ? m.papel : [m.flor, m.negro][i / 2], x, 0.42 + i * 0.02, z + 0.02).rotation.y = (azar() - 0.5) * 0.3;
    bandejas(x, 0.655, z, 3);
    choque(x - 0.23, x + 0.23, S.fondo, z + 0.19);
    cil(0.13, 0.1, 0.3, mat('#1b1c1f', 0.6, { side: THREE.DoubleSide }), -0.68, 0.15, S.fondo + 0.2);
    cil(0.115, 0.115, 0.005, m.gris, -0.68, 0.303, S.fondo + 0.2);
    choque(-0.82, -0.55, S.fondo, S.fondo + 0.33);

    const pc = grupo(-1.62, 0, S.fondo + 0.26, PI / 2); // el frente mira hacia la mesita
    caja(0.34, 0.2, 0.44, m.carton, 0, 0.1, 0, pc); caja(0.09, 0.02, 0.004, m.negro, 0, 0.14, 0.221, pc);
    caja(0.19, 0.42, 0.42, m.negro, 0, 0.41, 0, pc, 0.008);
    for (const s of [-1, 1]) caja(0.012, 0.42, 0.01, m.metal, s * 0.088, 0.41, 0.213, pc);
    for (const y of [0.56, 0.52]) caja(0.15, 0.03, 0.006, m.gris, 0, y, 0.212, pc);
    cil(0.014, 0.014, 0.006, m.metal, 0, 0.36, 0.213, pc).rotation.x = PI / 2;
    caja(0.17, 0.03, 0.12, m.negro, 0, 0.635, -0.08, pc, 0.006); barra([0.07, 0.64, -0.12], [0.07, 0.83, -0.12], 0.005, m.negro, pc);
    choque(-1.86, -1.4, S.fondo, S.fondo + 0.44);
  }

  // ---------- Pared del reloj ----------
  const reloj = enDer(-4.35, 2.1);
  const agujas = {};
  {
    const aro = cil(0.17, 0.17, 0.05, m.cobre, 0, 0, 0.025, reloj, 56); aro.rotation.x = PI / 2;
    const cara = poner(new THREE.CircleGeometry(0.155, 56), conMapa(lienzo(512, 512, (g) => {
      g.fillStyle = '#f3f3f1'; g.fillRect(0, 0, 512, 512);
      g.fillStyle = '#1b1c1f'; g.font = '700 58px Sora, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (let i = 1; i <= 12; i++) { const a = (i * PI) / 6; g.fillText(i, 256 + Math.sin(a) * 185, 260 - Math.cos(a) * 185); }
      for (let i = 0; i < 60; i++) { const a = (i * PI) / 30; g.beginPath(); g.arc(256 + Math.sin(a) * 236, 256 - Math.cos(a) * 236, i % 5 ? 2.5 : 5, 0, 7); g.fill(); }
    }), 0.5), 0, 0, 0.0505, reloj);
    cara.castShadow = false;
    for (const [n, l, w, z] of [['hora', 0.08, 0.009, 0.056], ['minuto', 0.12, 0.006, 0.06]]) {
      const g = grupo(0, 0, z, 0, reloj);
      const o = caja(w, l, 0.002, m.cobre, 0, l / 2 - 0.012, 0, g);
      o.castShadow = false; o.userData.suelto = true;
      agujas[n] = g;
    }
  }
  // El reloj marca la hora real.
  const ponerHora = (d = new Date()) => {
    agujas.minuto.rotation.z = -(d.getMinutes() * PI) / 30;
    agujas.hora.rotation.z = -((d.getHours() % 12) + d.getMinutes() / 60) * (PI / 6);
  };
  ponerHora();

  { // Camita de la perra marrón. No choca: se pasa por arriba.
    const g = grupo(M.camita.x, 0, M.camita.z, 0.12), felpa = mat('#b59a78', 1), lona = mat('#a8392c', 0.9);
    const aro = (R, t, y, material, ex) => { const o = poner(new THREE.TorusGeometry(R, t, 14, 40), material, 0, y, 0, g); o.rotation.x = PI / 2; o.scale.set(1.25, 0.95, ex); return o; };
    aro(0.22, 0.062, 0.075, lona, 1.25); aro(0.215, 0.05, 0.115, felpa, 1);
    const base = cil(0.21, 0.21, 0.05, felpa, 0, 0.045, 0, g, 36); base.scale.set(1.25, 1, 0.95);
    for (let i = 0; i < 5; i++) { const o = bola(0.075, felpa, -0.17 + i * 0.085, 0.068, 0, g); o.scale.set(0.62, 0.36, 2.1 - Math.abs(i - 2) * 0.35); }
  }
  // Cables de los enchufes a la computadora y al escritorio.
  for (const [x0, x1, z1, y1, panza] of [[-2.42, -1.86, S.fondo + 0.3, 0.42, 0.3], [-2.25, -1.86, S.fondo + 0.22, 0.55, 0.22], [-2.08, -1.86, S.fondo + 0.38, 0.36, 0.35]]) {
    const z0 = S.fondo + 0.03, curva = new THREE.CatmullRomCurve3([[x0, 0.42, z0], [x0 + 0.03, 0.12, z0 + 0.06], [x0 + 0.08, 0.008, z0 + panza * 0.6], [(x0 + x1) / 2 + 0.05, 0.008, z0 + panza], [x1 - 0.07, 0.03, z1 + 0.05], [x1, y1, z1]].map((q) => new THREE.Vector3(...q)));
    poner(new THREE.TubeGeometry(curva, 40, 0.0045, 6), m.negro, 0, 0, 0); caja(0.03, 0.03, 0.045, m.negro, x0, 0.42, S.fondo + 0.03);
  }

  // ---------- Mostrador ----------
  {
    const { x0, x1, z, prof, alto } = M.mostrador, w = x1 - x0, x = (x0 + x1) / 2;
    caja(w - 0.06, alto - 0.04, 0.025, m.gris, x, (alto - 0.04) / 2, z - 0.05);
    for (const lx of [x0 + 0.02, x1 - 0.02]) caja(0.035, alto - 0.04, prof - 0.06, m.gris, lx, (alto - 0.04) / 2, z - prof / 2);
    { // Estantes de atrás. Local: +z hacia quien atiende, -x hacia la pared del reloj.
      const g = grupo(x, 0, z - prof, PI), oscuro = m.negro;
      const E1 = 0.63, E2 = 0.2;
      for (const y of [E1, E2]) { caja(w - 0.1, 0.022, 0.46, m.crema, 0, y - 0.011, -0.29, g); caja(w - 0.1, 0.022, 0.004, m.pino, 0, y - 0.011, -0.058, g); }
      const abierta = (cx, y, cz, a, h, d, material, papel) => {
        for (const s of [-1, 1]) { caja(a, h, 0.008, material, cx, y + h / 2, cz + s * d / 2, g); caja(0.008, h, d, material, cx + s * a / 2, y + h / 2, cz, g); }
        caja(a - 0.01, 0.01, d - 0.01, m.carton, cx, y + 0.012, cz, g);
        if (papel) for (let i = 0; i < 4; i++) { const o = caja(a * 0.75, 0.003, d * 0.8, m.papel, cx, y + h * 0.7 + i * 0.012, cz, g); o.rotation.set((azar() - 0.5) * 0.3, (azar() - 0.5) * 0.4, 0); }
        caja(0.09, 0.03, 0.012, m.celeste, cx, y + h * 0.55, cz + d / 2 + 0.008, g, 0.005);
      };
      // Estante de arriba
      caja(0.34, 0.03, 0.26, m.azul, -0.52, E1 + 0.015, -0.24, g); caja(0.33, 0.014, 0.24, m.amarillo, -0.56, E1 + 0.04, -0.22, g).rotation.y = 0.08;
      caja(0.24, 0.07, 0.09, m.papel, -0.42, E1 + 0.035, -0.45, g); caja(0.13, 0.05, 0.08, m.gris, -0.38, E1 + 0.095, -0.45, g);
      abierta(-0.2, E1, -0.25, 0.22, 0.1, 0.18, m.letras, false);
      const rollo = poner(new THREE.TorusGeometry(0.035, 0.018, 10, 24), m.papel, -0.24, E1 + 0.11, -0.25, g); rollo.rotation.x = 1.2;
      for (const [px, c] of [[0.0, m.marino], [0.12, m.amarillo]]) { // portacintas
        caja(0.055, 0.035, 0.2, c, px, E1 + 0.018, -0.19, g, 0.008); caja(0.05, 0.08, 0.09, c, px, E1 + 0.06, -0.24, g, 0.02);
        const t = poner(new THREE.TorusGeometry(0.03, 0.012, 10, 24), m.carton, px, E1 + 0.115, -0.23, g); t.rotation.y = PI / 2;
      }
      [[0.0, '#6a3f8f'], [0.1, '#1f3f9c'], [0.22, '#8f1530'], [0.33, '#c9ccd0']].forEach(([px, c], i) => { // aerosoles, sin marca
        cil(0.03, 0.03, 0.17 + (i % 2) * 0.03, mat(c, 0.3), px, E1 + 0.09 + (i % 2) * 0.015, -0.43, g); cil(0.022, 0.028, 0.05, i === 1 ? m.negro : m.dorado, px, E1 + 0.2 + (i % 2) * 0.03, -0.43, g);
      });
      caja(0.14, 0.018, 0.12, m.pino, 0.28, E1 + 0.009, -0.2, g); caja(0.11, 0.035, 0.07, m.gris, 0.28, E1 + 0.036, -0.2, g, 0.008); // perforadora
      barra([0.24, E1 + 0.05, -0.23], [0.24, E1 + 0.14, -0.27], 0.008, m.gris, g); barra([0.32, E1 + 0.05, -0.23], [0.32, E1 + 0.14, -0.27], 0.008, m.gris, g); barra([0.24, E1 + 0.14, -0.27], [0.32, E1 + 0.14, -0.27], 0.012, m.gris, g);
      abierta(0.5, E1, -0.24, 0.25, 0.16, 0.36, m.vaca, false); abierta(0.76, E1, -0.24, 0.24, 0.16, 0.36, m.arabesco, true);
      // Estante de abajo
      caja(0.3, 0.2, 0.34, m.arabesco, -0.6, E2 + 0.1, -0.26, g); caja(0.24, 0.13, 0.3, oscuro, -0.29, E2 + 0.065, -0.26, g);
      for (let i = 0; i < 3; i++) caja(0.242, 0.008, 0.302, m.crema, -0.29, E2 + 0.07 + i * 0.022, -0.26, g);
      caja(0.4, 0.14, 0.32, m.vaca, 0.1, E2 + 0.07, -0.25, g); caja(0.48, 0.02, 0.36, oscuro, 0.08, E2 + 0.15, -0.24, g); caja(0.4, 0.01, 0.31, m.crema, 0.11, E2 + 0.163, -0.23, g); // guillotina
      barra([-0.14, E2 + 0.2, -0.39], [0.3, E2 + 0.2, -0.39], 0.012, m.metal, g);
      abierta(0.62, E2, -0.24, 0.42, 0.17, 0.36, m.vaca, true);
      // Lista de papeles para reclamos
      lamina(0.13, 0.19, conMapa(lienzo(390, 570, (c) => {
        c.fillStyle = '#f7f4f0'; c.fillRect(0, 0, 390, 570); c.fillStyle = '#2c2c30'; c.font = '700 30px Sora, sans-serif'; c.fillText('Para reclamos:', 28, 65);
        c.font = '400 27px Sora, sans-serif'; ['Foto carnet', 'Tarjeta del vehículo', 'Foto DNI', 'Certificado', 'Presupuesto', 'Denuncia'].forEach((t, i) => c.fillText(t, 28, 150 + i * 58));
        c.fillStyle = '#b3122e'; c.font = '700 28px Sora, sans-serif'; c.fillText('Fotos vehículo', 28, 510);
      }), 0.8), -w / 2 + 0.075, 0.93, 0.004, g);
    }
    caja(w + 0.04, 0.04, prof, m.crema, x, alto - 0.02, z - prof / 2, undefined, 0.005);
    choque(x0, S.der, z - prof, z);

    // Certificado de productor: título legible, sin datos ni QR reales.
    const cert = lamina(0.4, 0.3, conMapa(lienzo(800, 600, (g) => {
      g.fillStyle = '#eceae5'; g.fillRect(0, 0, 800, 600);
      g.strokeStyle = '#bdb9b1'; g.lineWidth = 3; g.strokeRect(45, 45, 710, 510);
      g.fillStyle = '#55565a'; g.font = '700 50px Sora, sans-serif';
      g.fillText('Productor Asesor', 85, 135); g.fillText('de Seguros', 85, 195);
      g.fillStyle = '#b4b0a8'; for (let i = 0; i < 6; i++) g.fillRect(85, 255 + i * 42, 260 + ((i * 61) % 90), 13);
      g.fillStyle = '#8d8a84'; for (let i = 0; i < 13; i++) for (let j = 0; j < 13; j++) if (azar() > 0.5) g.fillRect(500 + i * 17, 270 + j * 17, 17, 17);
    }), 0.6), x1 - 0.22, alto - 0.19, z + 0.004);
    cert.rotation.z = -0.03;

    const hoja = caja(0.21, 0.003, 0.297, m.formulario, 0.17, alto + 0.002, z - 0.115); hoja.rotation.y = PI / 2 + 0.05;
    for (let i = 0; i < 6; i++) caja(0.2, 0.003, 0.29, m.papel, -0.72, alto + 0.003 + i * 0.004, z - 0.34).rotation.y = 1.5 + (azar() - 0.5) * 0.12;
    caja(0.2, 0.03, 0.13, mat('#63b3a6', 0.3), -0.2, alto + 0.016, z - 0.11, undefined, 0.012).rotation.y = 0.12; // adelante: atrás Mario ordena las pólizas
    // Adorno calado "En estas fiestas deseamos paz y felicidad".
    const cartel = conMapa(lienzo(1024, 900, (g) => {
      g.fillStyle = '#a9adb1'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      ['EN', 'ESTAS', 'FIESTAS', 'DESEAMOS', 'PAZ Y FELICIDAD'].forEach((t, i) => {
        const largoMax = [190, 370, 550, 740, 960][i];
        g.font = '900 150px Georgia, serif';
        g.save(); g.translate(512, 330 + i * 122); g.scale(largoMax / g.measureText(t).width, 1); g.fillText(t, 0, 0); g.restore();
      });
      g.fillRect(20, 815, 984, 40);
      g.fillStyle = '#e6d2a4'; g.beginPath();
      for (let i = 0; i < 10; i++) { const r = i % 2 ? 42 : 100, a = -PI / 2 + (i * PI) / 5; g.lineTo(512 + Math.cos(a) * r, 115 + Math.sin(a) * r); }
      g.fill();
    }), 0.4, { alphaTest: 0.5, side: THREE.DoubleSide });
    const ad = grupo(0.55, alto, z - 0.24, 0.12);
    for (let i = 0; i < 4; i++) lamina(0.42, 0.37, cartel, 0, 0.17, i * 0.003, ad).castShadow = i === 0;
    caja(0.4, 0.008, 0.09, m.metal, 0, 0.004, 0, ad);

    const p = grupo(0.84, alto, z - 0.38);
    // Maceta cuadrada de cemento con florcitas pintadas.
    cil(0.075, 0.075, 0.015, m.negro, 0, 0.0075, 0, p); caja(0.19, 0.115, 0.15, m.maceta, 0, 0.072, 0, p, 0.03); caja(0.15, 0.01, 0.11, m.rama, 0, 0.128, 0, p);
    [m.celeste, m.rosa, m.amarillo, m.violeta].forEach((c, k) => { for (const s of [1, -1]) for (let i = 0; i < 5; i++) { const a = (i * PI * 2) / 5, q = bola(0.008, c, -0.06 + k * 0.04 + Math.cos(a) * 0.011, 0.055 + (k % 2) * 0.035 + Math.sin(a) * 0.011, s * 0.0745, p); q.scale.z = 0.2; q.castShadow = false; } });
    barra([0, 0.12, 0], [0.01, 0.27, 0], 0.013, m.rama, p);
    for (const [dx, h, dz] of [[0, 0.33, 0], [-0.06, 0.2, 0.03], [0.05, 0.17, -0.03]]) {
      barra([dx * 0.3, 0.12, dz * 0.3], [dx, 0.12 + h, dz], 0.004, m.hoja, p, 6);
      for (let i = 0; i < h * 60; i++) {
        const t = i / (h * 60), s = i % 2 ? 1 : -1;
        const q = bola(0.014, m.hoja, dx * (0.3 + 0.7 * t) + s * 0.014, 0.13 + h * t, dz * (0.3 + 0.7 * t) + (i % 3 - 1) * 0.009, p);
        q.scale.y = 0.55;
      }
    }
  }

  // ---------- Sillas ----------
  // Respaldo con las esquinas bien redondeadas, centrado en el origen.
  const respaldo = (w, h, d, radio, material, padre) => {
    const f = new THREE.Shape(), a = w / 2, b = h / 2, q = radio;
    f.moveTo(-a + q, -b); f.lineTo(a - q, -b); f.quadraticCurveTo(a, -b, a, -b + q); f.lineTo(a, b - q); f.quadraticCurveTo(a, b, a - q, b);
    f.lineTo(-a + q, b); f.quadraticCurveTo(-a, b, -a, b - q); f.lineTo(-a, -b + q); f.quadraticCurveTo(-a, -b, -a + q, -b);
    const g = new THREE.ExtrudeGeometry(f, { depth: d - 0.02, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 3, curveSegments: 10 });
    g.translate(0, 0, -(d - 0.02) / 2);
    return poner(g, material, 0, 0, 0, padre);
  };
  const sillaRuedas = (x, z, giro) => {
    const s = grupo(x, 0, z, giro);
    caja(0.48, 0.08, 0.46, m.tela, 0, 0.48, 0, s, 0.035);
    const r = respaldo(0.46, 0.5, 0.08, 0.17, m.tela, s); r.position.set(0, 0.86, 0.23); r.rotation.x = 0.12;
    caja(0.06, 0.36, 0.025, m.negro, 0, 0.6, 0.27, s);
    cil(0.028, 0.028, 0.34, m.negro, 0, 0.27, 0, s);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * PI * 2, px = Math.cos(a) * 0.27, pz = Math.sin(a) * 0.27;
      barra([0, 0.12, 0], [px, 0.075, pz], 0.017, m.negro, s);
      bola(0.032, m.negro, px, 0.032, pz, s);
    }
    choque(x - 0.25, x + 0.25, z - 0.25, z + 0.25);
    return s;
  };
  const sillaVisita = (x, z, giro) => {
    const s = grupo(x, 0, z, giro);
    caja(0.47, 0.065, 0.45, m.tela, 0, 0.455, 0, s, 0.03);
    const r = grupo(0, 0.77, 0.235, 0, s); r.rotation.x = 0.14;
    respaldo(0.44, 0.36, 0.045, 0.1, m.tela, r).position.z = -0.015;
    respaldo(0.45, 0.37, 0.03, 0.1, m.negro, r).position.z = 0.016;
    for (let i = -1; i <= 1; i++) caja(0.24 - Math.abs(i) * 0.03, 0.006, 0.004, m.gris, 0, i * 0.03, 0.032, r);
    for (const l of [-1, 1]) {
      barra([l * 0.245, 0, -0.2], [l * 0.245, 0.45, -0.2], 0.013, m.negro, s);
      barra([l * 0.245, 0, 0.24], [l * 0.245, 0.68, 0.235], 0.013, m.negro, s);
      barra([l * 0.245, 0.42, -0.2], [l * 0.245, 0.42, 0.24], 0.012, m.negro, s);
    }
    barra([-0.245, 0.4, -0.2], [0.245, 0.4, -0.2], 0.011, m.negro, s);
    choque(x - 0.24, x + 0.24, z - 0.24, z + 0.24);
    return s;
  };

  // ---------- Escritorios curvos con borde rojo ----------
  // El frente mira a +z local, con el borde en z = 0. La persona se sienta en -z.
  const Y = 0.75;
  const tapa = (puntos, material, padre, y = Y) => {
    const f = new THREE.Shape(); puntos(f);
    const geo = new THREE.ExtrudeGeometry(f, { depth: 0.03, bevelEnabled: false, curveSegments: 20 });
    geo.rotateX(PI / 2); // y de la forma pasa a ser z
    return poner(geo, material, 0, y, 0, padre);
  };
  const escritorio = (g, w, ala, lado = -1) => { // lado: de qué punta sale el ala (-1 izquierda, 1 derecha)
    const h = w / 2, k = lado;
    tapa((f) => { f.moveTo(-h, -0.13); f.lineTo(h, -0.13); f.lineTo(h, 0); f.quadraticCurveTo(0, 0.17, -h, 0); f.closePath(); }, m.borde, g);
    tapa((f) => {
      f.moveTo(k * h, -0.13); f.lineTo(k * h, -0.72 - ala); f.lineTo(k * (h - 0.62), -0.72 - ala);
      f.bezierCurveTo(k * (h - 0.62), -0.85, k * (h - 0.68), -0.68, k * (h - 1.05), -0.68);
      f.lineTo(-k * h, -0.72); f.lineTo(-k * h, -0.13); f.closePath();
    }, m.crema, g);
    caja(w - 0.1, 0.42, 0.02, m.gris, 0, Y - 0.24, -0.14, g);
    for (const s of [-1, 1]) caja(0.03, Y - 0.03, 0.54, m.gris, s * (h - 0.05), (Y - 0.03) / 2, -0.4, g);
    // Cajonera debajo del ala, con el frente hacia quien se sienta.
    const c = grupo(k * (h - 0.31), 0, -0.72 - ala + 0.27, -k * PI / 2, g); // +z local = frente del cajón
    for (const s of [-1, 1]) caja(0.02, Y - 0.03, 0.52, m.gris, s * 0.24, (Y - 0.03) / 2, 0, c);
    caja(0.46, Y - 0.03, 0.02, m.gris, 0, (Y - 0.03) / 2, -0.25, c); caja(0.46, 0.02, 0.5, m.gris, 0, 0.05, 0, c);
    caja(0.49, 0.18, 0.02, m.crema, 0, Y - 0.13, 0.265, c, 0.003); caja(0.46, 0.17, 0.48, m.gris, 0, Y - 0.13, 0, c);
    barra([-0.06, Y - 0.12, 0.29], [0.06, Y - 0.12, 0.29], 0.006, m.metal, c); cil(0.01, 0.01, 0.01, m.metal, 0.19, Y - 0.1, 0.278, c).rotation.x = PI / 2;
    return c;
  };
  const carpeta = (c, x, material, giro) => { // bibliorato
    const o = grupo(x, 0.06, 0.08, 0, c); o.rotation.z = giro;
    caja(0.07, 0.32, 0.27, material, 0, 0.16, 0, o, 0.004); caja(0.045, 0.14, 0.002, m.papel, 0, 0.21, 0.136, o);
    cil(0.012, 0.012, 0.003, m.negro, 0, 0.07, 0.136, o).rotation.x = PI / 2;
  };
  const birome = (g, x, z, giro, material, r = 0.004, l = 0.14) => { const o = grupo(x, Y + r, z, giro, g); barra([-l / 2, 0, 0], [l / 2, 0, 0], r, material, o); if (r > 0.006) barra([l / 2, 0, 0], [l / 2 + 0.02, 0, 0], r * 0.6, m.negro, o); };
  const monitor = (g, x, y, z, giro, w) => {
    const o = grupo(x, y, z, giro, g), h = w * 0.58; // la pantalla mira a +z
    caja(w, h, 0.028, m.negro, 0, 0.13 + h / 2, 0, o, 0.008);
    lamina(w - 0.025, h - 0.03, m.pantalla, 0, 0.133 + h / 2, 0.0146, o);
    caja(w * 0.6, h * 0.55, 0.03, m.gris, 0, 0.13 + h / 2, -0.022, o, 0.012);
    caja(0.055, 0.13 + h * 0.4, 0.025, m.negro, 0, (0.13 + h * 0.4) / 2, -0.045, o);
    caja(0.25, 0.012, 0.19, m.negro, 0, 0.006, -0.03, o, 0.005);
  };
  const texTeclas = (fondo, tecla) => lienzo(512, 160, (g) => {
    g.fillStyle = fondo; g.fillRect(0, 0, 512, 160); g.fillStyle = tecla;
    for (let f = 0; f < 5; f++) for (let c = 0; c < 16; c++) if (!(f === 4 && c > 4 && c < 10)) g.fillRect(8 + c * 31.3, 8 + f * 30, 27, 25);
    g.fillRect(8 + 5 * 31.3, 128, 5 * 31.3 - 5, 25);
  });
  const teclas = { negro: conMapa(texTeclas('#0e0f11', '#2b2d31'), 0.6), blanco: conMapa(texTeclas('#d9dadb', '#f8f8f7'), 0.6), laptop: conMapa(texTeclas('#aeb1b5', '#17181a'), 0.6) };
  const acostada = (w, d, material, x, y, z, padre) => { const o = lamina(w, d, material, x, y, z, padre); o.rotation.x = -PI / 2; return o; };
  const teclado = (g, x, z, giro, tipo, w = 0.42) => { // las teclas miran a -z, donde está quien escribe
    const o = grupo(x, Y, z, giro + PI, g);
    caja(w, 0.018, 0.135, m[tipo], 0, 0.009, 0, o, 0.006); acostada(w - 0.02, 0.118, teclas[tipo], 0, 0.0186, 0, o);
  };
  const raton = (g, x, z, material) => { bola(0.032, material, x, Y + 0.01, z, g).scale.set(0.85, 0.6, 1.4); };
  const laptop = (g, x, z, giro, material, abierta) => {
    const o = grupo(x, Y, z, giro, g);
    caja(0.33, 0.016, 0.23, material, 0, 0.008, 0, o, 0.005);
    if (!abierta) return;
    const tq = acostada(0.29, 0.1, teclas.laptop, 0, 0.0165, 0.045, o); tq.rotation.z = PI;
    acostada(0.11, 0.07, m.blanco, 0, 0.0165, -0.065, o);
    const t = grupo(0, 0.014, 0.115, 0, o); t.rotation.x = 0.3;
    caja(0.33, 0.22, 0.008, material, 0, 0.11, 0, t, 0.003);
    lamina(0.31, 0.2, m.pantalla, 0, 0.11, -0.005, t).rotation.y = PI;
  };
  const papeles = (g, x, z, giro, n = 1, material = m.papel) => { caja(0.21, 0.003 * n, 0.297, material, x, Y + 0.0015 * n, z, g).rotation.y = giro; };
  const texAlmanaque = (anio) => lienzo(800, 400, (g) => {
    const rojo = anio === 2027;
    g.fillStyle = '#f7f5f1'; g.fillRect(0, 0, 800, 400);
    if (rojo) { g.fillStyle = '#c4122f'; g.fillRect(0, 0, 270, 400); g.fillStyle = 'rgba(255,70,90,.35)'; for (let i = 0; i < 9; i++) g.fillRect((i * 83) % 250, (i * 131) % 380, 50, 22); }
    else { g.fillStyle = '#e20039'; g.fillRect(0, 0, 270, 400); }
    g.drawImage(imgLogo, 0, 0, 330, 330, 45, 50, 180, 180); // isotipo oficial
    g.fillStyle = '#fff'; g.font = '700 58px Sora, sans-serif'; g.fillText(anio, 55, 310);
    for (let n = 0; n < 6; n++) {
      const x = 295 + (n % 3) * 168, y = 30 + Math.floor(n / 3) * 185, d = new Date(anio, n, 1);
      g.fillStyle = '#c4122f'; g.font = '700 20px Sora, sans-serif'; g.fillText(d.toLocaleDateString('es-AR', { month: 'long' }), x, y + 14);
      g.fillStyle = '#55555a'; g.font = '400 13px Sora, sans-serif';
      for (let q = 1, c = d.getDay(); q <= new Date(anio, n + 1, 0).getDate(); q++, c++) g.fillText(q, x + (c % 7) * 21, y + 42 + Math.floor(c / 7) * 21);
    }
  });
  const matAlmanaque = { 2026: conMapa(texAlmanaque(2026), 0.7), 2027: conMapa(texAlmanaque(2027), 0.7) };
  const almanaque = (g, x, z, giro, anio = 2027) => {
    const o = grupo(x, Y, z, giro, g);
    for (const s of [0, PI]) {
      const c = grupo(0, 0, 0, s, o), l = caja(0.2, 0.105, 0.002, m.papel, 0, 0.05, 0.026, c); l.rotation.x = -0.45;
      const i = lamina(0.2, 0.1, matAlmanaque[anio], 0, 0.0505, 0.028, c); i.rotation.x = -0.45;
    }
  };
  const lapicero = (g, x, z) => {
    cil(0.04, 0.036, 0.1, m.negro, x, Y + 0.05, z, g, 14);
    [m.azul, m.flor, m.hoja, m.negro, m.blanco].forEach((c, i) => barra([x, Y + 0.02, z], [x + Math.cos(i * 1.3) * 0.045, Y + 0.15 + (i % 3) * 0.012, z + Math.sin(i * 1.3) * 0.045], 0.004, c, g, 6));
  };

  const ALA = 0.65; let sillaJoven, sillaSenora, sillaVisitaJoven, laptopSenora;
  { // Puesto izquierdo: el ala sale de la derecha
    const { x, z, ancho: w } = M.escritorioIzq, g = grupo(x, 0, z);
    const c = escritorio(g, w, ALA, 1);
    carpeta(c, -0.1, m.verde, 0); carpeta(c, 0.02, m.rojoLogo, 0); carpeta(c, 0.16, m.amarillo, 0);
    caja(0.02, 0.22, 0.24, m.papel, -0.19, 0.17, 0.08, c).rotation.z = -0.1;
    bandejas(-0.63, Y, -0.45, 3, g);
    lapicero(g, -0.36, -0.29); lapicero(g, -0.23, -0.24);
    cil(0.038, 0.035, 0.09, m.blanco, -0.27, Y + 0.045, -0.37, g); caja(0.03, 0.03, 0.002, m.rojoLogo, -0.27, Y + 0.045, -0.331, g); // taza
    almanaque(g, -0.5, -0.12, -0.12, 2026);
    papeles(g, -0.2, -0.12, 1.0, 2); papeles(g, -0.08, -0.1, 0.55, 1, m.formulario);
    birome(g, -0.13, -0.18, 1.2, m.celeste, 0.011, 0.1); birome(g, -0.42, -0.62, 0.2, m.fluo, 0.01, 0.11); birome(g, -0.14, -0.4, 1.0, m.azul);
    papeles(g, -0.45, -0.6, 1.2, 1);
    caja(0.22, 0.014, 0.3, m.papel, 0.03, Y + 0.007, -0.42, g).rotation.y = -0.06; // cuaderno con resaltados
    acostada(0.2, 0.28, conMapa(lienzo(200, 280, (c) => {
      c.fillStyle = '#f8f6f0'; c.fillRect(0, 0, 200, 280);
      for (let i = 0; i < 21; i++) { if (i % 3) { c.fillStyle = '#e4f04a'; c.fillRect(12, 12 + i * 12.6, 80 + azar() * 90, 10); } c.fillStyle = '#5563a0'; c.fillRect(14, 16 + i * 12.6, 60 + azar() * 100, 2); }
    }), 0.9), 0.03, Y + 0.0146, -0.42, g).rotation.z = -0.06;
    for (let i = 0; i < 14; i++) caja(0.012, 0.016, 0.003, m.metal, 0.145, Y + 0.008, -0.55 + i * 0.02, g);
    cil(0.1, 0.1, 0.004, mat('#12424a', 0.9), 0.3, Y + 0.002, -0.45, g, 32); caja(0.15, 0.018, 0.06, mat('#5d1a2a', 0.3), 0.31, Y + 0.012, -0.355, g, 0.009); raton(g, 0.28, -0.48, m.blanco); // pad
    const calc = grupo(0.34, Y, -0.21, 1.45, g);
    caja(0.12, 0.02, 0.17, m.maceta, 0, 0.012, 0, calc, 0.005); caja(0.1, 0.004, 0.035, m.negro, 0, 0.023, -0.055, calc);
    for (let i = 0; i < 20; i++) caja(0.015, 0.005, 0.013, i % 5 ? m.crema : m.gris, -0.04 + (i % 5) * 0.02, 0.024, -0.02 + Math.floor(i / 5) * 0.024, calc);
    const base = caja(0.36, 0.035, 0.27, m.negro, 0.6, Y + 0.018, -0.6, g, 0.01); base.rotation.y = 0.35;
    { // La computadora de la señora: cerrada sobre la base; la trae y la abre cuando la necesita.
      const o = grupo(x + 0.6, Y + 0.036, z - 0.6, 0.35), azul = mat('#3d5f7c', 0.4), tapa = grupo(0, 0.014, 0.115, 0, o);
      caja(0.33, 0.012, 0.23, azul, 0, 0.006, 0, o, 0.004); const tq = acostada(0.29, 0.1, teclas.laptop, 0, 0.0126, 0.045, o); tq.rotation.z = PI;
      caja(0.33, 0.22, 0.007, azul, 0, 0.11, 0, tapa, 0.003); lamina(0.31, 0.2, m.pantalla, 0, 0.11, -0.0045, tapa).rotation.y = PI; tapa.rotation.x = -PI / 2;
      o.traverse((q) => { q.userData.suelto = true; }); laptopSenora = { o, tapa };
    }
    papeles(g, 0.55, -1.16, 1.2, 6); papeles(g, 0.6, -1.12, 1.45, 8, m.formulario);
    almanaque(g, 0.6, -0.24, -0.12); almanaque(g, 0.7, -0.11, 0.14);
    choque(x - w / 2, x + w / 2, z - 0.72, z + 0.06);
    choque(x + w / 2 - 0.62, x + w / 2, z - 0.72 - ALA, z - 0.72);
    sillaSenora = sillaRuedas(M.senora.x, M.senora.z, PI + M.senora.giro); sillaSenora.traverse((o) => { o.userData.suelto = true; });
    sillaVisita(x - 0.45, z + 0.72, 0.55);
  }
  // Impresora láser con el frente en +z.
  const impresora = (g, x, z, giro, w, h, cuerpo, arriba) => {
    const o = grupo(x, Y, z, giro, g);
    caja(w, h, 0.34, cuerpo, 0, h / 2, 0, o, 0.018); caja(w - 0.01, 0.045, 0.28, arriba, 0, h - 0.01, 0.035, o, 0.016);
    caja(w * 0.62, 0.012, 0.17, m.negro, 0, h + 0.008, 0.0, o); caja(w * 0.66, 0.04, 0.006, m.negro, 0, h * 0.62, 0.171, o);
    return o;
  };
  { // Puesto derecho
    const { x, z, ancho: w } = M.escritorioDer, g = grupo(x, 0, z);
    const c = escritorio(g, w, ALA, -1);
    carpeta(c, -0.17, m.rojoLogo, 0); carpeta(c, -0.08, m.verde, 0.12); carpeta(c, 0.0, m.amarillo, 0.2); carpeta(c, 0.09, m.negro, 0.26);
    const resma = conMapa(lienzo(300, 52, (q) => {
      q.fillStyle = '#1d63b5'; q.fillRect(0, 0, 300, 52); q.fillStyle = '#fff'; q.font = '700 28px Sora, sans-serif'; q.fillText('A4', 18, 36); q.font = '700 18px Sora, sans-serif'; q.fillText('70 g', 75, 34);
      for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) q.fillRect(180 + i * 13, j * 13, 13, 13);
    }), 0.5);
    for (let i = 0; i < 3; i++) caja(0.3, 0.053, 0.22, resma, -0.6, Y + 0.027 + i * 0.054, -0.42, g, 0.004).rotation.y = 0.5 + 0.05 * (i - 1);
    caja(0.24, 0.02, 0.1, m.negro, -0.6, Y + 0.17, -0.42, g, 0.008).rotation.y = 0.6; caja(0.16, 0.004, 0.08, m.formulario, -0.53, Y + 0.183, -0.47, g).rotation.y = 0.5;
    monitor(g, -0.62, Y + 0.165, -0.4, 2.3, 0.48);
    teclado(g, -0.232, -0.593, -0.8, 'negro'); raton(g, -0.42, -0.72, m.negro); lapicero(g, -0.62, -0.68);
    almanaque(g, -0.45, -0.2, 0.55); almanaque(g, -0.7, -0.19, 0.3);
    const im = impresora(g, -0.68, -1.12, PI / 2, 0.38, 0.23, m.negro, m.blanco);
    caja(0.24, 0.012, 0.14, m.negro, 0, 0.012, 0.23, im); caja(0.21, 0.02, 0.13, m.papel, 0, 0.028, 0.225, im); caja(0.05, 0.02, 0.05, m.gris, 0, 0.045, 0.25, im);
    caja(0.24, 0.004, 0.12, m.blanco, 0, 0.26, 0.17, im).rotation.x = -0.5; bola(0.007, mat('#b9f03a', 0.4, { emissive: '#9be01c', emissiveIntensity: 1.2 }), 0.14, 0.18, 0.171, im);
    choque(x - w / 2, x + w / 2, z - 0.72, z + 0.06);
    choque(x - w / 2, x - w / 2 + 0.62, z - 0.72 - ALA, z - 0.72);
    sillaRuedas(M.chica.x, M.chica.z, PI + M.chica.giro);
    sillaVisita(x + 0.12, z + 0.68, 0);
  }
  { // Puesto del frente, mirando a la sala desde la pared izquierda
    const { x, z, ancho: w } = M.escritorioFrente, g = grupo(x, 0, z, PI / 2);
    carpeta(escritorio(g, w, 0.55, -1), 0.1, m.azul, 0);
    const im = impresora(g, -0.6, -1.03, PI / 2, 0.38, 0.27, m.gris, m.gris); caja(0.1, 0.004, 0.05, m.negro, 0.1, 0.27, 0.14, im);
    const zap = grupo(-0.66, Y, -0.66, 0.15, g); // zapatilla con enchufes
    caja(0.13, 0.04, 0.26, m.negro, 0, 0.02, 0, zap, 0.01); for (let i = 0; i < 4; i++) cil(0.02, 0.02, 0.006, m.metal, (i % 2) * 0.05 - 0.025, 0.041, -0.08 + i * 0.05, zap);
    caja(0.045, 0.04, 0.045, m.blanco, 0.02, 0.06, 0.05, zap, 0.008);
    almanaque(g, -0.46, -0.74, 1.2, 2026); lapicero(g, -0.75, -0.8);
    raton(g, -0.66, -0.42, m.rojoLogo);
    caja(0.17, 0.012, 0.23, m.rojoLogo, -0.6, Y + 0.012, -0.26, g).rotation.y = 0.2; papeles(g, -0.6, -0.25, 0.1, 2);
    caja(0.2, 0.035, 0.085, m.marino, -0.47, Y + 0.03, -0.3, g, 0.015).rotation.y = 1.2;
    birome(g, -0.33, -0.42, 0.9, m.verde, 0.011, 0.1);
    monitor(g, 0, Y, -0.29, PI, 0.62);
    teclado(g, 0.03, -0.52, 0, 'blanco', 0.31); raton(g, -0.26, -0.55, m.blanco);
    laptop(g, 0.48, -0.44, 0.15, m.metal, true);
    birome(g, 0.62, -0.24, 0.3, m.verde, 0.004, 0.18);
    const tij = grupo(0.3, Y + 0.004, -0.2, 0.5, g); // tijera
    for (const s of [-1, 1]) { barra([0, 0, 0], [0.11, 0, s * 0.006], 0.003, m.metal, tij); const o = poner(new THREE.TorusGeometry(0.02, 0.005, 8, 18), m.negro, -0.045, 0.001, s * 0.024, tij); o.rotation.x = PI / 2; barra([0, 0, 0], [-0.03, 0, s * 0.015], 0.005, m.negro, tij); }
    for (const [px, pz, a, c] of [[0.74, -0.32, 0.4, m.blanco], [0.76, -0.6, -0.2, m.negro]]) { // controles del aire y la tele
      const o = grupo(px, Y, pz, a, g); caja(0.048, 0.02, 0.16, c, 0, 0.01, 0, o, 0.006);
      for (let i = 0; i < 12; i++) caja(0.009, 0.003, 0.007, c === m.negro ? m.gris : m.maceta, -0.013 + (i % 3) * 0.013, 0.021, -0.02 + Math.floor(i / 3) * 0.018, o);
      caja(0.034, 0.002, 0.03, c === m.negro ? m.borde : m.gris, 0, 0.0205, 0.06, o).scale.x = c === m.negro ? 0.3 : 1;
    }
    choque(x - 0.72, x + 0.06, z - w / 2, z + w / 2);
    choque(x - 1.27, x - 0.72, z + w / 2 - 0.62, z + w / 2);
    sillaJoven = sillaRuedas(M.joven.x, M.joven.z, PI + M.joven.giro); sillaJoven.traverse((o) => { o.userData.suelto = true; }); // se corre cuando él se levanta
    sillaVisitaJoven = sillaVisita(x + 0.65, z - 0.15, PI / 2); sillaVisitaJoven.traverse((o) => { o.userData.suelto = true; });
  }
  sillaVisita(0.45, -4.03, PI - 0.35); // detrás del mostrador

  // ---------- Pared izquierda ----------
  // La mesa de coser va en el rincón, pegada a la puerta del fondo, y el fichero pegado a la mesa.
  const MZ = S.fondo + 0.65, FZ = MZ + 0.45 + 0.02 + 0.51;
  {
    const aire = enIzq(-1.65, 2.33);
    caja(0.95, 0.3, 0.2, m.blanco, 0, 0, 0.1, aire, 0.03);
    caja(0.93, 0.035, 0.004, mat('#262d4a', 0.4), 0, -0.04, 0.201, aire);
    caja(0.8, 0.05, 0.02, m.crema, 0, -0.115, 0.19, aire);
    llave(enIzq(-2.3, 2.3));
    barra([S.izq + 0.02, 2.22, -2.14], [S.izq + 0.02, 2.0, -2.22], 0.005, m.blanco);
    barra([S.izq + 0.02, 2.0, -2.22], [S.izq + 0.02, 2.26, -2.3], 0.005, m.blanco);

    const estufa = enIzq(-3.5, 0);
    caja(0.64, 0.4, 0.2, m.crema, 0, 0.33, 0.11, estufa, 0.02);
    caja(0.66, 0.24, 0.22, m.negro, 0, 0.62, 0.12, estufa, 0.02);
    for (let i = 0; i < 7; i++) caja(0.6, 0.008, 0.01, m.gris, 0, 0.53 + i * 0.03, 0.232, estufa);
    choque(S.izq, S.izq + 0.24, -3.83, -3.17);
    const globo = bola(0.11, mat('#b5614c', 0.25, { metalness: 0.3 }), -0.44, 0.62, 0.13, estufa); globo.scale.set(1.25, 1, 1);

    const fich = enIzq(FZ, 0); // fichero de cuatro cajones
    caja(1.0, 1.36, 0.48, m.gris, 0, 0.68, 0.24, fich);
    const col = { r: '#d0213f', a: '#1c78c0', v: '#14857a', m: '#43307c', c: '#e3dc9a', s: '#e08a8a' };
    // Las letras y su lugar en cada cajón, de abajo hacia arriba.
    [[['S', 0.02, 'r'], ['R', 0.6, 'c'], ['T', 0.96, 'a']], [['M', 0.02, 's'], ['N', 0.6, 'm'], ['O', 0.76, 'r'], ['P', 0.96, 'm']],
      [['E', 0.02, 'a'], ['F', 0.23, 'v'], ['G', 0.385, 'c'], ['H', 0.62, 'r'], ['I', 0.74, 'a'], ['K', 0.84, 'r'], ['L', 0.96, 'a']], [['A', 0.02, 'r'], ['B', 0.375, 'm'], ['C', 0.61, 'v'], ['D', 0.91, 'c']],
    ].forEach((letras, i) => {
      const y = 0.19 + i * 0.335;
      caja(0.98, 0.32, 0.02, m.crema, 0, y, 0.49, fich, 0.004);
      const p = [[-0.07, 0], [-0.035, 0.02], [0.035, 0.02], [0.07, 0]]; // manija curva
      for (let q = 1; q < 4; q++) barra([p[q - 1][0], y + 0.1, 0.502 + p[q - 1][1]], [p[q][0], y + 0.1, 0.502 + p[q][1]], 0.007, m.metal, fich);
      lamina(0.94, 0.06, conMapa(lienzo(1504, 96, (g) => {
        g.font = '700 62px Sora, sans-serif'; g.textBaseline = 'middle'; g.lineWidth = 14; g.strokeStyle = '#fbfaf6'; g.lineJoin = 'round';
        for (const [l, f, c] of letras) { g.strokeText(l, f * 1450 + 10, 50); g.lineWidth = 5; g.strokeStyle = '#2a2a30'; g.strokeText(l, f * 1450 + 10, 50); g.fillStyle = col[c]; g.fillText(l, f * 1450 + 10, 50); g.lineWidth = 14; g.strokeStyle = '#fbfaf6'; }
      }), 0.7, { transparent: true }), 0, y + 0.1, 0.5012, fich);
    });
    cil(0.013, 0.013, 0.012, m.metal, 0.46, 1.295, 0.506, fich).rotation.x = PI / 2; caja(0.02, 0.05, 0.004, m.negro, 0.46, 1.255, 0.516, fich);
    caja(1.02, 0.03, 0.5, m.crema, 0, 1.375, 0.25, fich, 0.004);
    choque(S.izq, S.izq + 0.52, FZ - 0.51, FZ + 0.51);
    { // Adornos arriba del fichero
      const T = 1.39, a = grupo(0, T, 0, 0, fich);
      const cristal = mat('#e8f0f0', 0.05, { transparent: true, opacity: 0.45 });
      bola(0.055, cristal, -0.4, 0.055, 0.27, a).scale.y = 0.95; cil(0.03, 0.05, 0.03, cristal, -0.4, 0.115, 0.27, a); bola(0.012, cristal, -0.4, 0.14, 0.27, a); // caramelera
      cil(0.035, 0.035, 0.006, m.dorado, -0.24, 0.003, 0.24, a); barra([-0.24, 0, 0.24], [-0.24, 0.4, 0.24], 0.004, m.dorado, a); bola(0.014, m.dorado, -0.24, 0.41, 0.24, a).scale.y = 1.8;
      for (let i = 0; i < 12; i++) { const q = 0.05 - i * 0.0033, t = poner(new THREE.TorusGeometry(q, i % 2 ? 0.002 : 0.005, 6, 20), i % 2 ? m.flor : m.dorado, -0.24, 0.04 + i * 0.029, 0.24, a); t.rotation.set(PI / 2 + 0.18, 0, 0); }
      caja(0.085, 0.085, 0.085, cristal, -0.14, 0.045, 0.33, a); caja(0.06, 0.06, 0.003, m.celeste, -0.14, 0.045, 0.33, a); // cubo portafoto
      caja(0.23, 0.035, 0.17, m.puerta, 0.02, 0.018, 0.27, a, 0.004); caja(0.21, 0.19, 0.03, m.puerta, 0.0, 0.12, 0.17, a, 0.004).rotation.x = -0.15; // caja de madera abierta
      const chiste = (fondo, l1, l2) => conMapa(lienzo(360, 170, (g) => { g.fillStyle = fondo; g.fillRect(0, 0, 360, 170); g.fillStyle = '#fff'; g.font = '700 38px Sora, sans-serif'; g.fillText(l1, 24, 62); g.fillText(l2, 24, 108); }), 0.7);
      const c1 = lamina(0.17, 0.08, chiste('#c4122f', 'NO FUI YO', 'FUE EL CHAT'), 0.07, 0.125, 0.245, a); c1.rotation.set(-0.2, 0, 0.12);
      const c2 = lamina(0.17, 0.08, chiste('#1f2a5c', 'NO FUI YO', 'FUE LA IA'), 0.0, 0.1, 0.27, a); c2.rotation.set(-0.2, 0, -0.04);
      // Gato de la suerte
      cil(0.018, 0.024, 0.045, m.blanco, 0.06, 0.058, 0.33, a); bola(0.02, m.blanco, 0.06, 0.092, 0.33, a); for (const s of [-1, 1]) cil(0.001, 0.007, 0.016, m.flor, 0.06 + s * 0.012, 0.112, 0.33, a);
      barra([0.08, 0.06, 0.335], [0.085, 0.1, 0.335], 0.006, m.blanco, a); cil(0.012, 0.012, 0.004, m.dorado, 0.06, 0.058, 0.352, a).rotation.x = PI / 2;
      // Duendes de la abundancia
      cil(0.065, 0.04, 0.035, m.pino, 0.21, 0.018, 0.27, a); cil(0.045, 0.045, 0.01, m.pino, 0.34, 0.005, 0.29, a); caja(0.07, 0.022, 0.05, m.pino, 0.43, 0.011, 0.25, a);
      [[0.21, 0.03, 0.26, m.amarillo], [0.34, 0.01, 0.29, m.flor], [0.43, 0.022, 0.25, m.flor]].forEach(([px, py, pz, gorro], i) => {
        cil(0.012, 0.022, 0.04, [m.verde, m.amarillo, m.marino][i], px, py + 0.02, pz, a); bola(0.014, m.piel, px, py + 0.048, pz, a); bola(0.012, m.blanco, px, py + 0.038, pz + 0.009, a); cil(0.001, 0.016, 0.04, gorro, px, py + 0.075, pz, a);
      });
      cil(0.008, 0.012, 0.04, m.dorado, 0.275, 0.02, 0.34, a); bola(0.01, m.dorado, 0.275, 0.046, 0.34, a);
      const hj = caja(0.3, 0.004, 0.16, m.formulario, 0.12, 0.003, 0.41, a); hj.rotation.y = 0.12;
    }

    lamina(0.45, 0.68, conMapa(lienzo(450, 680, (g) => { // afiche de Hogar, sin la persona
      g.fillStyle = '#3f5a35'; g.fillRect(0, 0, 450, 680);
      for (let i = 0; i < 500; i++) { g.fillStyle = `hsl(${85 + azar() * 40} 30% ${18 + azar() * 28}%)`; g.fillRect(azar() * 450, azar() * 300, 9, 6); }
      g.fillStyle = '#b9b5bf'; g.fillRect(80, 60, 330, 540); g.fillStyle = '#8f8b98'; g.fillRect(130, 110, 210, 420); g.fillStyle = '#d5d9dc'; g.fillRect(155, 170, 160, 190);
      g.fillStyle = '#7d3128'; for (let i = 0; i < 6; i++) { g.fillRect(150, 262 + i * 34, 175, 27); if (i < 5) { g.fillRect(0, 285 + i * 28, 80, 22); g.fillRect(410, 285 + i * 28, 40, 22); } }
      g.fillStyle = '#a39c93'; g.fillRect(110, 500, 260, 32); g.fillStyle = '#8b857d'; g.fillRect(90, 540, 300, 60);
      g.fillStyle = 'rgba(235,232,238,.8)'; g.fillRect(235, 100, 200, 140);
      g.fillStyle = '#26262b'; g.textAlign = 'right'; g.font = '400 30px Sora, sans-serif'; g.fillText('Seguro del', 425, 150); g.font = '700 42px Sora, sans-serif'; g.fillText('HOGAR', 425, 205);
      g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = '700 27px Sora, sans-serif'; g.fillText('Asegurate donde lo', 24, 566); g.fillText('primero sos vos', 24, 598);
      g.fillStyle = '#f1efea'; g.fillRect(0, 615, 450, 65); g.fillStyle = '#c4122f'; g.fillRect(265, 625, 170, 45); g.drawImage(imgLogo, 275, 630, 150, 34.5);
    }), 0.5), 0, 0, 0.006, enIzq(FZ - 0.17, 2.0));

    // Ramas con flores secas en un jarrón, junto a la estufa.
    const r = grupo(S.izq + 0.27, 0, -2.82);
    cil(0.05, 0.1, 0.12, m.barro, 0, 0.42, 0, r); cil(0.1, 0.12, 0.14, m.barro, 0, 0.3, 0, r); cil(0.12, 0.07, 0.23, m.barro, 0, 0.115, 0, r); cil(0.075, 0.05, 0.04, m.barro, 0, 0.5, 0, r);
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4, l = 0.13 + azar() * 0.22, h = 1.1 + azar() * 0.65;
      const p0 = [0, 0.45, 0], p1 = [Math.cos(a) * l * 0.35, 0.45 + (h - 0.45) * 0.55, Math.sin(a) * l * 0.6], p2 = [Math.max(-0.2, Math.cos(a) * l), h, Math.sin(a) * l * 1.6];
      barra(p0, p1, 0.005, m.rama, r, 5); barra(p1, p2, 0.004, i % 4 ? m.rama : m.hojaSeca, r, 5);
      for (let k = 0; k < 6; k++) {
        const t = k / 5, q = p1.map((v, n) => v + (p2[n] - v) * t);
        const b = bola(k % 2 ? 0.02 : 0.026, k % 2 ? m.flor : m.hojaSeca, q[0] + (azar() - 0.5) * 0.05, q[1], q[2] + (azar() - 0.5) * 0.05, r);
        if (!(k % 2)) b.scale.set(1, 0.4, 0.7);
      }
    }
    choque(S.izq, S.izq + 0.38, -2.94, -2.7);

    const cono = grupo(S.izq + 0.2, 0, S.frente - 0.24); // cono de mimbre con pie de hierro
    cil(0.075, 0.03, 0.44, m.mimbre, 0, 0.4, 0, cono); for (let i = 0; i < 9; i++) { const t = poner(new THREE.TorusGeometry(0.033 + i * 0.0053, 0.004, 5, 18), m.pino, 0, 0.2 + i * 0.05, 0, cono); t.rotation.x = PI / 2; }
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.5, c = Math.cos(a), q = Math.sin(a); barra([c * 0.03, 0.34, q * 0.03], [c * 0.07, 0.06, q * 0.07], 0.005, m.negro, cono, 6); barra([c * 0.07, 0.06, q * 0.07], [c * 0.11, 0.0, q * 0.11], 0.005, m.negro, cono, 6); }
    for (let i = 0; i < 18; i++) { // hojas finas que caen en arco
      const a = i * 2.4, c = Math.cos(a), q = Math.sin(a), l = 0.07 + azar() * 0.1, h = 0.85 + azar() * 0.27;
      const p = [[0, 0.6, 0], [c * l * 0.35, h - 0.06, q * l * 0.35], [c * l * 0.9, h, q * l * 0.9], [c * l * 1.35, h - 0.16, q * l * 1.35]].map(([X, Yy, Z]) => [Math.max(X, -0.18), Yy, Math.min(Z, 0.22)]);
      for (let k = 1; k < 4; k++) barra(p[k - 1], p[k], 0.0028, i % 3 ? m.hoja : m.rama, cono, 5);
    }
    choque(S.izq, S.izq + 0.32, S.frente - 0.38, S.frente);

    // Mesa con pie de máquina de coser, pegada al fichero.
    const mz = MZ, t = enIzq(mz, 0);
    caja(0.9, 0.035, 0.42, m.pino, 0, 0.77, 0.23, t, 0.006); caja(0.8, 0.11, 0.36, m.pino, 0, 0.7, 0.23, t);
    caja(0.2, 0.09, 0.01, m.pino, -0.28, 0.7, 0.415, t); bola(0.012, m.negro, -0.28, 0.7, 0.425, t);
    for (const s of [-1, 1]) {
      for (const d of [-0.12, -0.06, 0, 0.06, 0.12]) barra([s * 0.3, 0.12, 0.23 + d * 0.6], [s * 0.3, 0.65, 0.23 + d], 0.008, m.negro, t, 6);
      for (const d of [-1, 1]) { barra([s * 0.3, 0.12, 0.23 + d * 0.07], [s * 0.3, 0.02, 0.23 + d * 0.19], 0.012, m.negro, t); bola(0.018, m.negro, s * 0.3, 0.018, 0.23 + d * 0.19, t); }
      for (const y of [0.12, 0.38, 0.64]) barra([s * 0.3, y, 0.1], [s * 0.3, y, 0.36], 0.009, m.negro, t);
    }
    barra([-0.3, 0.14, 0.23], [0.3, 0.14, 0.23], 0.012, m.negro, t);
    for (let i = 0; i < 6; i++) { barra([-0.17 + i * 0.06, 0.14, 0.13], [-0.17 + i * 0.06, 0.14, 0.34], 0.005, m.negro, t, 6); barra([-0.17, 0.14, 0.13 + i * 0.042], [0.13, 0.14, 0.13 + i * 0.042], 0.005, m.negro, t, 6); } // pedal
    const rueda = grupo(0.26, 0.38, 0.23, PI / 2, t); poner(new THREE.TorusGeometry(0.16, 0.01, 8, 32), m.negro, 0, 0, 0, rueda);
    for (let i = 0; i < 6; i++) { const a = (i * PI) / 3; barra([0, 0, 0], [Math.cos(a) * 0.155, Math.sin(a) * 0.155, 0], 0.006, m.negro, rueda, 6); }
    caja(0.44, 0.05, 0.3, m.pino, 0.18, 0.812, 0.22, t); caja(0.36, 0.035, 0.26, m.letras, 0.14, 0.855, 0.22, t);
    for (let i = 0; i < 9; i++) caja(0.29, 0.01, 0.21, m.papel, 0.13 + (azar() - 0.5) * 0.05, 0.88 + i * 0.011, 0.22, t).rotation.y = (azar() - 0.5) * 0.35;
    caja(0.26, 0.05, 0.26, m.negro, -0.26, 0.812, 0.22, t); const bolsa = bola(0.11, mat('#ebe6e1', 0.5), -0.27, 0.91, 0.2, t); bolsa.scale.set(1.1, 0.75, 0.9);
    choque(S.izq, S.izq + 0.45, mz - 0.45, mz + 0.45);
    caja(0.07, 0.11, 0.04, m.blanco, 0, 0, 0.02, enIzq(S.fondo + 0.12, 2.35)); // sensor
  }

  // ---------- Frente vidriado ----------
  let puertaCalle;
  {
    const z = S.frente + 0.05, H = F.alto, { vidrioIzq: a, puertaIzq: b, puertaDer: c } = F;
    const perfil = (x0, x1, y0, y1, p = 0.06) => caja(x1 - x0, y1 - y0, p, m.blanco, (x0 + x1) / 2, (y0 + y1) / 2, z);
    perfil(a, c, H - 0.06, H); perfil(a, a + 0.05, 0, H); perfil(b - 0.06, b, 0, H); perfil(c - 0.04, c, 0, H);
    perfil(a, b, 0, 0.06); perfil(a, b, 0.6, 0.66); perfil(-2.1, -2.04, 0, H);
    lamina(b - a, H, m.vidrio, (a + b) / 2, H / 2, z);
    // Puerta: hoja aparte, con la bisagra a la derecha (vista desde la calle). Se abre hacia adentro.
    const x0 = b + 0.01, x1 = c - 0.05, pz = 0.05, lx = (x0 + x1) / 2;
    const hoja = new THREE.Group(), enSitio = new THREE.Group();
    enSitio.position.set(-x1, 0, -z); hoja.add(enSitio);
    const ph = (xa, xb, ya, yb) => caja(xb - xa, yb - ya, pz, m.blanco, (xa + xb) / 2, (ya + yb) / 2, z, enSitio);
    ph(x0, x0 + 0.1, 0.01, H - 0.07); ph(x1 - 0.1, x1, 0.01, H - 0.07); ph(x0, x1, 0.01, 0.17); ph(x0, x1, H - 0.19, H - 0.07);
    lamina(x1 - x0, H - 0.1, m.vidrio, lx, H / 2, z, enSitio);
    // Desde adentro el logo se ve espejado, como en la puerta real.
    const vinilo = (u0, u1, w, x, y, padre, opacity = 0.85) => {
      const t = imagen('./marca/logo-blanco.png'); t.repeat.x = u1 - u0; t.offset.x = u0;
      lamina(w, (w * 435) / (1891 * (u1 - u0)), conMapa(t, 0.8, { transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false }), x, y, z + 0.012, padre).renderOrder = 3;
    };
    vinilo(0, 0.175, 0.2, lx, 1.6, enSitio); vinilo(0.215, 1, 0.52, lx, 1.36, enSitio);
    barra([x0 + 0.05, 0.98, z - 0.09], [x0 + 0.05, 1.42, z - 0.09], 0.016, m.metal, enSitio);
    for (const y of [1.0, 1.4]) barra([x0 + 0.05, y, z - 0.02], [x0 + 0.05, y, z - 0.09], 0.012, m.metal, enSitio);
    caja(0.03, 0.08, 0.012, m.negro, x0 + 0.05, 0.86, z - 0.03, enSitio);
    // Barral largo del lado de la calle.
    barra([x0 + 0.13, 0.1, z + 0.09], [x0 + 0.13, 2.08, z + 0.09], 0.02, m.metal, enSitio);
    for (const y of [0.35, 1.85]) barra([x0 + 0.13, y, z + 0.02], [x0 + 0.13, y, z + 0.09], 0.012, m.metal, enSitio);
    unirMallas(hoja);
    hoja.position.set(x1, 0, z);
    hoja.traverse((q) => { q.userData.suelto = true; q.castShadow = false; });
    oficina.add(hoja);
    puertaCalle = hoja;

    // Persianas verticales: un tramo entreabierto, otro cerrado y el de la puerta recogido.
    const riel = (r0, r1) => caja(r1 - r0, 0.045, 0.05, m.blanco, (r0 + r1) / 2, H + 0.05, S.frente - 0.06);
    riel(a - 0.05, b - 0.02); riel(b + 0.02, S.der - 0.03);
    const tiras = [];
    for (let x = b - 0.1; x > -2.05; x -= 0.092) tiras.push([x, 1.05]);
    for (let x = -2.0; x > a - 0.02; x -= 0.068) tiras.push([x, -0.16]);
    for (let i = 0; i < 13; i++) tiras.push([0.63 + i * 0.024, 1.45]);
    const pers = new THREE.InstancedMesh(new THREE.BoxGeometry(0.088, H - 0.05, 0.002), m.persiana, tiras.length);
    const o = new THREE.Object3D();
    tiras.forEach(([x, giro], i) => { o.position.set(x, (H + 0.02) / 2 + 0.02, S.frente - 0.06); o.rotation.y = giro; o.updateMatrix(); pers.setMatrixAt(i, o.matrix); });
    pers.receiveShadow = pers.castShadow = true;
    oficina.add(pers);

    // ----- Fachada -----
    const V = M.vereda, XI = -5.7, XD = 1.95, zf = V.fachada, ab = [a, c], altoAb = H, tope = 4.1;
    const repetir = (t, x, y) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); return t; };
    const muro = conMapa(repetir(texRevoque(), 2, 2), 0.95), aluminio = mat('#a3122f', 0.4), rojoCartel = mat('#93102b', 0.4);
    const bloque = (x0b, x1b, y0b, y1b, z0b, z1b, material) => caja(x1b - x0b, y1b - y0b, z1b - z0b, material, (x0b + x1b) / 2, (y0b + y1b) / 2, (z0b + z1b) / 2);
    const piedra = (filas, x = 1, y = 1) => conMapa(repetir(texPiedra(filas), x, y), 0.95);
    const mosaico = mat('#b5b0ae', 0.4), zi = S.frente + e;
    // Vidrio espejado: de día, desde la calle se ve oscuro. Desde adentro no se nota (una sola cara).
    const espejado = mat('#14181d', 0.06, { transparent: true, opacity: 0.58, depthWrite: false });
    lamina(b + 2.04, H, espejado, (b - 2.04) / 2, H / 2, z + 0.004).renderOrder = 1; lamina(x1 - x0 - 0.2, H - 0.36, espejado, lx - x1, H / 2 - 0.01, 0.004, hoja).renderOrder = 1;
    // Forro gris del hueco: tapa el canto de la pared roja de adentro.
    bloque(a - 0.02, a + 0.012, 0, H, z + 0.03, zf - 0.002, muro); bloque(c - 0.012, c + 0.02, 0, H, z + 0.03, zf - 0.002, muro); bloque(a, c, H - 0.012, H + 0.02, z + 0.03, zf - 0.002, muro);
    bloque(XI, ab[0], V.y, tope, zi, zf, muro); bloque(ab[1], XD, V.y, tope, zi, zf, muro); bloque(ab[0], ab[1], altoAb, tope, zi, zf, muro);
    bloque(ab[0], ab[1], V.y, -0.04, S.frente, zf, muro); bloque(ab[0] - 0.04, ab[1], -0.04, -0.004, S.frente, zf + 0.05, mosaico);
    bloque(XI, V.escalones[0].x0, V.y, -0.045, zf - 0.02, zf + 0.03, piedra(6, 2.4, 1));
    // Frente de aluminio rojo con el cartel sobresalido.
    for (const [xa, xb] of [[XI, -3.52], [-3.51, -0.94], [-0.93, XD]]) bloque(xa, xb, 2.6, 3.6, zf, zf + 0.1, aluminio);
    bloque(-3.47, -0.98, 2.68, 3.52, zf + 0.1, zf + 0.2, rojoCartel);
    { const w = 2.15, h = (w * 435) / 1891;
      for (let q = 0; q < 4; q++) lamina(w, h, conMapa(texLogo, 0.5, { transparent: true, color: q === 3 ? '#ffffff' : '#b7b1c4' }), -2.22, 3.1, zf + 0.21 + q * 0.008); }
    // Toldo enrollado, apliques, medidor y baranda.
    barra([ab[0] - 0.12, 2.42, zf + 0.12], [b + 0.06, 2.42, zf + 0.12], 0.05, mat('#d3bf9d', 0.8), undefined, 16);
    barra([ab[0] - 0.12, 2.35, zf + 0.15], [b + 0.06, 2.35, zf + 0.15], 0.018, m.crema);
    for (const xb of [ab[0] - 0.14, b + 0.08]) caja(0.03, 0.16, 0.18, m.blanco, xb, 2.42, zf + 0.09);
    for (const xb of [-4.5, 1.22]) { const o = cil(0.12, 0.12, 0.1, m.negro, xb, 1.86, zf + 0.03); o.scale.z = 0.8; }
    caja(0.17, 0.3, 0.06, m.maceta, -4.95, 1.62, zf + 0.02, undefined, 0.01); caja(0.11, 0.1, 0.01, m.gris, -4.95, 1.68, zf + 0.055);
    barra([0.92, 0.98, zf + 0.09], [1.78, 0.74, zf + 0.09], 0.018, m.metal);
    for (const [xb, yb] of [[0.96, 0.97], [1.74, 0.75]]) barra([xb, yb, zf], [xb, yb, zf + 0.09], 0.012, m.metal);
    // Vinilos: el paño rojo coincide con la persiana cerrada de adentro.
    const rojo = conMapa(lienzo(900, 1100, (g) => {
      g.fillStyle = '#b3123a'; g.fillRect(0, 0, 900, 1100);
      const gr = g.createLinearGradient(0, 0, 900, 1100); gr.addColorStop(0, 'rgba(226,0,57,.35)'); gr.addColorStop(1, 'rgba(90,0,30,.3)'); g.fillStyle = gr; g.fillRect(0, 0, 900, 1100);
      for (const [xx, yy, w, h, cc] of [[20, 150, 380, 62, 'rgba(255,190,205,.45)'], [640, 390, 260, 58, 'rgba(110,0,35,.45)'], [390, 840, 230, 62, 'rgba(245,30,60,.7)'], [30, 700, 300, 90, 'rgba(120,0,35,.3)'], [280, 975, 170, 66, 'rgba(255,170,195,.75)']]) { g.fillStyle = cc; g.fillRect(xx, yy, w, h); }
      g.drawImage(imgLogo, 0, 0, 1891, 305, 95, 560, 720, 116); // sin la palabra "seguros"
      g.fillStyle = '#fff'; g.font = '400 40px Sora, sans-serif'; g.letterSpacing = '5px'; g.fillText('LO PRIMERO SOS VOS', 285, 728);
    }), 0.35);
    lamina(-2.1 - a - 0.05, H - 0.1, rojo, (a + 0.05 - 2.1) / 2, H / 2, z + 0.008);
    const claro = mat('#ffffff', 0.6, { transparent: true, opacity: 0.22, depthWrite: false }), rojizo = mat('#c0163a', 0.4, { transparent: true, opacity: 0.4, depthWrite: false });
    lamina(1.0, 0.27, claro, -1.05, 1.85, z + 0.01).renderOrder = 2; lamina(0.76, 0.28, rojizo, -1.66, 1.62, z + 0.01).renderOrder = 2;
    const lin = mat('#ffffff', 0.6);
    for (const y of [1.28, 1.54]) lamina(0.98, 0.008, lin, -1.05, y, z + 0.012); lamina(0.008, 0.26, lin, -1.54, 1.41, z + 0.012);
    vinilo(0, 1, 0.72, -1.05, 1.39, undefined, 0.6);

    // ----- Escalones y rampa: cemento gris con los frentes pintados de blanco gastado -----
    const cemento = mat('#8f9296', 0.95), gastado = conMapa(lienzo(1024, 64, (g) => {
      g.fillStyle = '#e6e1d3'; g.fillRect(0, 0, 1024, 64);
      for (let q = 0; q < 90; q++) { g.fillStyle = azar() > 0.6 ? 'rgba(70,72,76,.7)' : 'rgba(170,155,125,.4)'; g.beginPath(); g.ellipse(azar() * 1024, azar() > 0.4 ? azar() * 9 : azar() * 64, 3 + azar() * 20, 2 + azar() * 4, 0, 0, 7); g.fill(); }
    }), 0.95);
    const [arriba] = V.escalones;
    for (const q of V.escalones) {
      bloque(q.x0, q.x1, V.y, q.y, zf, q.z1, cemento);
      lamina(q.x1 - q.x0, 0.113, gastado, (q.x0 + q.x1) / 2, q.y - 0.0565, q.z1 + 0.002);
    }
    { const f = new THREE.Shape(); f.moveTo(arriba.x1, V.y); f.lineTo(arriba.x1, 0); f.lineTo(V.rampa, V.y); f.closePath();
      poner(new THREE.ExtrudeGeometry(f, { depth: arriba.z1 - zf, bevelEnabled: false }), cemento, 0, 0, zf);
      poner(new THREE.ShapeGeometry(f), mat('#dcd7ca', 0.95), 0, 0, arriba.z1 + 0.002); }

    // ----- El mismo edificio sigue a la derecha: columnas de piedra y otra vidriera -----
    const W0 = 2.75, W1 = 5.05, XF = 5.55;
    bloque(XD, W0, V.y, tope, zi, zf + 0.06, piedra(48, 0.55, 1.1)); bloque(W1, XF, V.y, tope, zi, zf + 0.06, piedra(48, 0.35, 1.1));
    bloque(W0, W1, H, tope, zi, zf, muro); bloque(W0, W1, V.y, -0.02, zi, zf, piedra(6, 1, 1)); bloque(W0, W1, -0.02, 0.02, zi, zf + 0.05, mosaico);
    bloque(W0, W1, 0.02, H, zi - 0.05, zi, mat('#2b2e30', 0.12));
    const tira = mat('#4a4c49', 0.8);
    for (let xb = W0 + 0.1; xb < W1; xb += 0.12) caja(0.085, H - 0.1, 0.006, tira, xb, H / 2, zi + 0.004);
    for (const xb of [W0 + 0.03, 3.68, W1 - 0.03]) caja(0.06, H, 0.05, m.blanco, xb, H / 2, zi + 0.03);
    for (const y of [0.05, 0.63, H - 0.03]) caja(W1 - W0, 0.06, 0.05, m.blanco, (W0 + W1) / 2, y, zi + 0.03);
    bloque(XI - 0.55, XI, V.y, tope, zi, zf + 0.06, piedra(48, 0.4, 1.1));

    // ----- Vecinos -----
    oficina.add(crearCuadra({ lienzo, choque }));
    bloque(5.8, 8.95, V.y + 0.06, 2.1, zf, zf + 0.03, conMapa(lienzo(512, 512, (g) => {
      g.fillStyle = '#d9d3c8'; g.fillRect(0, 0, 512, 512);
      for (let q = 0; q < 420; q++) { g.fillStyle = `rgba(${140 + azar() * 40},${70 + azar() * 30},35,${0.05 + azar() * 0.22})`; g.fillRect(256 + (azar() + azar() - 1) * 250, azar() * 512, 2 + azar() * 7, 8 + azar() * 50); }
      g.fillStyle = 'rgba(60,45,35,.45)'; for (let q = 0; q <= 512; q += 32) g.fillRect(q, 0, 2, 512); g.fillRect(253, 0, 6, 512);
    }), 0.8));

    // ----- Vereda de losas rojas, cordón y calle -----
    const losas = lienzo(1024, 1024, (g) => {
      g.fillStyle = '#6e2f2d'; g.fillRect(0, 0, 1024, 1024);
      for (let p = 0; p < 4; p++) for (let q = 0; q < 4; q++) {
        g.save(); g.beginPath(); g.rect(p * 256 + 4, q * 256 + 4, 248, 248); g.clip();
        g.fillStyle = `hsl(${2 + azar() * 6} ${38 + azar() * 8}% ${42 + azar() * 6}%)`; g.fillRect(p * 256, q * 256, 256, 256);
        for (let k = 0; k < 34; k++) { g.strokeStyle = azar() > 0.5 ? 'rgba(240,190,180,.13)' : 'rgba(70,15,20,.14)'; g.lineWidth = 1 + azar() * 5; g.beginPath(); const u = p * 256 + azar() * 256, v = q * 256 + azar() * 256; g.moveTo(u, v); g.quadraticCurveTo(u + azar() * 60, v - azar() * 50, u + 40 + azar() * 70, v - 30 + azar() * 60); g.stroke(); }
        g.restore();
      }
    });
    plano(bloque(-16, 6, V.y - 0.1, V.y, V.fachada - 0.1, V.cordon, conMapa(repetir(losas, 11, 2.3), 0.85)));
    plano(bloque(XF + 0.1, 8.7, V.y - 0.05, V.y + 0.004, zf, V.cordon, mat('#8a8782', 0.95))); // entrada de autos del vecino
    for (const xb of [-7.6, -4.0, 0.95]) plano(bloque(xb - 0.5, xb + 0.5, V.y - 0.05, V.y + 0.004, 2.65, 3.15, mat('#b3b0a2', 0.95)));
    // Árboles de la vereda, cada uno en su cantero, y el poste.
    const ramo = crearRamo(lienzo), hojas = ['#6f9340', '#8fa94c', '#5c8038'].map((c) => { const h = mat(c, 0.95); h.map = ramo; h.alphaTest = 0.5; return h; }), corteza = mat('#8d7a64', 0.95), zc = V.canteros;
    for (const tx of V.arboles) {
      plano(bloque(tx - 0.5, tx + 0.5, V.y - 0.05, V.y + 0.006, zc - 0.45, zc + 0.45, mat('#4b3f33', 1)));
      const cima = [tx - 0.2, V.y + 2.35, zc];
      barra([tx, V.y, zc], [tx - 0.06, V.y + 1.2, zc], 0.075, corteza, undefined, 9); barra([tx - 0.06, V.y + 1.2, zc], cima, 0.06, corteza, undefined, 9);
      for (let i = 0; i < 7; i++) { const q = i * 0.95; barra(cima, [cima[0] + Math.cos(q) * 0.85, V.y + 3.3 + (i % 3) * 0.45, zc + Math.sin(q) * 0.85], 0.026, corteza, undefined, 6); }
      for (let i = 0; i < 900; i++) {
        const q = azar() * PI * 2, f = Math.acos(2 * azar() - 1), R = Math.cbrt(0.2 + 0.8 * azar());
        const h = poner(new THREE.PlaneGeometry(0.34 + azar() * 0.16, 0.32 + azar() * 0.16), hojas[i % 3], cima[0] + Math.sin(f) * Math.cos(q) * R * 1.55, V.y + 4.35 + Math.cos(f) * R * 1.35, zc + Math.sin(f) * Math.sin(q) * R * 1.35);
        h.rotation.set(azar() * 6, azar() * 6, azar() * 6);
      }
    }
    for (const h of hojas) h.side = THREE.DoubleSide;
    cil(0.13, 0.17, 7.5, mat('#aaa69c', 0.95), V.poste.x, V.y + 3.75, V.poste.z, undefined, 18);
    // Sol de la mañana, desde la izquierda. Un cuerpo invisible evita que atraviese el techo y las paredes.
    const sol = new THREE.DirectionalLight('#fff3df', 2.6);
    sol.position.set(-6.5, 10, 9.5); sol.target.position.set(-1.8, 0, 0.8);
    sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048);
    Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 8, bottom: -8, near: 1, far: 30 });
    sol.shadow.bias = -0.0005; sol.shadow.normalBias = 0.03; sol.shadow.radius = 3;
    oficina.add(sol, sol.target);
    const tapaSol = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    for (const q of [bloque(S.izq - 0.4, S.der + 0.4, S.alto + 0.12, S.alto + 0.3, S.fondo - 2.2, zi, tapaSol), bloque(S.izq - 0.4, S.izq - 0.2, 0, S.alto + 0.3, S.fondo - 2.2, zi, tapaSol), bloque(S.izq - 0.4, S.der + 0.4, F.alto, S.alto + 0.3, S.frente + 0.02, zi, tapaSol)]) q.receiveShadow = false;

    // Televisor, almanaque de pared, térmica, luz de emergencia.
    const tv = enFrente(-4.55, 2.02);
    barra([0, 0, 0], [0, 0, 0.2], 0.025, m.negro, tv);
    const pant = grupo(0, 0, 0.24, 0.22, tv); pant.rotation.x = 0.1;
    caja(0.94, 0.55, 0.05, m.negro, 0, 0, 0, pant, 0.012); lamina(0.9, 0.51, m.pantalla, 0, 0.005, 0.0256, pant);
    const hoy = new Date();
    lamina(0.22, 0.48, conMapa(lienzo(440, 960, (g) => { // almanaque de pared con el mes en curso, sin la marca real
      g.fillStyle = '#17244f'; g.fillRect(0, 0, 440, 660); g.strokeStyle = '#e8e4da'; g.lineWidth = 8; g.strokeRect(4, 4, 432, 652);
      g.textAlign = 'center'; g.fillStyle = '#d6b45a'; g.font = '700 52px Sora, sans-serif'; g.fillText('WINIFREDA', 220, 120); g.fillRect(90, 145, 260, 5); g.fillRect(110, 158, 220, 3); g.font = '700 30px Sora, sans-serif'; g.fillText('LA PAMPA', 220, 215); g.fillText('ARGENTINA', 220, 610);
      g.fillStyle = '#f5f2ea'; g.fillRect(130, 270, 180, 260); g.fillStyle = '#1b1c1f'; g.font = '700 24px Sora, sans-serif';
      g.fillText(hoy.toLocaleDateString('es-AR', { month: 'long' }).toUpperCase(), 220, 312, 165); g.fillText(hoy.toLocaleDateString('es-AR', { weekday: 'long' }).toUpperCase(), 220, 505, 165); g.font = '700 125px Sora, sans-serif'; g.fillText(hoy.getDate(), 220, 450);
      const A = hoy.getFullYear(), N = hoy.getMonth();
      g.fillStyle = '#f5f2ea'; g.fillRect(30, 660, 380, 300); g.fillStyle = '#1d3f8a'; g.font = '700 28px Sora, sans-serif'; g.fillText(`${hoy.toLocaleDateString('es-AR', { month: 'long' }).toUpperCase()} ${A}`, 220, 702);
      g.font = '700 23px Sora, sans-serif'; for (let d = 1, c = new Date(A, N, 1).getDay(); d <= new Date(A, N + 1, 0).getDate(); d++, c++) { g.fillStyle = c % 7 ? '#1d3f8a' : '#c4122f'; g.fillText(d, 65 + (c % 7) * 52, 750 + Math.floor(c / 7) * 38); }
    }), 0.8), 0, 0, 0.006, enFrente(-4.12, 1.5));
    caja(1.2, 0.004, 0.004, m.rosa, 0, 0, 0, enFrente(-4.5, 1.24)); // junta marcada en la pared
    { const q = enFrente(-4.62, 0.5); q.rotation.z = PI / 2; llave(q); }
    { // cable de la tele, pegado al rincón, y cadenita de la persiana
      const zc = S.frente - 0.012, puntos = [[-4.95, 1.8], [-4.97, 1.3], [-4.94, 0.8], [-4.97, 0.35], [-4.93, 0.02]];
      for (let i = 1; i < puntos.length; i++) barra([...puntos[i - 1], zc], [...puntos[i], zc], 0.004, m.negro, undefined, 6);
      for (const d of [0, 0.025]) barra([a - 0.05 - d, 2.2, S.frente - 0.05], [a - 0.05 - d, 0.35, S.frente - 0.05], 0.003, m.blanco, undefined, 5);
      barra([a - 0.05, 0.35, S.frente - 0.05], [a - 0.075, 0.35, S.frente - 0.05], 0.003, m.blanco, undefined, 5);
    }
    const ter = enFrente(-4.45, 1.38);
    caja(0.24, 0.2, 0.06, m.crema, 0, 0, 0.03, ter, 0.012); caja(0.19, 0.11, 0.01, m.gris, 0, 0, 0.061, ter);
    const luzE = enFrente(-4.9, 2.55);
    caja(0.13, 0.08, 0.07, m.blanco, 0, -0.06, 0.035, luzE); cil(0.06, 0.05, 0.05, m.blanco, 0, 0.04, 0.05, luzE).rotation.x = PI / 2;
    llave(enDer(-1.0, 1.3));
    const parlante = enDer(S.frente - 0.45, 2.28); parlante.rotation.x = 0.15;
    caja(0.24, 0.13, 0.08, m.crema, 0, 0, 0.05, parlante, 0.015);
  }

  // ---------- Luces ----------
  const brillo = new THREE.MeshBasicMaterial({ color: '#fffaf4' });
  const foco = (x, z, fuerza, sombra) => {
    plano(cil(0.12, 0.12, 0.012, m.blanco, x, S.alto - 0.006, z)); plano(cil(0.1, 0.1, 0.014, brillo, x, S.alto - 0.008, z));
    const l = new THREE.SpotLight('#fff4e6', fuerza, 0, 1.25, 0.9, 1.6);
    l.position.set(x, S.alto - 0.03, z); l.target.position.set(x, 0, z);
    if (sombra) {
      l.castShadow = true; l.shadow.mapSize.set(2048, 2048);
      l.shadow.camera.near = 0.2; l.shadow.camera.far = 9;
      l.shadow.bias = -0.0006; l.shadow.normalBias = 0.02; l.shadow.radius = 5;
    }
    oficina.add(l, l.target);
  };
  foco(-1.7, -5.0, 12, true);
  foco(-1.7, -1.4, 11, true);
  oficina.add(new THREE.HemisphereLight('#fffaf6', '#e2dad2', 2.0));
  barra([-2.1, S.alto - 0.07, S.fondo + 1.2], [-1.5, S.alto - 0.07, S.fondo + 1.2], 0.012, m.metal);
  barra([-1.8, S.alto, S.fondo + 1.2], [-1.8, S.alto - 0.07, S.fondo + 1.2], 0.03, m.metal);
  for (const x of [-2.05, -1.55]) barra([x, S.alto - 0.08, S.fondo + 1.2], [x, S.alto - 0.19, S.fondo + 1.12], 0.032, m.metal);
  const alLogo = new THREE.SpotLight('#fff0de', 4, 0, 0.95, 1, 1.6);
  alLogo.position.set(-1.8, S.alto - 0.15, S.fondo + 1.5); alLogo.target.position.set(-1.8, 1.6, S.fondo);
  oficina.add(alLogo, alLogo.target);

  // ---------- Paredes que no se atraviesan ----------
  const V = M.vereda;
  choque(S.der, 90, S.fondo - 1, V.fachada); // el lado izquierdo y el fondo están en cuadra.js
  choque(S.izq, F.puertaIzq, S.frente, V.fachada); choque(F.puertaDer, S.der, S.frente, V.fachada);
  for (const x of V.arboles) choque(x - 0.1, x + 0.1, V.canteros - 0.1, V.canteros + 0.1);
  choque(V.poste.x - 0.17, V.poste.x + 0.17, V.poste.z - 0.17, V.poste.z + 0.17);

  unirMallas(oficina);

  // Las perras: Kala en la entrada y la marrón en su camita.
  const { perro: kala, mover: moverKala } = crearKala(), { perro: marron, mover: moverMarron } = crearMarron();
  kala.position.set(0.6, 0, V.fachada + 0.5); kala.rotation.y = -0.75;
  marron.position.set(M.camita.x, 0.085, M.camita.z); marron.rotation.y = -1.3;
  oficina.add(kala, marron);

  // El señor, parado detrás del mostrador, y la chica, sentada en el puesto de las resmas azules.
  // Al lado, en el otro escritorio, la señora que habla por teléfono.
  // En el puesto del frente, el del monitor grande, el joven.
  const { persona: senor, mover: moverSenor, gesto: gestoSenor, brazos: brazosSenor } = avatares.senor ? acomodarAvatar(avatares.senor, { parado: true, escala: 0.94, alcance: 4.5, apoyo: [-0.27, 1.128, 0.3], tonos: { look: [0.88, 0.88, 0.87], body: [0.97, 1, 0.98] } }) : crearSenor(), { persona: chica, mover: moverChica, gesto: gestoChica } = avatares.chica ? acomodarAvatar(avatares.chica, { escala: 0.91, cadera: 0.615, manos: [0.1, 0.81, 0.335], tonos: { hair: [0.42, 0.4, 0.44], look: [0.93, 0.93, 0.92] } }) : crearChica(), { persona: senora, mover: moverSenora, gesto: gestoSenora, postura: posturaSenora } = avatares.senora ? acomodarAvatar(avatares.senora, { telefono: true, manga: 0.47, escala: 0.9, cadera: 0.615, tonos: { hair: [1.5, 1.3, 1.1], look: [0.84, 0.84, 0.83] } }) : crearSenora(), { persona: joven, mover: moverJoven, postura: posturaJoven, gesto: gestoJoven } = avatares.joven ? acomodarAvatar(avatares.joven, { tonos: { body: [0.92, 1, 0.97], hair: [2.6, 1.8, 1.35] } }) : crearJoven();
  senor.position.set(M.senor.x, 0, M.senor.z); chica.position.set(M.chica.x, 0, M.chica.z); chica.rotation.y = M.chica.giro;
  senora.position.set(M.senora.x, 0, M.senora.z); senora.rotation.y = M.senora.giro;
  joven.position.set(M.joven.x, 0, M.joven.z); joven.rotation.y = M.joven.giro;
  oficina.add(senor, chica, senora, joven);
  const orden = brazosSenor && crearOrden({ persona: senor, gesto: gestoSenor, brazos: brazosSenor, logo: imgLogo });
  choque(M.senor.x - 0.2, M.senor.x + 0.2, M.senor.z - 0.14, M.senor.z + 0.28);

  // Lo que se mueve en cada cuadro: puerta, perras y personas.
  let apertura = 0;
  const animar = (t, dt, camara) => {
    const cerca = [camara, joven.position].some((q) => Math.hypot(q.x - 0.05, q.z - 0.8) < 1.75);
    apertura += ((cerca ? 1 : 0) - apertura) * (1 - Math.exp(-4.5 * dt));
    puertaCalle.rotation.y = -1.5 * apertura;
    moverKala(t, dt, camara);
    moverMarron(t, dt, camara);
    orden?.mover(t, dt, camara); moverSenor(t, dt, camara);
    moverChica(t, dt, camara);
    moverSenora(t, dt, camara);
    moverJoven(t, dt, camara);
  };
  return { oficina, choques, ponerHora, animar, gestoChica, laptopSenora, senora: { persona: senora, gesto: gestoSenora, cuerpo: posturaSenora && { postura: posturaSenora }, silla: sillaSenora }, sillaVisitaJoven, joven: posturaJoven && { persona: joven, gesto: gestoJoven, cuerpo: { postura: posturaJoven }, silla: sillaJoven } };
}
