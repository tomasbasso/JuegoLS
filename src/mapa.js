// Vista aérea inventada de unos campos, para marcar los lotes en la pantalla de Tomi, y la nota con las coordenadas.
const W = 960, H = 532, METROS = 3; // metros por píxel
const CENTRO = { lat: -36.2, lon: -64.3 }; // zona aproximada; los lotes no existen
let semilla = 77;
const azar = () => ((semilla = (semilla * 16807) % 2147483647) / 2147483647);

export const LOTES = [
  [14, 14, 150, 236, '#8c9a4d', 0], [172, 14, 146, 236, '#b79c62', 0], [346, 14, 282, 110, '#6d8a45', 1], [346, 132, 282, 118, '#a78a58', 1],
  [656, 14, 290, 236, '#7d9450', 1], [14, 278, 304, 240, '#c0a56c', 1], [464, 278, 164, 240, '#5f7f40', 0], [656, 278, 140, 240, '#94a058', 0],
].map(([x, y, w, h, color, acostado], i) => ({ nombre: `Lote ${i + 1}`, x, y, w, h, color, acostado, ha: Math.round((w * h * METROS ** 2) / 10000) }));

const grados = (v, [mas, menos]) => { const s = Math.round(Math.abs(v) * 3600), n = (q) => String(q).padStart(2, '0'); return `${Math.floor(s / 3600)}°${n(Math.floor(s / 60) % 60)}'${n(s % 60)}"${v < 0 ? menos : mas}`; };
export const coordenadas = ({ x, y, w, h }) => { // el centro del lote
  const lat = CENTRO.lat - ((y + h / 2 - H / 2) * METROS) / 111320, lon = CENTRO.lon + ((x + w / 2 - W / 2) * METROS) / (111320 * Math.cos(CENTRO.lat * Math.PI / 180));
  return `${grados(lat, 'NS')}  ${grados(lon, ['E', 'O'])}`;
};
export const hectareas = (lotes) => lotes.reduce((n, l) => n + l.ha, 0);
export const loteEn = (u, v) => LOTES.find((l) => u * W >= l.x && u * W <= l.x + l.w && v * H >= l.y && v * H <= l.y + l.h);
const nuevo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

