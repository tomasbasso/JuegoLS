import * as THREE from 'three';
import { M } from './medidas.js';

// La cuadra de la agencia, reconstruida a ojo mirando Street View (no usa sus imágenes).
// Los comercios llevan solo el rubro, sin el nombre. La fachada de la agencia está en oficina.js.
// x- es hacia la plaza, x+ hacia la otra esquina; z crece hacia la vereda de enfrente.
let semilla = 41;
const azar = () => ((semilla = (semilla * 16807) % 2147483647) / 2147483647);
const PI = Math.PI;

// Un ramito de hojas recortadas en gris claro: el color lo pone cada material.
export const crearRamo = (lienzo) => lienzo(128, 128, (g) => { for (let i = 0; i < 26; i++) { const l = 72 + azar() * 28; g.fillStyle = `hsl(0 0% ${l}%)`; g.save(); g.translate(16 + azar() * 96, 16 + azar() * 96); g.rotate(azar() * 6); g.beginPath(); g.ellipse(0, 0, 15, 6.5, 0, 0, 7); g.fill(); g.restore(); } });
export function crearCuadra({ lienzo, choque }) {
  const cuadra = new THREE.Group(), V = M.vereda, Y = V.y, CALLE = Y - 0.14, ZF = V.fachada, ZC = V.cordonEnfrente, ZO = V.fachadaEnfrente;
  const mat = (color, roughness = 0.9, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
  const conMapa = (map, extra = {}) => { map.wrapS = map.wrapT = THREE.RepeatWrapping; return new THREE.MeshStandardMaterial({ map, roughness: 0.92, ...extra }); };
  const poner = (g, material, x = 0, y = 0, z = 0, padre = cuadra) => { const o = new THREE.Mesh(g, material); o.position.set(x, y, z); padre.add(o); return o; };
  // Caja por límites. Con `tam` la textura se repite cada tantos metros, igual en todas las caras.
  const bloque = (x0, x1, y0, y1, z0, z1, material, tam = 0, padre = cuadra) => {
    const w = x1 - x0, h = y1 - y0, d = Math.abs(z1 - z0), g = new THREE.BoxGeometry(w, h, d);
    if (tam) { const uv = g.attributes.uv, caras = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let i = 0; i < 24; i++) { const [a, b] = caras[i >> 2]; uv.setXY(i, (uv.getX(i) * a) / tam, (uv.getY(i) * b) / tam); } }
    return poner(g, material, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, padre);
  };
  const barra = (a, b, r, material, lados = 7, r2 = r) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), o = poner(new THREE.CylinderGeometry(r2, r, A.distanceTo(B), lados, 1), material);
    o.position.copy(A).add(B).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); return o;
  };

  // ---------- Texturas ----------
  const manchas = (g, w, h, n, colores, r = 30) => { for (let i = 0; i < n; i++) { const c = colores[(azar() * colores.length) | 0], x = azar() * w, y = azar() * h, R = 6 + azar() * r * 2;
    for (const X of [x - w, x, x + w]) for (const Z of [y - h, y, y + h]) { // sigue del otro lado del borde, así no se nota la costura
      if (X + R < 0 || X - R > w || Z + R < 0 || Z - R > h) continue;
      const q = g.createRadialGradient(X, Z, 0, X, Z, R); q.addColorStop(0, c); q.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); g.fillStyle = q; g.fillRect(X - R, Z - R, R * 2, R * 2);
    } } };
  const revoque = (color, sucio = 0.05) => conMapa(lienzo(512, 512, (g, w, h) => { g.fillStyle = color; g.fillRect(0, 0, w, h); manchas(g, w, h, 260, ['rgba(255,255,255,.06)', `rgba(60,45,40,${sucio})`, `rgba(90,75,65,${sucio * 0.7})`]); }));
  const ladrillo = (junta, tonos) => conMapa(lienzo(512, 512, (g) => { // 2 m de lado
    g.fillStyle = junta; g.fillRect(0, 0, 512, 512); const h = 512 / 26, w = 512 / 8;
    for (let f = 0; f < 26; f++) for (let c = -1; c < 9; c++) { const [t, s, l] = tonos[(azar() * tonos.length) | 0]; g.fillStyle = `hsl(${t + azar() * 6} ${s}% ${l + azar() * 9}%)`; g.fillRect((c + (f % 2) * 0.5) * w + 1.5, f * h + 1.5, w - 3, h - 3); }
  }));
  const chapa = (color, oxido = 0) => conMapa(lienzo(512, 512, (g) => { // 2 m de lado, con las ondas verticales
    g.fillStyle = color; g.fillRect(0, 0, 512, 512);
    if (oxido) for (let i = 0; i < oxido; i++) { g.fillStyle = `rgba(${105 + azar() * 45},${50 + azar() * 25},30,${0.06 + azar() * 0.2})`; g.fillRect(azar() * 512, azar() * 512, 4 + azar() * 26, 20 + azar() * 170); }
    for (let x = 0; x < 512; x += 32) { const q = g.createLinearGradient(x, 0, x + 32, 0); q.addColorStop(0, 'rgba(0,0,0,.34)'); q.addColorStop(0.25, 'rgba(255,255,255,.12)'); q.addColorStop(0.75, 'rgba(255,255,255,.03)'); q.addColorStop(1, 'rgba(0,0,0,.22)'); g.fillStyle = q; g.fillRect(x, 0, 32, 512); }
  }));
  const t = {
    asfalto: conMapa(lienzo(1024, 1024, (g, w, h) => {
      g.fillStyle = '#8f867d'; g.fillRect(0, 0, w, h); manchas(g, w, h, 240, ['rgba(190,170,150,.09)', 'rgba(60,55,52,.07)', 'rgba(150,130,110,.08)'], 90);
      for (let i = 0; i < 9000; i++) { g.fillStyle = azar() > 0.5 ? 'rgba(255,245,230,.1)' : 'rgba(30,28,26,.14)'; g.fillRect(azar() * w, azar() * h, 2, 2); }
      for (let i = 0; i < 9; i++) { g.strokeStyle = 'rgba(50,45,42,.22)'; g.lineWidth = 1.2; g.beginPath(); let x = azar() * w, y = azar() * h, a = azar() * 6; g.moveTo(x, y); for (let k = 0; k < 30; k++) { a += (azar() - 0.5) * 0.9; g.lineTo(x += Math.cos(a) * 9, y += Math.sin(a) * 9); } g.stroke(); }
    })),
    losa: conMapa(lienzo(512, 512, (g, w, h) => { // 2 m
      g.fillStyle = '#8d8983'; g.fillRect(0, 0, w, h); manchas(g, w, h, 300, ['rgba(255,250,240,.06)', 'rgba(50,45,40,.08)'], 40);
      g.strokeStyle = 'rgba(50,46,42,.5)'; g.lineWidth = 3; for (let i = 0; i <= 512; i += 256) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.moveTo(0, i); g.lineTo(512, i); g.stroke(); }
    })),
    pasto: conMapa(lienzo(512, 512, (g, w, h) => {
      g.fillStyle = '#7c8350'; g.fillRect(0, 0, w, h); manchas(g, w, h, 160, ['rgba(150,125,90,.28)', 'rgba(70,95,40,.25)'], 50);
      for (let i = 0; i < 5000; i++) { g.strokeStyle = `hsla(${70 + azar() * 30} ${28 + azar() * 20}% ${28 + azar() * 24}% / .6)`; const x = azar() * w, y = azar() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (azar() - 0.5) * 6, y - 4 - azar() * 8); g.stroke(); }
    })),
    ladrilloRojo: ladrillo('#8d7766', [[14, 32, 38], [18, 30, 42], [12, 28, 33]]), ladrilloBlanco: ladrillo('#a59e96', [[28, 8, 72], [30, 6, 78], [22, 14, 62]]),
    ladrilloVet: ladrillo('#8f887a', [[34, 14, 60], [52, 14, 50], [20, 20, 52], [30, 8, 70]]), adobe: ladrillo('#6b5545', [[22, 26, 36], [26, 24, 41]]),
    verde: revoque('#80b598', 0.05), malva: revoque('#b5a4a7', 0.08), rosa: revoque('#bb8379', 0.08), beige: revoque('#c3baa9', 0.04), panel: revoque('#97827b', 0.03), crema: revoque('#c4b7a2', 0.12), blanco: revoque('#cbc8c4', 0.09), rojo: revoque('#a5483b', 0.08), gris: revoque('#8b8782', 0.1),
    // Medianera sin pintar, con chorreaduras de humedad
    medianera: conMapa(lienzo(1024, 1024, (g, w, h) => {
      g.fillStyle = '#a39a86'; g.fillRect(0, 0, w, h); manchas(g, w, h, 220, ['rgba(200,190,165,.16)', 'rgba(70,64,54,.14)', 'rgba(130,110,80,.12)'], 60);
      for (let i = 0; i < 150; i++) { const x = azar() * w, a = 8 + azar() * 46, l = 120 + azar() * 560, q = g.createLinearGradient(0, 0, 0, l); q.addColorStop(0, `rgba(48,45,40,${0.08 + azar() * 0.16})`); q.addColorStop(1, 'rgba(48,45,40,0)'); g.fillStyle = q; g.fillRect(x, 0, a, l); }
    })), celeste: revoque('#9ba1ae', 0.05), rosaClaro: revoque('#cfa29b', 0.07), tierra: revoque('#94816c', 0.1), baldosa: revoque('#959b90', 0.08),
    ladrilloCal: ladrillo('#8b8482', [[345, 6, 72], [350, 5, 77], [20, 7, 68]]), ladrilloOliva: ladrillo('#6a6656', [[48, 9, 47], [44, 8, 51], [52, 8, 44]]), ladrilloSucio: ladrillo('#5e5148', [[22, 12, 41], [28, 9, 48], [16, 17, 39]]),
    chapaPlana: conMapa(lienzo(2048, 512, (g, w, h) => { // chapas anchas, cada una con su tono
      for (let i = 0; i < 31; i++) { const x = (i * w) / 31, a = w / 31 + 1; g.fillStyle = `hsl(${188 + azar() * 10} ${14 + azar() * 7}% ${39 + azar() * 9}%)`; g.fillRect(x, 0, a, h); const q = g.createLinearGradient(x, 0, x + a, 0); q.addColorStop(0, 'rgba(0,0,0,.4)'); q.addColorStop(0.12, 'rgba(0,0,0,0)'); q.addColorStop(0.9, 'rgba(255,255,255,.06)'); q.addColorStop(1, 'rgba(0,0,0,.2)'); g.fillStyle = q; g.fillRect(x, 0, a, h); }
      manchas(g, w, h, 120, ['rgba(30,45,50,.1)', 'rgba(190,210,210,.07)'], 50); for (let i = 0; i < 130; i++) { g.fillStyle = 'rgba(35,35,32,.55)'; g.fillRect(azar() > 0.4 ? w * (0.95 + azar() * 0.05) : azar() * w, azar() * 110, 1 + azar() * 4, 2 + azar() * 7); }
    })),
    portonViejo: conMapa(lienzo(1024, 400, (g, w, h) => {
      for (let i = 0; i < 6; i++) { g.fillStyle = ['#8d8787', '#6b3b30', '#85848b', '#8b8489', '#938b8a', '#8c8583'][i]; g.fillRect((i * w) / 6, 0, w / 6 + 1, h); }
      manchas(g, w, h, 90, ['rgba(70,85,120,.35)', 'rgba(110,60,42,.3)', 'rgba(190,180,175,.25)'], 26); for (let i = 0; i < 240; i++) { g.fillStyle = `rgba(${95 + azar() * 40},${48 + azar() * 20},34,${0.1 + azar() * 0.25})`; const y = azar() > 0.5 ? h - azar() * 90 : azar() * h; g.fillRect(azar() * w, y, 2 + azar() * 8, 10 + azar() * 60); }
    })),
    hongos: conMapa(lienzo(1024, 512, (g, w, h) => {
      g.fillStyle = '#aaa49b'; g.fillRect(0, 0, w, h); manchas(g, w, h, 160, ['rgba(120,112,100,.2)', 'rgba(215,210,200,.2)'], 40);
      for (let i = 0; i < 2600; i++) { const y = h * (0.2 + (azar() + azar()) * 0.33); g.fillStyle = `rgba(38,36,34,${0.15 + azar() * 0.4})`; g.fillRect(azar() * w, y, 1 + azar() * 9, 1 + azar() * 7); }
    })),
    tapiada: conMapa(lienzo(1024, 512, (g, w, h) => {
      g.fillStyle = '#ab979f'; g.fillRect(0, 0, w, h); manchas(g, w, h, 90, ['rgba(225,205,215,.16)', 'rgba(110,85,95,.12)'], 40);
      for (let i = 0; i < 260; i++) { const x = azar() * w, y = h * (0.82 + azar() * 0.13) - (azar() > 0.85 ? azar() * 40 : 0); g.fillStyle = azar() > 0.4 ? 'rgba(92,82,52,.8)' : 'rgba(225,215,215,.6)'; g.beginPath(); g.ellipse(x, y, 3 + azar() * 16, 2 + azar() * 6, 0, 0, 7); g.fill(); }
      for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(90,65,75,.45)'; g.fillRect(w * (azar() > 0.5 ? 0.2 : 0.72) + azar() * 70, h * (0.28 + azar() * 0.1), 3 + azar() * 12, 1.5); }
    })),
    puertaVieja: conMapa(lienzo(256, 512, (g, w, h) => { g.fillStyle = '#42697a'; g.fillRect(0, 0, w, h); manchas(g, w, h, 60, ['rgba(110,150,160,.25)', 'rgba(25,45,58,.25)'], 20); for (let i = 0; i < 260; i++) { g.strokeStyle = azar() > 0.5 ? 'rgba(150,185,190,.28)' : 'rgba(20,38,48,.3)'; g.lineWidth = 1 + azar() * 2; const x = azar() * w, y = azar() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (azar() - 0.5) * 50, y + (azar() - 0.5) * 24); g.stroke(); } })),
    ...Object.fromEntries([['cortinaGris', '#8d8a8a'], ['cortinaMarron', '#5d4541']].map(([n, color]) => [n, conMapa(lienzo(128, 256, (g, w, h) => { g.fillStyle = color; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 9 + azar() * 9) { const q = g.createLinearGradient(x, 0, x + 14, 0); q.addColorStop(0, 'rgba(0,0,0,.42)'); q.addColorStop(0.5, 'rgba(255,255,255,.14)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x, 0, 14, h); } }))])),
    cemento: conMapa(lienzo(1024, 1024, (g, w, h) => {
      g.fillStyle = '#8f8a83'; g.fillRect(0, 0, w, h); manchas(g, w, h, 260, ['rgba(200,192,180,.12)', 'rgba(60,56,52,.13)'], 60); g.strokeStyle = 'rgba(50,46,42,.4)'; g.lineWidth = 2; for (const x of [2, 514]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
      for (let i = 0; i < 26; i++) { g.strokeStyle = 'rgba(45,42,38,.4)'; g.lineWidth = 1.5; g.beginPath(); let x = azar() * w, y = azar() * h, a = azar() * 6; g.moveTo(x, y); for (let k = 0; k < 24; k++) { a += (azar() - 0.5) * 1.1; g.lineTo(x += Math.cos(a) * 9, y += Math.sin(a) * 9); } g.stroke(); }
    })),
    barro: conMapa(lienzo(512, 512, (g, w, h) => { g.fillStyle = '#6a5040'; g.fillRect(0, 0, w, h); manchas(g, w, h, 220, ['rgba(150,118,92,.2)', 'rgba(45,30,22,.22)'], 26); for (let y = 0; y < h; y += 28) for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(35,24,18,${0.15 + azar() * 0.3})`; g.fillRect(azar() * w, y + azar() * 5, 14 + azar() * 44, 2 + azar() * 3); } })), verdeGastado: revoque('#8a9587', 0.1),
    chapaNegra: chapa('#4a4c50', 12), granito: revoque('#85878a', 0.12),
    chapaVerde: chapa('#5d8a8b'), chapaRoja: chapa('#5e3029', 60), chapaVieja: chapa('#8d8e93', 95), zinc: chapa('#9aa0a3', 14),
  };
  const c = { cortinaOscura: mat('#3c3a38'), oxido: mat('#5d3a2e'), chapaClara: mat('#5f7d84', 0.8), rosaPanel: mat('#ab979e'), pintado: mat('#a9aeb4'), vidrioVerde: mat('#5f7f78', 0.2), sombra: mat('#17120f'), furgon: mat('#8f9196', 0.5), verdeCartel: mat('#2f5f50'), maderaClara: mat('#86593a', 0.65), guinda: mat('#6d2a22', 0.65), oliva: mat('#6f6b52'), lavanda: mat('#b9b3bd'), ladrilloHueco: mat('#a8644a'), chapaOscura: mat('#33353d', 0.6), blanco: mat('#dedcd6', 0.6), negro: mat('#1f2022', 0.7), vidrio: mat('#22292e', 0.12), madera: mat('#7d4226', 0.7), cortina: mat('#b7b0a6'), azul: mat('#3f7187', 0.7), zocalo: mat('#8a7a69'), cemento: mat('#a19c91'), hierro: mat('#4b4a4b', 0.7), poste: mat('#a39e94'), posteMadera: mat('#75685a'), cordon: mat('#aaa294'), rojoOscuro: mat('#7a352c'), tronco: mat('#80705d'), cable: mat('#232323') };

  // Todo lo que va sobre un frente: `s` es hacia dónde mira (1 nuestra vereda, -1 la de enfrente). Las alturas son desde la vereda.
  const frente = (z, s) => {
    const pieza = (x0, x1, h0, h1, sale, material, tam = 0, hundido = 0) => bloque(x0, x1, Y + h0, Y + h1, z - s * hundido, z + s * sale, material, tam);
    const edificio = (x0, x1, alto, material, tam = 2, fondo = 8) => bloque(x0, x1, Y - 0.1, Y + alto, z - s * fondo, z, material, tam);
    const marco = (x0, x1, h0, h1, material, g = 0.07, sale = 0.05) => { pieza(x0, x0 + g, h0, h1, sale, material); pieza(x1 - g, x1, h0, h1, sale, material); pieza(x0, x1, h0, h0 + g, sale, material); pieza(x0, x1, h1 - g, h1, sale, material); };
    const ventana = (x0, x1, h0, h1, material, cols = 2, filas = 1, relleno = c.vidrio) => {
      pieza(x0, x1, h0, h1, 0.015, relleno); marco(x0, x1, h0, h1, material);
      for (let i = 1; i < cols; i++) { const x = x0 + ((x1 - x0) * i) / cols; pieza(x - 0.03, x + 0.03, h0, h1, 0.045, material); }
      for (let i = 1; i < filas; i++) { const y = h0 + ((h1 - h0) * i) / filas; pieza(x0, x1, y - 0.03, y + 0.03, 0.04, material); }
    };
    const reja = (x0, x1, h0, h1) => { for (let x = x0; x <= x1 + 0.01; x += 0.14) pieza(x - 0.008, x + 0.008, h0, h1, 0.12, c.hierro, 0, -0.1); for (const y of [h0 + 0.1, h1 - 0.1]) pieza(x0, x1, y, y + 0.02, 0.12, c.hierro, 0, -0.1); };
    const texto = (palabra, x, h, alto, color, sale = 0.02, fuente = '700') => {
      const w = 1024, map = lienzo(w, 128, (g) => { g.fillStyle = color; g.font = `${fuente} 104px Sora, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(palabra, w / 2, 68, w - 20); });
      const o = poner(new THREE.PlaneGeometry(alto * 8, alto), new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 0.9, depthWrite: false }), x, Y + h, z + s * sale); if (s < 0) o.rotation.y = PI; return o;
    };
    const aire = (x, h) => { pieza(x - 0.4, x + 0.4, h, h + 0.55, 0.3, c.blanco); pieza(x - 0.32, x + 0.12, h + 0.06, h + 0.49, 0.31, c.hierro); };
    return { pieza, edificio, marco, ventana, reja, texto, aire };
  };

  // ---------- Piso, calle y cielo ----------
  const X0 = -68, X1 = 36; // esquinas de la cuadra
  bloque(-140, 140, CALLE - 0.3, CALLE - 0.04, -90, 110, t.pasto, 4);
  bloque(-78, 140, CALLE - 0.1, CALLE, V.cordon + 0.16, ZC - 0.16, t.asfalto, 6);
  bloque(-78, X0 - 1, CALLE - 0.1, CALLE - 0.002, -90, 110, t.asfalto, 9); bloque(X1 + 1, 46, CALLE - 0.1, CALLE - 0.002, -90, 110, t.asfalto, 6);
  const suelo = (x0, x1, z0, z1, material, tam = 2, sube = 0) => bloque(x0, x1, Y - 0.12, Y + sube, z0, z1, material, tam);
  suelo(X0 - 1, -16, 0, V.cordon, t.losa); suelo(6, 15.4, 0, V.cordon, t.losa); suelo(15.4, X1 + 1, 0, V.cordon, t.pasto, 3); suelo(15.4, X1, 2.3, 3.5, t.losa, 2, 0.006);
  suelo(-1.75, X1 + 1, ZC, ZO + 1, t.losa); suelo(-20.2, -1.75, ZC, ZO + 6, t.pasto, 3); suelo(-35.5, -20.2, ZC, ZO + 1, t.losa); suelo(X0 - 1, -35.5, ZC, ZO + 1, t.pasto, 3);
  bloque(X0 - 1, X1 + 1, CALLE - 0.05, Y + 0.005, V.cordon, V.cordon + 0.16, c.cordon); bloque(X0 - 1, X1 + 1, CALLE - 0.05, Y + 0.005, ZC - 0.16, ZC, c.cordon);
  suelo(-1.75, X1, ZC + 0.55, ZC + 0.7, c.blanco, 0, 0.004); suelo(-1.75, X1, ZO - 1.0, ZO - 0.92, c.blanco, 0, 0.004);

  const cielo = new THREE.Mesh(new THREE.SphereGeometry(135, 32, 20), new THREE.MeshBasicMaterial({ side: THREE.BackSide, toneMapped: false, map: lienzo(2048, 1024, (g, w, h) => {
    const q = g.createLinearGradient(0, 0, 0, h / 2); q.addColorStop(0, '#3f7fd0'); q.addColorStop(0.55, '#79ade3'); q.addColorStop(1, '#d6e6f1'); g.fillStyle = q; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) { const x = azar() * w, y = h * (0.2 + azar() * 0.22), a = 40 + azar() * 110; for (let k = 0; k < 26; k++) { const px = x + (azar() - 0.5) * a * 2.4, py = y + (azar() - 0.5) * a * 0.32, r = 8 + azar() * a * 0.28, n = g.createRadialGradient(px, py, 0, px, py, r); n.addColorStop(0, 'rgba(255,255,255,.2)'); n.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = n; for (const d of [-w, 0, w]) { g.save(); g.translate(d, 0); g.fillRect(px - r, py - r, r * 2, r * 2); g.restore(); } } }
  }) }));
  cielo.position.set(0, -3, 0); cielo.userData.suelto = true; cuadra.add(cielo);

  // ---------- Nuestra vereda ----------
  const A = frente(ZF, 1);
  // Casa de la esquina de la plaza
  A.edificio(X0, -56.1, 4.3, t.blanco); A.pieza(X0, -56.1, 4.1, 4.4, 0.12, c.cemento); A.ventana(-66.2, -64.6, 1, 2.7, c.madera); A.ventana(-59.6, -58, 1, 2.7, c.madera); A.pieza(-62.8, -61.7, 0, 2.6, 0.04, c.madera);
  const D = frente(ZF + 0.055, 1); // aberturas por delante del revoque
  // Farmacia: ladrillo pintado a la cal, cornisas, alero de chapa oscura con cenefa y parantes blancos
  A.edificio(-56, -38, 5.6, t.ladrilloCal); A.pieza(-47.8, -38, 0, 2.95, 0.04, t.blanco, 2); A.pieza(-38.9, -37.95, 0, 3.55, 0.1, t.blanco, 2, 0.6);
  A.pieza(-56, -38, 4.1, 4.25, 0.1, t.ladrilloCal, 2); A.pieza(-56, -38, 4.25, 4.36, 0.2, t.ladrilloCal, 2); A.pieza(-56, -38, 4.36, 4.41, 0.24, c.cemento); A.pieza(-56, -38, 5.55, 5.66, 0.06, c.cemento);
  A.pieza(-44.3, -41.3, 3.62, 3.72, 0.13, t.ladrilloCal, 2); A.pieza(-44.3, -41.3, 3.72, 3.76, 0.16, c.cemento);
  for (let i = 0; i < 7; i++) { const x = -51.9 + i * 0.4; A.pieza(x, x + 0.41, 3.3 + Math.sin(((i + 0.5) / 7) * PI) * 0.16, 3.42 + Math.sin(((i + 0.5) / 7) * PI) * 0.16, 0.1, t.ladrilloCal, 2); }
  A.pieza(-55.4, -53.2, 0, 2.15, 0.04, c.blanco); for (const x of [-54.85, -54.3, -53.75]) A.pieza(x - 0.01, x + 0.01, 0.05, 2.1, 0.05, c.hierro); // portón blanco
  A.pieza(-51.6, -49.4, 0.8, 2.85, 0.03, c.cortina); for (let h = 0.86; h < 2.85; h += 0.09) A.pieza(-51.55, -49.45, h, h + 0.012, 0.036, c.posteMadera); A.pieza(-51.75, -49.25, 0.68, 0.8, 0.12, t.ladrilloCal, 2); // persiana baja
  A.pieza(-47, -45, 0, 2.5, 0.05, c.hierro); D.ventana(-46.6, -45.2, 0.16, 2.4, c.blanco, 2, 2, c.cortina); D.pieza(-46.6, -45.2, 0.16, 0.8, 0.07, c.blanco); A.pieza(-47.1, -44.9, 0, 0.16, 0.35, c.cemento); A.pieza(-44.85, -44.5, 0.9, 1.2, 0.06, c.negro);
  A.pieza(-44.4, -40.9, 0.68, 2.42, 0.05, c.hierro); D.ventana(-44.25, -41.05, 0.8, 2.3, c.maderaClara, 1, 1, c.cortina); for (let x = -44.1; x < -41.1; x += 0.2) A.pieza(x - 0.008, x + 0.008, 0.82, 2.28, 0.15, c.maderaClara, 0, -0.135); for (const h of [1.05, 1.55, 2.05]) A.pieza(-44.2, -41.1, h, h + 0.016, 0.15, c.maderaClara, 0, -0.135);
  { const alero = bloque(-48.2, -38.5, 0, 0.04, 0, 2.75, t.chapaNegra, 2); alero.position.set(-43.35, Y + 2.72, ZF + 1.38); alero.rotation.x = 0.17; A.pieza(-48.1, -38.5, 2.93, 3.05, 0.12, c.blanco);
    bloque(-48.2, -38.5, Y + 2.14, Y + 2.48, ZF + 2.7, ZF + 2.74, t.blanco, 2);
    A.texto('FARMACIA', -46.3, 2.31, 0.27, '#2f5f50', 2.75); A.texto('PERFUMERÍA', -42.4, 2.31, 0.27, '#2f5f50', 2.75); A.pieza(-39.42, -39.12, 2.28, 2.35, 2.75, c.verdeCartel, 0, -2.74); A.pieza(-39.31, -39.23, 2.17, 2.46, 2.75, c.verdeCartel, 0, -2.74);
    for (const x of [-48, -43.9, -39]) { for (const d of [-0.07, 0.07]) barra([x + d, Y, ZF + 2.6], [x + d, Y + 2.4, ZF + 2.6], 0.016, c.blanco); for (let h = 0.15; h < 2.2; h += 0.3) barra([x - 0.07, Y + h, ZF + 2.6], [x + 0.07, Y + h + 0.15, ZF + 2.6], 0.008, c.blanco, 5); choque(x - 0.1, x + 0.1, ZF + 2.54, ZF + 2.66); } }
  suelo(-48.2, -38, ZF, V.cordon, t.granito, 2, 0.003); suelo(-47.5, -44.6, ZF, ZF + 2.4, t.tierra, 2, 0.006);
  for (const x of [-46.6, -42.9]) { bloque(x - 0.33, x + 0.33, Y, Y + 0.62, 3.95, 4.61, c.cemento); bloque(x - 0.27, x + 0.27, Y + 0.6, Y + 0.625, 4.01, 4.55, t.adobe, 2); for (let i = 0; i < 9; i++) barra([x, Y + 0.6, 4.28], [x + (azar() - 0.5) * 0.4, Y + 0.72 + azar() * 0.16, 4.28 + (azar() - 0.5) * 0.4], 0.012, c.verdeCartel, 5, 0.002); choque(x - 0.33, x + 0.33, 3.95, 4.61); }
  // Canasto de la basura
  barra([-54.9, Y, 4.7], [-54.9, Y + 0.75, 4.7], 0.035, c.negro); for (const h of [0.75, 1.1]) { for (const z of [4.45, 4.95]) barra([-55.25, Y + h, z], [-54.55, Y + h, z], 0.012, c.negro, 5); for (const x of [-55.25, -54.55]) barra([x, Y + h, 4.45], [x, Y + h, 4.95], 0.012, c.negro, 5); } for (let i = 0; i < 8; i++) for (const z of [4.45, 4.95]) barra([-55.25 + i * 0.1, Y + 0.75, z], [-55.25 + i * 0.1, Y + 1.1, z], 0.006, c.negro, 4); choque(-55.25, -54.55, 4.45, 4.95);
  // Portón de chapas viejas, manchado de óxido y azul, y la medianera de la farmacia con hongos
  A.pieza(-37.9, -32.3, 0.03, 2.2, 0.04, t.portonViejo, 0, 0.02); for (const x of [-37.92, -36.95, -36.02, -35.06, -34.14, -33.2, -32.34]) A.pieza(x - 0.02, x + 0.02, 0, 2.24, 0.07, c.oxido); A.pieza(-37.9, -32.3, 2.18, 2.24, 0.06, c.oxido);
  bloque(-38.02, -37.96, Y, Y + 4.7, -13, ZF - 0.62, t.hongos); suelo(-38, -32.9, ZF, V.cordon, t.tierra, 2, 0.004);
  // Local rosado con el frente alto de chapa: está más adelante que la agencia
  const ZL = ZF + 1.2, L = frente(ZL, 1); choque(-32.2, -16, ZF - 1, ZL);
  { const v = (px) => -32.2 + (px - 575) * 0.0162, P = (a, b, h0, h1, sale, m, tam = 0) => L.pieza(v(a), v(b), h0, h1, sale, m, tam);
    L.edificio(-32.2, -16, 3.6, t.malva); bloque(v(570), v(1587), Y + 3.7, Y + 7, ZL - 0.2, ZL + 0.1, t.chapaPlana); bloque(v(570), v(1575), Y + 3.55, Y + 3.72, ZL - 0.2, ZL + 0.02, c.sombra);
    for (let i = 0; i < 31; i++) { const x = v(572) + i * 0.531 + (azar() - 0.5) * 0.05; bloque(x, x + 0.035, Y + 3.68 - azar() * 0.05, Y + 7 + azar() * 0.05, ZL + 0.1, ZL + 0.135, c.chapaClara); }
    // Alero corto de chapa, roto en un tramo donde se ve la madera
    for (const [a, b] of [[555, 1415], [1537, 1670]]) { P(a, b, 3.18, 3.54, 0.8, t.chapaVerde, 1, 0); const al = bloque(v(a), v(b), 0, 0.03, -0.4, 0.4, t.chapaVerde, 1); al.position.y = Y + 3.56; al.position.z = ZL + 0.4; }
    P(1415, 1537, 3.24, 3.5, 0.12, c.sombra); P(1420, 1532, 3.3, 3.4, 0.3, c.posteMadera);
    // Juntas del revoque
    for (const px of [627, 780, 933, 993, 1131, 1197, 1355, 1508]) { P(px - 0.6, px + 0.6, 2.56, 3.18, 0.004, c.hierro); if (px !== 993 && px !== 1131) P(px - 0.5, px + 0.5, 0, 0.57, 0.004, c.hierro); } P(627, 933, 2.555, 2.57, 0.005, c.hierro); P(1197, 1508, 2.555, 2.57, 0.005, c.hierro);
    // Vidriera tapiada, pintada de rosa y descascarada abajo
    P(630, 933, 0.57, 2.56, 0.012, t.tapiada); L.marco(v(630), v(933), 0.57, 2.56, t.malva, 0.1, 0.05); P(784, 791, 0.6, 2.5, 0.05, t.malva); P(640, 925, 2.1, 2.13, 0.03, t.malva); P(640, 925, 1.03, 1.06, 0.03, t.malva); P(622, 938, 0.49, 0.57, 0.09, t.malva);
    // Puerta celeste gastada
    P(995, 1130, 0.24, 2.56, 0.02, t.puertaVieja); L.marco(v(993), v(1132), 0.22, 2.56, c.azul, 0.13, 0.06); P(1012, 1118, 0.5, 0.53, 0.035, c.azul); P(993, 1135, 0, 0.22, 0.14, c.cemento);
    // Vidriera con cortinas y medio paño rosa
    P(1200, 1265, 0.57, 2.56, 0.012, t.cortinaGris); P(1265, 1338, 0.57, 2.56, 0.012, t.cortinaMarron); P(1346, 1482, 0.57, 2.56, 0.02, c.rosaPanel); for (const [a, b, m] of [[1197, 1202, c.azul], [1262, 1267, c.hierro], [1337, 1347, c.azul], [1481, 1494, c.azul]]) P(a, b, 0.57, 2.56, 0.05, m); P(1197, 1494, 0.55, 0.61, 0.06, c.azul); P(1197, 1500, 2.52, 2.56, 0.05, c.hierro); P(1192, 1506, 0.47, 0.55, 0.09, t.malva);
    P(1524, 1541, 1.35, 1.68, 0.03, c.hierro); P(1526, 1539, 1.38, 1.65, 0.035, t.malva);
    suelo(-32.9, -16, ZF, V.cordon, t.cemento, 4, 0.003); }
  bloque(-32.2, -16.01, Y, Y + 5.3, -27, ZL - 0.21, t.medianera, 5); bloque(-32.2, -15.93, Y + 5.3, Y + 5.42, -27, ZL - 0.2, c.blanco); bloque(-16.02, -15.98, Y + 1.2, Y + 1.65, 1.55, 1.8, c.negro);
  // Carnicería
  A.edificio(5.56, 14.5, 4.7, t.verde); A.pieza(5.56, 14.5, 4.68, 4.75, 0.05, c.cemento); A.pieza(5.56, 14.5, 0, 0.12, 0.012, c.cemento);
  { const v = (px) => 5.56 + (px - 62) * 0.01677, P = (a, b, h0, h1, sale, m, tam = 0) => A.pieza(v(a), v(b), h0, h1, sale, m, tam);
    A.marco(v(72), v(268), 0, 2.5, t.verde, 0.04, 0.05);
    P(331, 417, 1.08, 2.16, 0.012, c.vidrio); P(331, 372, 1.12, 2.12, 0.016, c.cortinaOscura); A.marco(v(331), v(417), 1.08, 2.16, c.sombra, 0.05, 0.02); for (let x = v(334); x < v(416); x += 0.1) A.pieza(x - 0.007, x + 0.007, 1.1, 2.14, 0.035, c.hierro); for (const h of [1.4, 1.8]) P(332, 416, h, h + 0.02, 0.036, c.hierro);
    P(307, 323, 1.72, 2.05, 0.07, c.negro); P(307, 323, 1.42, 1.7, 0.09, c.lavanda); P(306, 340, 0.04, 0.6, 0.04, c.chapaClara); P(309, 337, 0.08, 0.56, 0.05, c.lavanda); P(299, 312, 2.42, 2.5, 0.02, c.blanco);
    // Puerta de chapa blanca vidriada: dos hojas de tres paños
    P(501, 594, 0.03, 2.16, 0.03, c.oxido); for (const [a, b] of [[505, 546], [550, 591]]) { P(a, b, 0.05, 2.12, 0.05, c.blanco); for (const h of [0.72, 1.18, 1.64]) P(a + 5, b - 4, h, h + 0.4, 0.056, c.vidrioVerde); } P(546, 550, 0.05, 2.12, 0.056, c.hierro); P(552, 557, 1.1, 1.2, 0.09, c.negro);
    A.texto('CARNICERÍA', v(449), 3.3, 0.5, '#1d2320', 0.02, '800');
    for (let i = 0; i < 16; i++) { const a = 385 + azar() * 125, h = 2.55 + azar() * 0.35; P(a, a + 4 + azar() * 9, h, h + 0.02 + azar() * 0.09, 0.004, t.verdeGastado); } // pintura vieja debajo del cartel
    // Baldosas sueltas apoyadas en la pared
    for (const [px, w, h, g] of [[362, 0.5, 0.42, 0.1], [388, 0.62, 0.46, -0.12], [424, 0.5, 0.5, 0.2]]) { const o = bloque(-w / 2, w / 2, 0, h, -0.03, 0.03, t.losa, 1); o.position.set(v(px), Y + h * 0.46, ZF + 0.2); o.rotation.set(-0.5, g, g * 0.6); }
    // Base blanca del poste de la vereda
    barra([V.poste.x, Y, V.poste.z], [V.poste.x, Y + 3.3, V.poste.z], 0.175, c.blanco, 18, 0.158); }
  // Resto de la casa de adobe: muro alto mordido, muro bajo y escombro
  for (let i = 0; i < 15; i++) bloque(14.5, 15.45 + (azar() - 0.5) * 0.28 - (i > 12 ? 0.3 : 0), Y + i * 0.3, Y + (i + 1) * 0.3 + 0.01, ZF - 1.1, ZF - 0.02 - azar() * 0.12, t.barro, 2);
  for (let i = 0; i < 5; i++) bloque(15.2, 17.3 - i * 0.2 - azar() * 0.25, Y + i * 0.3, Y + (i + 1) * 0.3, ZF - 0.6, ZF + 0.12 - i * 0.05, t.barro, 2);
  for (let i = 0; i < 26; i++) { const w = 0.1 + azar() * 0.2, o = bloque(-w, w, -0.06, 0.06, -0.09, 0.09, t.barro, 1); o.position.set(14.8 + azar() * 3.6, Y + 0.05, ZF + 0.12 + azar() * 0.4); o.rotation.set(azar() * 0.5, azar() * 3, azar() * 0.4); }
  choque(14.5, 17.3, ZF - 0.5, ZF + 0.12); A.pieza(16.9, 17.7, 0, 2.45, 0.07, t.chapaVerde, 2, 0.3);
  A.pieza(15.6, X1 - 1.2, 0, 1.0, 0.0, t.adobe, 2, 0.35);
  for (let x = 15.6; x < X1 - 1.3; x += 1.9) { const y = 1.95 + azar() * 0.25; A.pieza(x, Math.min(x + 1.86, X1 - 1.2), 0.25, y, 0.04, t.chapaRoja, 2); A.pieza(x - 0.05, x + 0.06, 0, y + 0.15, 0.1, c.posteMadera); }
  A.pieza(27.6, 28.5, 0, 2.3, 0.3, t.ladrilloBlanco, 2, 0.4);

  // ---------- Vereda de enfrente ----------
  const B = frente(ZO, -1);
  // Salón largo con portón plegadizo
  B.edificio(-1.75, X1, 5.85, t.panel, 2, 14); B.pieza(-1.75, X1, 0, 3.1, 0.05, t.beige, 2); B.pieza(-1.75, X1, 0, 0.62, 0.08, c.zocalo);
  B.pieza(-1.75, X1, 5.6, 5.78, 0.22, c.negro); B.pieza(-1.9, X1, 5.78, 5.9, 0.4, c.blanco); B.pieza(-1.75, -1.45, 0, 6.1, 0.12, t.panel, 2);
  for (const x of [8.85, 17.8, 26.7, 35.8]) B.pieza(x - 0.1, x + 0.1, 0, 5.7, 0.14, c.negro);
  for (let i = 0; i < 4; i++) { const x = -1.05 + i * 0.8; B.pieza(x, x + 0.78, 0.05, 2.75, 0.1, c.blanco); B.pieza(x + 0.1, x + 0.68, 2.2, 2.62, 0.11, c.vidrio); B.pieza(x + 0.12, x + 0.66, 0.25, 2.05, 0.115, c.blanco); B.pieza(x + 0.775, x + 0.785, 0.05, 2.75, 0.12, c.hierro); }
  for (const [a, b] of [[9.3, 12], [18.2, 20.9], [27.2, 29.9]]) { B.ventana(a, b, 1.0, 2.95, c.blanco, 4, 1); B.pieza(a, b, 2.4, 2.46, 0.09, c.blanco); B.pieza(a - 0.1, b + 0.1, 0.92, 1.0, 0.16, c.blanco); }
  for (const x of [5.3, 14.8, 23.6]) B.pieza(x - 0.09, x + 0.09, 2.5, 2.9, 0.2, c.negro);
  // Casa colorada en obra: garaje abierto y hundido, puerta blanca grande, columnas sueltas con los hierros a la vista
  { const ZR = ZO + 2.2, R = frente(ZR, -1), G0 = -4.3;
    bloque(-9, G0, Y, Y + 3.1, ZR, ZR + 9, t.rojo, 2); bloque(G0, -1.75, Y + 2.72, Y + 3.1, ZR, ZR + 9, t.rojo, 2);
    bloque(G0 - 0.01, G0 + 0.03, Y, Y + 2.72, ZR + 0.12, ZR + 1.7, t.crema, 2); bloque(-1.82, -1.75, Y, Y + 2.72, ZR, ZR + 9, t.crema, 2); bloque(G0, -1.75, Y + 2.69, Y + 2.72, ZR + 0.05, ZR + 1.7, c.cemento);
    // Fondo del garaje: oscuro, con las dos hojas abiertas y una camioneta blanca guardada
    for (const [a, b, h0, h1] of [[G0, -3.85, 0, 2.72], [-2.15, -1.75, 0, 2.72], [-3.85, -2.15, 2.4, 2.72]]) bloque(a, b, Y + h0, Y + h1, ZR + 1.7, ZR + 1.8, t.crema, 2);
    bloque(G0 + 0.05, -1.8, Y - 0.01, Y + 0.004, ZR + 1.7, ZR + 8, c.sombra); bloque(G0 + 0.04, G0 + 0.06, Y, Y + 2.7, ZR + 1.8, ZR + 8, c.sombra); bloque(-1.86, -1.83, Y, Y + 2.7, ZR + 1.8, ZR + 8, c.sombra); bloque(G0, -1.75, Y + 2.6, Y + 2.68, ZR + 1.8, ZR + 8, c.sombra); bloque(G0, -1.75, Y, Y + 2.7, ZR + 7.9, ZR + 8, c.sombra);
    for (const [x, g] of [[-3.88, 0.12], [-2.12, -0.12]]) { const h = bloque(-0.02, 0.02, Y + 0.05, Y + 2.38, -0.85, 0, t.crema, 2); h.position.x = x; h.position.z = ZR + 1.27; h.rotation.y = g; }
    bloque(-3.6, -2.15, Y + 0.42, Y + 2.15, ZR + 2.9, ZR + 7, c.furgon); bloque(-3.6, -2.15, Y + 0.3, Y + 0.45, ZR + 2.82, ZR + 3, c.negro); bloque(-2.89, -2.87, Y + 0.5, Y + 2.1, ZR + 2.885, ZR + 2.9, c.negro);
    for (const [a, b] of [[-3.45, -2.98], [-2.78, -2.3]]) bloque(a, b, Y + 1.4, Y + 1.95, ZR + 2.88, ZR + 2.9, c.vidrio); for (const x of [-3.57, -2.26]) bloque(x, x + 0.08, Y + 0.75, Y + 1.15, ZR + 2.88, ZR + 2.9, c.rojoOscuro); for (const x of [-3.4, -2.55]) bloque(x, x + 0.2, Y, Y + 0.42, ZR + 3.1, ZR + 3.7, c.negro);
    // Puerta de chapa blanca y caño de desagüe
    R.pieza(-6.4, -4.62, 0.02, 2.5, 0.03, c.lavanda); R.marco(-6.44, -4.58, 0, 2.54, c.rojoOscuro, 0.05, 0.04); R.pieza(-5.35, -5.32, 0.05, 2.48, 0.036, c.cemento); barra([-8.72, Y, ZR - 0.08], [-8.72, Y + 2.95, ZR - 0.08], 0.055, c.blanco, 10);
    const hierros = (x, z, h) => { for (const [a, b] of [[-0.09, -0.09], [0.09, -0.09], [-0.09, 0.09], [0.09, 0.09]]) barra([x + a, Y + h, z + b], [x + a * 1.2, Y + h + 0.24, z + b], 0.007, c.hierro, 4); };
    for (const x of [-5.7, -8.4]) { bloque(x - 0.16, x + 0.16, Y, Y + 2.75, ZO - 0.1, ZO + 0.22, t.rojo, 2); hierros(x, ZO + 0.06, 2.75); } bloque(-2.2, -1.92, Y, Y + 2.05, ZO - 0.05, ZO + 0.23, c.cemento); hierros(-2.06, ZO + 0.09, 2.05);
    // Piso de arriba, más atrás: revoque gris, caños, aire y ladrillos apilados
    bloque(-7.6, -1.75, Y + 3.1, Y + 4.75, ZR + 1.9, ZR + 9, t.crema, 2); bloque(-7.65, -1.75, Y + 4.75, Y + 4.8, ZR + 1.8, ZR + 9, t.zinc, 2); for (const x of [-3.55, -5.55, -7.35]) barra([x, Y + 3.1, ZR + 1.85], [x, Y + 4.65, ZR + 1.85], 0.035, c.blanco);
    bloque(-3.25, -2.5, Y + 3.1, Y + 3.68, ZR + 1.2, ZR + 1.5, c.blanco); for (let h = 3.18; h < 3.64; h += 0.09) bloque(-3.2, -2.55, Y + h, Y + h + 0.035, ZR + 1.19, ZR + 1.2, c.hierro);
    for (let f = 0; f < 5; f++) for (let k = 0; k < 4 - (f === 4 ? 1 : 0); k++) bloque(-5.45 + k * 0.28, -5.19 + k * 0.28, Y + 3.1 + f * 0.19, Y + 3.28 + f * 0.19, ZR + 0.7, ZR + 1.25, c.ladrilloHueco);
    // Contrapiso, tierra y vereda vieja
    suelo(-4.45, -1.75, ZC + 1.6, ZR + 1.7, t.tierra, 2, 0.006); suelo(-7.6, -4.5, ZO - 0.1, ZR, c.cemento, 0, 0.012); suelo(-5.8, -2.3, ZC + 1.2, ZC + 2.5, t.losa, 0.6, 0.014); }
  // Paredón bajo de ladrillo y galpón de atrás
  bloque(-20.2, -9, Y, Y + 1.95, ZO + 1.6, ZO + 1.85, t.ladrilloSucio, 2); for (let x = -19.8; x < -9; x += 2.1) bloque(x - 0.07, x + 0.07, Y, Y + 2, ZO + 1.53, ZO + 1.6, c.cemento);
  bloque(-20.2, -14.4, Y, Y + 4.4, ZO + 7, ZO + 16, t.gris, 2); { const f = new THREE.Shape([[-20.2, 0], [-14.4, 0], [-20.2, 2.6]].map(([x, y]) => new THREE.Vector2(x, y))); const o = poner(new THREE.ExtrudeGeometry(f, { depth: 9, bevelEnabled: false }), t.gris, 0, Y + 4.4, ZO + 7); o.receiveShadow = true; barra([-14.2, Y + 4.42, ZO + 6.95], [-20.3, Y + 7.15, ZO + 6.95], 0.07, c.blanco); }
  bloque(-14.4, -11.8, Y, Y + 3.5, ZO + 8, ZO + 13, t.blanco, 2); for (const x of [-13.7, -12.6]) bloque(x, x + 0.4, Y + 1.8, Y + 2.2, ZO + 7.98, ZO + 8, c.vidrio); poner(new THREE.CylinderGeometry(0.62, 0.62, 1.15, 20), c.cemento, -12.7, Y + 4.1, ZO + 9);
  // Veterinaria: ladrillo a la vista, pilastras oliva con paños pintados a la cal, cornisas y aberturas de madera
  { const v = (px) => -20.2 - (px - 65) * 0.01189, P = (a, b, h0, h1, sale, m, tam = 0) => B.pieza(v(b), v(a), h0, h1, sale, m, tam);
    B.edificio(-34.7, -20.2, 5.9, t.ladrilloOliva, 2, 12);
    for (const [a, b] of [[75, 265], [1065, 1283]]) P(a, b, 0.86, 4.15, 0.03, t.ladrilloCal, 2); for (const [a, b] of [[320, 497], [597, 752], [848, 1020]]) P(a, b, 3.38, 4.15, 0.03, t.ladrilloCal, 2); P(200, 220, 1.9, 4.1, 0.035, t.ladrilloOliva, 2);
    P(60, 1290, 4.15, 4.25, 0.12, t.ladrilloOliva, 2); P(65, 1285, 4.25, 4.62, 0.05, t.blanco, 2); P(60, 1290, 4.62, 4.76, 0.14, t.ladrilloOliva, 2); P(55, 1295, 4.76, 4.9, 0.26, t.ladrilloOliva, 2); P(65, 1285, 4.9, 5.9, 0.02, t.ladrilloSucio, 2);
    for (let i = 0; i < 26; i++) { const a = 65 + i * 46; P(a, a + 46, 5.9, 5.94 + azar() * 0.1, 0.03, t.ladrilloSucio, 2); } // coronamiento desparejo
    for (const [a, b] of [[60, 597], [752, 1290]]) { P(a, b, 0.76, 0.88, 0.12, t.ladrilloOliva, 2); P(a, b, 0, 0.27, 0.09, t.ladrilloSucio, 2); P(a, b, 0.27, 0.76, 0.05, a > 700 ? t.ladrilloSucio : t.ladrilloCal, 2); } P(765, 1045, 0.3, 0.7, 0.056, t.ladrilloCal, 2);
    B.texto('VETERINARIA', v(413), 0.5, 0.4, '#23262a', 0.06, '800');
    for (const [a, b, vidrio] of [[320, 497, c.vidrio], [848, 1020, c.vidrioVerde]]) { // guillotina: arriba el paño claro, abajo el oscuro
      P(a, b, 0.98, 3.38, 0.04, c.guinda); for (const [h0, h1, m, col] of [[1.12, 2.06, c.vidrio, c.guinda], [2.24, 3.26, vidrio, c.maderaClara]]) for (const k of [0, 1]) { const w = (b - a - 26) / 2, x = a + 10 + k * (w + 6); P(x - 3, x + w + 3, h0 - 0.04, h1 + 0.04, 0.055, col); P(x + 2, x + w - 2, h0, h1, 0.062, m); if (h0 < 2) P(x, x + w, 1.57, 1.61, 0.07, col); }
      P(a, b, 2.09, 2.2, 0.09, c.guinda); P(a - 8, b + 8, 0.9, 0.98, 0.17, c.cemento); }
    P(597, 752, 0.1, 3.38, 0.03, c.maderaClara); for (const [a, b] of [[610, 670], [679, 740]]) { P(a, b, 2.92, 3.28, 0.04, c.vidrio); P(a - 5, b + 5, 0.14, 2.8, 0.05, c.maderaClara); P(a + 3, b - 3, 1.0, 1.82, 0.056, c.cortina); P(a + 3, b - 3, 1.88, 2.7, 0.056, c.cortina); for (const k of [0, 1]) P(a + 7 + k * 25, a + 25 + k * 25, 0.3, 0.85, 0.06, c.posteMadera); } P(673, 676, 0.14, 2.8, 0.056, c.negro); P(597, 752, 2.8, 2.88, 0.08, c.maderaClara); P(590, 760, 0, 0.1, 0.25, c.cemento);
    P(765, 840, 2.28, 2.8, 0.34, c.blanco); P(772, 815, 2.33, 2.74, 0.35, c.hierro); P(195, 218, 1.7, 1.98, 0.09, c.blanco); P(70, 112, 0.15, 0.68, 0.11, c.lavanda);
    for (const px of [292, 1043]) { P(px - 7, px + 7, 2.65, 2.9, 0.2, c.negro, 0); P(px - 2, px + 2, 2.9, 3.05, 0.14, c.negro); }
    bloque(-35.5, -34.72, Y, Y + 2.3, ZO, ZO + 0.5, t.ladrilloCal, 2); bloque(-35.55, -34.72, Y + 2.3, Y + 2.38, ZO - 0.06, ZO + 0.55, t.ladrilloOliva, 2); }
  // Portón de chapa, paredón y casa de ladrillo de la esquina
  B.pieza(-40.4, -35.6, 0, 2.2, 0.03, t.zinc, 2, 0.03); for (const x of [-40.4, -38, -35.5]) B.pieza(x - 0.1, x + 0.1, 0, 2.6, 0.1, c.posteMadera);
  B.pieza(-50.3, -40.5, 0, 1.9, 0, t.crema, 2, 0.2); bloque(-49, -42, Y, Y + 3, ZO + 9, ZO + 15, t.gris, 2);
  B.pieza(-54.5, -50.3, 0, 2.9, 0, t.crema, 2, 0.3); B.ventana(-53.6, -51.5, 0.05, 2.3, c.blanco, 6, 2, c.azul);
  B.edificio(X0, -54.5, 6.2, t.ladrilloRojo, 2, 12); B.pieza(X0, -54.5, 4.7, 4.85, 0.06, t.ladrilloRojo, 2); B.pieza(X0, -54.5, 6.1, 6.3, 0.08, t.ladrilloRojo, 2); B.pieza(X0, -54.5, 0, 0.6, 0.05, c.cemento); B.ventana(-66.6, -65.2, 1.1, 3, c.madera);

  // ---------- Más allá de las esquinas ----------
  A.edificio(47, 62, 5.2, t.ladrilloRojo, 2, 14); A.pieza(47, 62, 4.4, 4.6, 0.12, t.ladrilloRojo, 2); A.pieza(48.6, 50.4, 0, 2.7, 0.05, c.blanco);
  B.edificio(47, 63, 4.4, t.blanco, 2, 14); for (const x of [49, 53, 57]) B.ventana(x, x + 1.3, 1, 2.8, c.blanco); B.pieza(47, 63, 0, 0.7, 0.04, t.rosa, 2);
  suelo(46, 130, 0, V.cordon, t.losa); suelo(46, 130, ZC, ZO + 1, t.losa);
  for (let x = 64, i = 0; x < 118; i++) { const w = 9 + azar() * 6, m = [t.crema, t.gris, t.blanco, t.beige]; A.edificio(x, x + w, 3.2 + azar() * 1.6, m[i % 4], 2, 10); B.edificio(x, x + w - 1, 3.2 + azar() * 1.8, m[(i + 2) % 4], 2, 10); x += w + 1; }
  bloque(-96, -84, Y, Y + 4.2, ZO + 1, ZO + 9, t.gris, 2); { const techo = poner(new THREE.CylinderGeometry(0.01, 5.2, 2.2, 4, 1), t.zinc, -90, Y + 5.3, ZO + 5); techo.rotation.y = PI / 4; techo.scale.set(1.7, 1, 1.1); }
  bloque(-79, -78, CALLE, Y, -90, 110, c.cordon); bloque(-97, -95, Y, Y + 1, 10, 12, c.blanco); { const o = poner(new THREE.CylinderGeometry(0.2, 0.55, 4.5, 4), c.blanco, -96, Y + 3.2, 11); o.rotation.y = PI / 4; }

  // ---------- Árboles: troncos aparte y todas las hojas en un solo dibujo ----------
  const ramo = crearRamo(lienzo), hojas = [], sombra = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: lienzo(64, 64, (g) => { const q = g.createRadialGradient(32, 32, 2, 32, 32, 32); q.addColorStop(0, 'rgba(25,20,15,.4)'); q.addColorStop(1, 'rgba(25,20,15,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }) });
  const manchasPiso = [];
  const mancha = (x, y, z, w, d) => manchasPiso.push([x, y, z, w, d]);
  const arbol = (x, z, alto, copa, n, tono = 0, pisable = true) => {
    const r = alto * 0.018 + 0.03, h = alto * 0.42, cima = [x + (azar() - 0.5) * 0.3, Y + h, z]; barra([x, Y - 0.1, z], cima, r, c.tronco, 8, r * 0.75);
    for (let i = 0; i < 6; i++) { const q = i * 1.05 + azar(); barra(cima, [cima[0] + Math.cos(q) * copa * 0.6, Y + alto * (0.68 + azar() * 0.2), z + Math.sin(q) * copa * 0.6], r * 0.5, c.tronco, 5, r * 0.2); }
    for (let i = 0; i < n; i++) { const q = azar() * PI * 2, f = Math.acos(2 * azar() - 1), R = Math.cbrt(0.25 + 0.75 * azar()); hojas.push([cima[0] + Math.sin(f) * Math.cos(q) * R * copa, Y + alto * 0.74 + Math.cos(f) * R * alto * 0.3, z + Math.sin(f) * Math.sin(q) * R * copa, 0.34 + azar() * 0.2 + copa * 0.05, tono]); }
    if (pisable) { choque(x - 0.12, x + 0.12, z - 0.12, z + 0.12); mancha(x + 0.6, Y + 0.02, z - 0.5, copa * 2.6, copa * 2); }
  };
  for (const [x, z, a, k, n, o] of [[-52.5, 4.3, 4.2, 1.4, 260, 1], [-60.5, 4.2, 4.2, 1.6, 260, 0], [17.5, 4.0, 3.4, 1.2, 260, 2], [22, 4.0, 3.6, 1.3, 260, 0], [30, 4.0, 4, 1.6, 300, 2], [34, 4.1, 3.6, 1.3, 240, 0],
    [-11.5, ZC + 1.3, 8.2, 3.6, 1500, 0], [-31.9, ZC + 1.6, 4.4, 1.3, 260, 1], [-24, ZC + 1.7, 8.6, 3.5, 1300, 0], [-43.4, ZC + 1.3, 3.8, 1.2, 240, 1], [-46.8, ZC + 1.3, 3.8, 1.2, 240, 0], [-60, ZC + 1.2, 5, 1.8, 300, 0]]) arbol(x, z, a, k, n, o);
  for (let i = 0; i < 26; i++) arbol(-84 - azar() * 38, -45 + azar() * 95, 5 + azar() * 6, 2.2 + azar() * 1.8, 90, i % 3, false);
  for (let x = 50; x < 115; x += 9) { arbol(x, 4, 4.5, 1.8, 90, 2, false); arbol(x + 4, ZC + 1.2, 4.5, 1.8, 90, 0, false); }
  for (let i = 0; i < 9; i++) arbol(16 + azar() * 18, -4 - azar() * 12, 4 + azar() * 3, 1.8, 90, 0, false);
  // ---------- Entrada de al lado de la agencia (157): portón abierto, huella de pasto y garaje al fondo ----------
  {
    const X1L = -15.4, XP = -11, XM = -7.4, XA = -6.3, ZG = -29.5; // pilar izquierdo, paredón, puerta negra, agencia, garaje
    suelo(-16, XA, -48, ZF - 0.1, t.pasto, 3); bloque(X1L, XP, Y - 0.1, Y + 0.012, ZF - 0.25, ZF + 0.1, c.cemento);
    // Dos huellas de tierra que doblan apenas hacia el garaje
    for (const lado of [-0.72, 0.72]) {
      const g = new THREE.PlaneGeometry(1, 1, 3, 60), p = g.attributes.position, uv = g.attributes.uv;
      for (let i = 0; i < p.count; i++) { const u = 0.5 - p.getY(i), z = ZF - 0.25 + u * (ZG - ZF + 0.25), borde = Math.abs(p.getX(i)) > 0.4 ? (azar() - 0.5) * 0.16 : 0; p.setXYZ(i, -13.05 + lado + p.getX(i) * 0.62 + borde + Math.sin(u * PI) * 0.7 + u * 0.7, Y + 0.012, z); uv.setXY(i, p.getX(i) / 2, z / 2); }
      g.computeVertexNormals(); poner(g, t.tierra).material.side = THREE.DoubleSide;
    }
    // Vereda: dos franjas de baldosa gris entre las losas rojas
    for (const [a, b] of [[-14, -12.55], [-12.05, -10.75]]) {
      bloque(a, b, Y - 0.05, Y + 0.004, ZF + 0.1, V.cordon, t.baldosa, 2);
      for (let z = ZF + 0.5; z < V.cordon; z += 0.4) bloque(a, b, Y, Y + 0.0055, z, z + 0.014, c.hierro);
      for (const u of [0.25, 0.5, 0.75]) { const x = a + (b - a) * u; bloque(x - 0.007, x + 0.007, Y, Y + 0.0055, ZF + 0.1, V.cordon, c.hierro); }
    }
    // Pilares con tapa, paredón celeste grisáceo y puerta negra
    const pilar = (a, b) => { bloque(a, b, Y, Y + 2.1, ZF - 0.45, ZF + 0.06, t.celeste, 2); bloque(a - 0.07, b + 0.07, Y + 2.1, Y + 2.17, ZF - 0.52, ZF + 0.13, c.cemento); bloque(a - 0.03, b + 0.03, Y + 2.17, Y + 2.3, ZF - 0.48, ZF + 0.09, t.celeste, 2); };
    pilar(-15.98, X1L); pilar(XP, XP + 0.6); bloque(XP + 0.6, XM, Y, Y + 2, ZF - 0.2, ZF, t.celeste, 2); bloque(XP + 0.6, XM, Y + 2, Y + 2.04, ZF - 0.23, ZF + 0.03, c.cemento);
    A.texto('157', XP + 0.42, 1.72, 0.17, '#1c1d1f', 0.065);
    bloque(XM, XA, Y + 0.12, Y + 2.1, ZF - 0.1, ZF - 0.04, c.negro); bloque(XM, XA, Y, Y + 0.12, ZF - 0.2, ZF + 0.12, c.rojoOscuro); for (let x = XM + 0.1; x < XA; x += 0.16) bloque(x, x + 0.02, Y + 0.12, Y + 2.1, ZF - 0.04, ZF - 0.02, c.hierro);
    // Hojas del portón abiertas hacia adentro
    const hojaPorton = (x, giro) => { const g = new THREE.Group(); g.position.set(x, 0, ZF - 0.4); g.rotation.y = giro; cuadra.add(g); bloque(0, 2.15, Y + 0.08, Y + 1.98, -0.025, 0.025, c.chapaOscura, 0, g); for (let u = 0; u < 2.15; u += 0.11) for (const z of [-0.032, 0.032]) bloque(u, u + 0.018, Y + 0.08, Y + 1.98, z - 0.006, z + 0.006, c.negro, 0, g); };
    hojaPorton(X1L, 1.25); hojaPorton(XP + 0.05, PI / 2);
    // Casa rosada: corre hacia el fondo detrás de la agencia, con galería y un cuerpo que sobresale
    bloque(-6.6, -6.27, Y, Y + 4.25, -14, ZF - 0.42, t.rosaClaro, 2); bloque(-6.68, -6.1, Y + 4.25, Y + 4.36, -14, ZF - 0.42, c.negro);
    const ventanaLado = (z0, z1, x) => { bloque(x - 0.03, x, Y + 1.1, Y + 2.3, z0, z1, c.vidrio); for (const [a, b, h0, h1] of [[z0 - 0.06, z0, 1.04, 2.36], [z1, z1 + 0.06, 1.04, 2.36], [z0, z1, 1.04, 1.1], [z0, z1, 2.3, 2.36]]) bloque(x - 0.05, x, Y + h0, Y + h1, a, b, c.madera); };
    ventanaLado(-3.8, -2.6, -6.6); bloque(-6.95, -6.6, Y + 2.35, Y + 2.95, -1.9, -0.9, c.blanco); bloque(-6.96, -6.95, Y + 2.41, Y + 2.89, -1.8, -1.2, c.hierro);
    { const techo = bloque(-1.65, 1.65, -0.05, 0.05, -4.2, 4.2, c.negro); techo.position.set(-8.1, Y + 2.85, -9.6); techo.rotation.z = 0.17; }
    for (const z of [-5.6, -8.2, -10.8, -13.5]) barra([-9.55, Y, z], [-9.55, Y + 2.6, z], 0.06, c.madera); bloque(-9.7, -6.6, Y, Y + 0.08, -13.8, -5.4, c.rojoOscuro); bloque(-6.64, -6.6, Y, Y + 2.7, -13.8, -5.4, t.rojo, 2); ventanaLado(-8.6, -7.2, -6.64); ventanaLado(-12.4, -11, -6.64);
    bloque(-9.7, -2, Y, Y + 3.9, -22, -13.9, t.rosaClaro, 2); bloque(-9.8, -1.9, Y + 3.9, Y + 4, -22.1, -13.8, c.negro); ventanaLado(-18, -16.6, -9.7);
    // Garaje del fondo, con el portón abierto
    bloque(-14.3, -10.4, Y, Y + 2.9, ZG - 6, ZG, t.rosa, 2); bloque(-13.7, -11, Y, Y + 2.3, ZG, ZG + 0.02, c.negro); bloque(-14.4, -10.3, Y + 2.9, Y + 3, ZG - 6.1, ZG + 0.1, c.cemento);
    bloque(-24, 4, Y, Y + 2.2, ZG - 8, ZG - 7.8, t.gris, 2);
    // Árboles y cerco verde contra la medianera
    for (const [z, a, k, n] of [[-1.6, 6, 1.9, 520], [-4.2, 5.6, 1.9, 480], [-9, 5, 1.8, 420], [-14, 5.4, 2, 420], [-20, 5.4, 2, 380]]) { arbol(-15.2, z, a, k, n, 0); barra([-15.2, Y - 0.1, z], [-14.7, Y + a * 0.6, z - 0.5], 0.07, c.tronco, 6, 0.03); }
    for (let i = 0; i < 900; i++) { const z = -5.5 - azar() * 20, h = 1.3 + Math.sin(z * 1.3) * 0.45; hojas.push([-15.35 + azar() * (0.8 + Math.sin(z * 0.9) * 0.3), Y + 0.1 + azar() * h, z, 0.42, 0]); }
    // Sauce y monte detrás del garaje
    for (let i = 0; i < 70; i++) { const q = azar() * PI * 2, R = 0.8 + azar() * 2.3, x = -9.2 + Math.cos(q) * R, z = ZG - 4 + Math.sin(q) * R, alto = 7.6 - R * R * 0.22, largo = 2 + azar() * 2.6; for (let k = 0; k < 14; k++) hojas.push([x + Math.cos(q) * k * 0.02, Y + alto - (k / 13) * largo, z + (azar() - 0.5) * 0.2, 0.42, 1]); }
    barra([-9.2, Y, ZG - 4], [-9.2, Y + 6, ZG - 4], 0.22, c.tronco, 8, 0.1);
    for (const x of [-21, -17, -13, -5, -1]) arbol(x, ZG - 11 - azar() * 4, 6.5 + azar() * 2, 2.8, 260, 0, false);
    // Tronco cortado del cantero y desagüe del cordón
    barra([-6.45, Y, V.canteros + 0.1], [-6.5, Y + 1.15, V.canteros + 0.05], 0.07, c.tronco, 9, 0.06);
    { const o = poner(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 14), c.negro, -9.2, Y - 0.07, V.cordon + 0.15); o.rotation.x = PI / 2; }
    // Hojas secas en la vereda de la carnicería
    for (let i = 0; i < 420; i++) { const q = azar() * PI * 2, R = Math.sqrt(azar()); hojas.push([12.4 + Math.cos(q) * R * 1.3, Y + 0.02 + azar() * 0.03, 3.5 + Math.sin(q) * R * 0.45, 0.16, 2]); } for (let i = 0; i < 120; i++) hojas.push([8.9 + azar() * 3, Y + 0.02 + azar() * 0.08, 4.85 + azar() * 0.3, 0.15, 0]);
    // Se puede entrar caminando hasta el garaje
    choque(-90, -16, ZG - 30, ZF); choque(-16, X1L, ZF - 0.45, ZF + 0.06); choque(X1L, X1L + 0.75, ZF - 2.5, ZF - 0.4); choque(XP, XP + 0.12, ZF - 2.6, ZF); choque(XP, XA, ZF - 0.45, ZF + 0.06);
    choque(-15.5, -14.6, -25.5, -5.5); choque(-9.7, -6.6, -22, -5.4); choque(-6.6, 90, ZG - 30, M.sala.fondo); choque(-90, 90, ZG - 30, ZG); choque(-6.6, M.sala.izq, M.sala.fondo - 1, ZF);
  }
  { const g = new THREE.PlaneGeometry(1, 1), copas = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: 0.95, side: THREE.DoubleSide, alphaTest: 0.5, map: ramo }), hojas.length), o = new THREE.Object3D(), color = new THREE.Color();
    hojas.forEach(([x, y, z, s, tono], i) => { o.position.set(x, y, z); o.rotation.set(azar() * 6, azar() * 6, azar() * 6); o.scale.setScalar(s); o.updateMatrix(); copas.setMatrixAt(i, o.matrix);
      color.setHSL([0.24, 0.2, 0.13][tono] + azar() * 0.03, 0.36 + azar() * 0.12, 0.24 + azar() * 0.17); copas.setColorAt(i, color); });
    copas.frustumCulled = false; cuadra.add(copas); }

  // Palmeras pindó de la vereda de enfrente
  const palma = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.9, alphaTest: 0.45, map: lienzo(128, 512, (g) => {
    g.clearRect(0, 0, 128, 512); g.strokeStyle = '#8c9a45'; g.lineWidth = 7; g.beginPath(); g.moveTo(64, 0); g.lineTo(64, 512); g.stroke();
    for (let y = 6; y < 505; y += 7) for (const s of [-1, 1]) { g.strokeStyle = `hsl(${66 + azar() * 22} ${34 + azar() * 14}% ${30 + azar() * 18}%)`; g.lineWidth = 4; g.beginPath(); g.moveTo(64, y); g.lineTo(64 + s * (22 + 40 * Math.sin(((y + 30) / 545) * PI)), y - 26 - azar() * 14); g.stroke(); }
  }) });
  const palmera = (x, z, alto) => {
    const cima = Y + alto; barra([x, Y - 0.1, z], [x + 0.05, cima, z], 0.15, c.tronco, 10, 0.11); for (let y = 0.25; y < alto; y += 0.28) poner(new THREE.TorusGeometry(0.13, 0.014, 5, 12), c.posteMadera, x + 0.02, Y + y, z).rotation.x = PI / 2;
    for (let i = 0; i < 20; i++) {
      const largo = 1.7 + azar() * 0.6, sube = 0.25 + azar() * 1.0, g = new THREE.PlaneGeometry(0.85, largo, 2, 8), p = g.attributes.position;
      for (let k = 0; k < p.count; k++) { const u = p.getY(k) / largo + 0.5, lado = p.getX(k); p.setXYZ(k, lado, sube * u * 1.6 - 2.1 * u * u - Math.abs(lado) * 0.55, u * largo * (0.95 - 0.25 * u)); }
      g.computeVertexNormals(); poner(g, palma, x + 0.05, cima - 0.1, z).rotation.y = i * 2.4;
    }
    suelo(x - 0.45, x + 0.45, z - 0.4, z + 0.4, t.adobe, 2, 0.008); choque(x - 0.18, x + 0.18, z - 0.18, z + 0.18); mancha(x + 0.4, Y + 0.02, z - 0.3, 3.4, 2.4);
  };
  for (const [x, a] of [[2.9, 3.3], [7.9, 2.7], [13.2, 3], [18.6, 2.9], [24.2, 3.2], [30.2, 2.8]]) palmera(x, ZC + 1.15, a + 0.5);

  // ---------- Postes, luces y cables ----------
  const cable = (a, b, cae) => { let p = a; for (let i = 1; i <= 8; i++) { const u = i / 8, q = a.map((n, k) => n + (b[k] - n) * u); q[1] -= cae * 4 * u * (1 - u); barra(p, q, 0.014, c.cable, 4); p = q; } };
  const poste = (x, z, alto, material, luz) => {
    barra([x, Y - 0.1, z], [x, Y + alto, z], 0.13, material, 10, 0.1); choque(x - 0.16, x + 0.16, z - 0.16, z + 0.16);
    if (luz) { const s = z > 10 ? -1 : 1; barra([x, Y + alto - 0.3, z], [x, Y + alto + 0.7, z + s * 1.7], 0.035, c.poste); const l = bloque(-0.12, 0.12, 0, 0.09, -0.3, 0.3, c.hierro); l.position.set(x, Y + alto + 0.74, z + s * 1.95); }
  };
  poste(-32.9, 4.7, 7.6, c.posteMadera); barra([-32.9, Y, 4.7], [-32.9, Y + 3.1, 4.7], 0.142, c.pintado, 12, 0.125); poste(-39.9, 4.75, 7.6, c.posteMadera); barra([-50.4, Y, 4.6], [-48, Y + 1.65, 4.63], 0.045, c.negro); cable([-48, Y + 1.65, 4.63], [-39.9, Y + 7, 4.75], 0); choque(-50.5, -49.3, 4.55, 4.7); poste(-62, 4.6, 7.6, c.posteMadera, true); poste(35, 4.5, 7.6, c.posteMadera); poste(35.6, 4.5, 5.6, c.poste, true);
  poste(1.4, ZC + 0.6, 6.2, c.poste, true); poste(-36.2, ZC + 0.6, 6.2, c.poste, true); poste(-63, ZC + 0.6, 6.2, c.poste); poste(33.5, ZC + 0.6, 6.2, c.poste);
  const tendido = (xs, z, h) => { for (let i = 1; i < xs.length; i++) for (const [dy, dz] of [[0, 0], [-0.32, 0.05], [-0.42, -0.05]]) cable([xs[i - 1], Y + h + dy, z + dz], [xs[i], Y + h + dy, z + dz], 0.015 * Math.abs(xs[i] - xs[i - 1])); };
  tendido([-62, -39.9, -32.9, V.poste.x, 35], 4.55, 7.2); tendido([-63, -36.2, 1.4, 33.5], ZC + 0.6, 6);
  cable([V.poste.x, Y + 7, 4.5], [1.4, Y + 5.9, ZC + 0.6], 0.4); cable([-2.2, 4.0, ZF], [V.poste.x, Y + 6.9, 4.2], 0.2);

  // ---------- Autos estacionados, sin marca ni patente ----------
  const perfil = (pts, ancho, material, padre, bisel = 0.05) => { const f = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), g = new THREE.ExtrudeGeometry(f, { depth: ancho - bisel * 2, bevelSize: bisel, bevelThickness: bisel, bevelSegments: 2, steps: 1 }); return poner(g, material, 0, 0, -ancho / 2 + bisel, padre); };
  const gris = mat('#cfd2d4', 0.3), goma = mat('#1b1b1c', 0.9), llanta = mat('#a9adb0', 0.35, { metalness: 0.5 }), farol = mat('#a3202a', 0.3), optica = mat('#dfe6ea', 0.15);
  const auto = (x, z, giro, tipo, pintura = gris) => {
    const g = new THREE.Group(); g.position.set(x, CALLE, z); g.rotation.y = giro; cuadra.add(g);
    const camioneta = tipo === 'camioneta', L = camioneta ? 2.55 : 2.1, eje = camioneta ? 1.55 : 1.27, R = camioneta ? 0.37 : 0.32;
    if (camioneta) { perfil([[-L, 0.45], [L, 0.45], [L, 0.95], [L - 0.12, 1.05], [1.15, 1.12], [-L, 1.12]], 1.75, pintura, g); perfil([[1.1, 1.1], [0.5, 1.68], [-0.62, 1.7], [-0.72, 1.1]], 1.52, c.vidrio, g); perfil([[0.52, 1.66], [0.42, 1.76], [-0.6, 1.76], [-0.66, 1.66]], 1.5, pintura, g); bloque(-2.45, -0.8, 1.1, 1.19, -0.72, 0.72, goma, 0, g); bloque(L - 0.1, L + 0.1, 0.4, 0.68, -0.85, 0.85, goma, 0, g); for (const [a, b] of [[-0.72, -0.62], [0.05, 0.12]]) bloque(a, b, 1.1, 1.7, -0.775, 0.775, pintura, 0, g); }
    else { perfil([[-L, 0.32], [L, 0.32], [L, 0.62], [L - 0.15, 0.78], [1.0, 0.95], [-L + 0.08, 1.0], [-L, 0.7]], 1.72, pintura, g); perfil([[1.0, 0.93], [0.25, 1.42], [-1.3, 1.43], [-1.95, 0.97]], 1.46, c.vidrio, g); perfil([[0.28, 1.39], [0.15, 1.47], [-1.3, 1.47], [-1.42, 1.38]], 1.4, pintura, g); bloque(-0.42, -0.34, 0.93, 1.44, -0.745, 0.745, goma, 0, g); }
    for (const a of [-eje, eje]) for (const s of [-1, 1]) { const w = poner(new THREE.CylinderGeometry(R, R, 0.22, 20), goma, a, R, s * 0.79, g); w.rotation.x = PI / 2; const q = poner(new THREE.CylinderGeometry(R * 0.62, R * 0.62, 0.23, 10), llanta, a, R, s * 0.795, g); q.rotation.x = PI / 2; }
    for (const s of [-1, 1]) { const y = camioneta ? 0.85 : 0.72; bloque(-L - 0.055, -L + 0.12, y, y + 0.16, s * 0.72 - 0.13, s * 0.72 + 0.13, farol, 0, g); bloque(L - 0.14, L + 0.055, y - 0.18, y - 0.03, s * 0.66 - 0.17, s * 0.66 + 0.17, optica, 0, g); }
    choque(x - L, x + L, z - 0.95, z + 0.95); mancha(x, CALLE + 0.012, z, L * 2.5, 2.7);
  };
  auto(M.auto.x, M.auto.z, PI, 'auto', mat('#2c5c8f', 0.28)); // el que viene a asegurar el cliente
  auto(24, 6.5, 0, 'auto'); auto(-15.5, ZC - 1.25, 0, 'camioneta'); auto(-57.5, ZC - 1.15, PI, 'auto');

  // Sombras suaves de árboles y autos
  { const o = new THREE.Object3D(), todas = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), sombra, manchasPiso.length); manchasPiso.forEach(([x, y, z, w, d], i) => { o.position.set(x, y, z); o.rotation.x = -PI / 2; o.scale.set(w, d, 1); o.updateMatrix(); todas.setMatrixAt(i, o.matrix); }); todas.frustumCulled = false; cuadra.add(todas); }
  choque(-90, 90, ZO, ZO + 30);
  return cuadra;
}