let fondo = null;
function dibujarFondo() {
  const c = nuevo(W, H), g = c.getContext('2d');
  g.fillStyle = '#93905a'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 2600; i++) { g.fillStyle = azar() < 0.5 ? 'rgba(60,75,30,.13)' : 'rgba(220,200,140,.12)'; g.beginPath(); g.ellipse(azar() * W, azar() * H, 2 + azar() * 12, 1 + azar() * 6, azar() * 6, 0, 7); g.fill(); }
  g.fillStyle = '#cdb88d'; g.fillRect(0, 256, W, 15); g.fillRect(325, 0, 14, H); g.fillRect(635, 0, 14, H); // caminos de tierra
  g.strokeStyle = 'rgba(120,95,60,.45)'; g.lineWidth = 1.5; for (const y of [261, 266]) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); } for (const x of [330, 334, 640, 644]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
  for (const l of LOTES) {
    g.save(); g.beginPath(); g.rect(l.x, l.y, l.w, l.h); g.clip(); g.fillStyle = l.color; g.fillRect(l.x, l.y, l.w, l.h);
    const largo = l.acostado ? l.h : l.w;
    for (let q = 0; q < largo; q += 5) { g.fillStyle = `rgba(${azar() < 0.5 ? '40,45,15' : '245,230,170'},${0.05 + azar() * 0.1})`; l.acostado ? g.fillRect(l.x, l.y + q, l.w, 3) : g.fillRect(l.x + q, l.y, 3, l.h); }
    for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(${azar() < 0.6 ? '50,65,25' : '225,205,150'},.09)`; g.beginPath(); g.ellipse(l.x + azar() * l.w, l.y + azar() * l.h, 6 + azar() * 26, 4 + azar() * 14, azar() * 6, 0, 7); g.fill(); }
    g.restore();
  }
  // Casco con su monte, y un bajo con agua
  g.fillStyle = '#b9a677'; g.fillRect(352, 284, 100, 228);
  for (const [x, y, w, h, k] of [[384, 380, 30, 20, '#c9cccd'], [420, 402, 16, 26, '#a9563f'], [376, 420, 22, 14, '#dedbd2']]) { g.fillStyle = 'rgba(30,25,10,.35)'; g.fillRect(x + 3, y + 3, w, h); g.fillStyle = k; g.fillRect(x, y, w, h); }
  g.fillStyle = '#58676b'; g.beginPath(); g.ellipse(876, 402, 44, 66, 0.4, 0, 7); g.fill(); g.strokeStyle = '#c9bd94'; g.lineWidth = 7; g.stroke();
  const arbol = (x, y) => { const r = 4 + azar() * 6; g.fillStyle = 'rgba(20,25,8,.4)'; g.beginPath(); g.arc(x + 3, y + 3, r, 0, 7); g.fill(); g.fillStyle = `hsl(${88 + azar() * 20} 32% ${19 + azar() * 12}%)`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  for (let i = 0; i < 130; i++) { const arriba = azar() < 0.6; arbol(356 + azar() * 92, arriba ? 290 + azar() * 70 : 450 + azar() * 56); }
  for (let i = 0; i < 34; i++) arbol(812 + azar() * 130, 284 + azar() * 34); for (let y = 280; y < 516; y += 9) arbol(636 + azar() * 4, y);
  return c;
}

export function crearMapa() {
  const c = nuevo(W, H), g = c.getContext('2d'); fondo ??= dibujarFondo();
  const dibujar = (elegidos) => {
    g.drawImage(fondo, 0, 0);
    for (const l of LOTES) {
      const si = elegidos.has(l), cx = l.x + l.w / 2, cy = l.y + l.h / 2;
      if (si) {
        g.fillStyle = 'rgba(255,221,51,.3)'; g.fillRect(l.x, l.y, l.w, l.h); g.strokeStyle = '#ffe03a'; g.lineWidth = 6; g.strokeRect(l.x + 3, l.y + 3, l.w - 6, l.h - 6);
        g.fillStyle = '#fff'; for (const [x, y] of [[l.x + 3, l.y + 3], [l.x + l.w - 3, l.y + 3], [l.x + 3, l.y + l.h - 3], [l.x + l.w - 3, l.y + l.h - 3]]) { g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill(); }
      }
      g.textAlign = 'center'; g.lineWidth = 6; g.lineJoin = 'round'; g.strokeStyle = 'rgba(20,20,10,.8)'; g.fillStyle = si ? '#ffe03a' : '#fff';
      g.font = '700 30px Sora, sans-serif'; g.strokeText(l.nombre, cx, cy + 2); g.fillText(l.nombre, cx, cy + 2);
      g.font = '700 22px Sora, sans-serif'; g.strokeText(`${l.ha} ha`, cx, cy + 32); g.fillText(`${l.ha} ha`, cx, cy + 32);
    }
  };
  dibujar(new Set()); return { lienzo: c, dibujar };
}

// La hoja que escribe Tomi. `avance` de 0 a 1: cuánto lleva escrito.
export function crearNota() {
  const c = nuevo(560, 760), g = c.getContext('2d');
  const dibujar = (cultivo, lotes, avance = 1) => {
    g.fillStyle = '#fbf8ee'; g.fillRect(0, 0, 560, 760); g.strokeStyle = '#c7d6e6'; g.lineWidth = 2; for (let y = 100; y < 750; y += 38) { g.beginPath(); g.moveTo(0, y); g.lineTo(560, y); g.stroke(); }
    g.strokeStyle = '#e6a0a8'; g.beginPath(); g.moveTo(48, 0); g.lineTo(48, 760); g.stroke();
    const renglones = [[`${cultivo}, ${hectareas(lotes)} hectáreas`, 32], ...lotes.flatMap((l) => [[`${l.nombre}: ${l.ha} ha`, 27], [coordenadas(l), 25]])];
    let quedan = renglones.reduce((n, [t]) => n + t.length, 0) * avance;
    g.fillStyle = '#23408e'; g.textAlign = 'left';
    renglones.forEach(([t, px], i) => { if (quedan <= 0) return; g.font = `${px}px "Bradley Hand", "Segoe Print", "Comic Sans MS", cursive`; g.fillText(t.slice(0, Math.ceil(quedan)), 64, 92 + i * 38, 480); quedan -= t.length; });
  };
  return { lienzo: c, dibujar };
}
