// Papeles del trámite, dibujados en canvas: sobre de la póliza, cupón de pago, cédula y DNI.
// Copian el diseño de los originales. Todos los datos son inventados y el código de barras no codifica nada.
const ROJO = '#e20039', OSCURO = '#a90027', ROSA = '#f07fae', TINTA = '#2b2b2e';
export const EJEMPLO = { patente: 'AA000AA', persona: 'Cliente de Ejemplo', vehiculo: 'Vehículo de ejemplo', poliza: '00000000', cuota: '$ 50.000,00', iva: '$ 500,00' };

const papel = (w, h, dibujar) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); g.textBaseline = 'alphabetic'; dibujar(g); return c;
};
const letra = (g, t, x, y, px, { peso = 400, color = TINTA, ancho, al = 'left', inclinada = false } = {}) => {
  g.font = `${inclinada ? 'italic ' : ''}${peso} ${px}px Sora, sans-serif`; g.fillStyle = color; g.textAlign = al; g.fillText(t, x, y, ancho); g.textAlign = 'left';
};
const tinte = (img, color, w) => papel(w, Math.round(w * img.height / img.width), (g) => {
  g.drawImage(img, 0, 0, g.canvas.width, g.canvas.height); g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, g.canvas.width, g.canvas.height);
});

export const dibujarSobre = (logo, lleno) => papel(1200, 830, (g) => {
  g.fillStyle = ROJO; g.fillRect(0, 0, 1200, 830);
  g.fillStyle = OSCURO; for (const r of [[660, 38, 270, 36], [0, 612, 240, 42], [660, 606, 418, 42]]) g.fillRect(...r);
  g.fillStyle = ROSA; for (const r of [[930, 0, 212, 36], [370, 284, 184, 40], [240, 570, 670, 42], [910, 530, 290, 40]]) g.fillRect(...r);
  // Ventanas transparentes: vacío se ve el rosa del dorso; lleno, la póliza que está adentro.
  g.fillStyle = lleno ? '#f8f6f3' : '#c783a8'; for (const r of [[34, 76, 1106, 172], [34, 366, 566, 134]]) { g.beginPath(); g.roundRect(...r, 20); g.fill(); }
  if (lleno) {
    letra(g, 'Póliza de seguro automotor', 64, 132, 36, { peso: 700 });
    letra(g, `${EJEMPLO.vehiculo}, patente ${EJEMPLO.patente}`, 64, 180, 27);
    letra(g, 'Documento de demostración, sin validez', 64, 220, 22, { color: '#6a6a70' });
    letra(g, EJEMPLO.persona, 64, 426, 32, { peso: 700 }); letra(g, `Póliza ${EJEMPLO.poliza}`, 64, 470, 25);
  }
  g.drawImage(logo, 660, 366, 490, 490 * logo.height / logo.width);
  letra(g, 'Lo primero sos vos.', 34, 738, 38, { color: '#fff', inclinada: true });
  letra(g, 'Brig. Gral. Juan Manuel de Rosas 957 (S2000CCE),', 660, 722, 19, { color: '#fff' });
  letra(g, 'Rosario, Santa Fe, Argentina.', 660, 750, 19, { color: '#fff' });
  letra(g, 'lasegunda.com.ar', 660, 792, 21, { color: '#fff' });
});

// La hoja que sale de la impresora, antes de ir al sobre.
export const dibujarHoja = (logo) => papel(620, 877, (g) => {
  g.fillStyle = '#fdfdfe'; g.fillRect(0, 0, 620, 877); g.fillStyle = ROJO; g.fillRect(0, 0, 620, 110); g.drawImage(logo, 40, 28, 240, 240 * logo.height / logo.width);
  letra(g, 'Póliza de seguro automotor', 40, 180, 30, { peso: 700 });
  g.fillStyle = '#a9a9b0'; for (let i = 0; i < 24; i++) if (i % 7 !== 6) g.fillRect(40, 220 + i * 25, 540 - (i * 97) % 190, 7);
});

// La hoja del seguro de campo que imprime Clarisa.
export const dibujarConstancia = (logo, cultivo, lotes, hectareas) => papel(620, 877, (g) => {
  g.fillStyle = '#fdfdfe'; g.fillRect(0, 0, 620, 877); g.fillStyle = ROJO; g.fillRect(0, 0, 620, 110); g.drawImage(logo, 40, 28, 240, 240 * logo.height / logo.width);
  letra(g, 'Seguro de cultivo', 40, 178, 36, { peso: 700 });
  [['Asegurado', EJEMPLO.persona], ['Cultivo', cultivo], ['Superficie', `${hectareas} hectáreas`]].forEach(([t, v], i) => { letra(g, t, 40, 232 + i * 38, 22, { color: '#55555d' }); letra(g, v, 200, 232 + i * 38, 22, { peso: 700 }); });
  g.fillStyle = '#4b4b50'; g.fillRect(40, 336, 540, 40); letra(g, 'Campo', 54, 363, 20, { peso: 700, color: '#fff' }); letra(g, 'Coordenadas', 230, 363, 20, { peso: 700, color: '#fff' });
  lotes.forEach(({ nombre, ha, donde }, i) => { const y = 408 + i * 48; letra(g, `${nombre}, ${ha} ha`, 54, y, 20); letra(g, donde, 230, y, 20, { ancho: 340 }); g.fillStyle = '#d9d9de'; g.fillRect(40, y + 14, 540, 1.5); });
  letra(g, 'Ejemplo sin validez', 40, 842, 22, { peso: 700, color: '#6a6a70' });
});
// Sobre blanco, visto de atrás y de frente.
export const dibujarSobreBlanco = (frente) => papel(880, 440, (g) => {
  g.fillStyle = '#fbfbfa'; g.fillRect(0, 0, 880, 440); g.strokeStyle = '#a9a9a6'; g.lineWidth = 5; g.strokeRect(2, 2, 876, 436);
  if (!frente) { g.beginPath(); g.moveTo(0, 440); g.lineTo(400, 190); g.quadraticCurveTo(440, 170, 480, 190); g.lineTo(880, 440); g.moveTo(0, 0); g.lineTo(385, 200); g.moveTo(880, 0); g.lineTo(495, 200); g.stroke(); }
});

const fecha = (dias) => { const d = new Date(); d.setDate(d.getDate() + dias); return d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' }); };

export const dibujarCupon = (logo, patente) => papel(1600, 440, (g) => {
  g.fillStyle = '#fdfdfe'; g.fillRect(0, 0, 1600, 440);
  const negro = tinte(logo, TINTA, 200), seguro = `${patente} - ${EJEMPLO.vehiculo}`, v1 = fecha(10), v2 = fecha(35);
  const caja = (x, y, w, h) => { g.strokeStyle = '#77777c'; g.lineWidth = 1.5; g.strokeRect(x, y, w, h); };
  const celda = (t, x, y, w, h, px = 21, o = {}) => { caja(x, y, w, h); letra(g, t, x + w / 2, y + h / 2 + px * 0.36, px, { al: 'center', ancho: w - 12, ...o }); };
  const titulo = (t, x, y, w) => { g.fillStyle = '#4b4b50'; g.fillRect(x, y, w, 32); letra(g, t, x + w / 2, y + 23, 19, { peso: 700, color: '#fff', al: 'center', ancho: w - 8 }); };

  // Talón izquierdo, el que queda para el cliente
  g.drawImage(negro, 28, 14);
  titulo('Seguro', 28, 68, 320); titulo('Tomador', 348, 68, 320);
  celda(seguro, 28, 100, 320, 48, 19); celda(EJEMPLO.persona, 348, 100, 320, 48, 20);
  [['Cuota', '1/3', 120], ['Póliza', EJEMPLO.poliza, 170], ['Movim.', '0', 130], ['Iva s/Rec.Fin. (*)', EJEMPLO.iva, 220]].reduce((x, [t, v, w]) => { titulo(t, x, 148, w); celda(v, x, 180, w, 46); return x + w; }, 28);
  [['1º Venc.', v1, 170], ['2º Venc.', v2, 170], ['Importe', EJEMPLO.cuota, 300]].reduce((x, [t, v, w]) => { titulo(t, x, 226, w); celda(v, x, 258, w, 50, 23); return x + w; }, 28);
  letra(g, `El cupón pago habilita una cobertura hasta: ${fecha(66)}`, 28, 342, 19, { ancho: 640 });
  letra(g, 'Para control de autoridad competente', 28, 370, 19, { peso: 700 });
  letra(g, '(*) Dto. 692/98 Asegurado', 668, 400, 16, { al: 'right' });

  g.strokeStyle = '#8d8d92'; g.setLineDash([3, 6]); g.beginPath(); g.moveTo(696, 0); g.lineTo(696, 440); g.stroke(); g.setLineDash([]);

  // Parte derecha, la que queda para quien cobra
  g.drawImage(negro, 724, 14);
  const X = 724;
  [['Cuota', '1/3', 90], ['Póliza', EJEMPLO.poliza, 130], ['Movim.', '0', 90], ['Iva s/Rec.Fin.(*)', EJEMPLO.iva, 170], ['Seguro', seguro, 368]].reduce((x, [t, v, w]) => { celda(t, x, 68, w, 32, 18); celda(v, x, 100, w, 46, 20); return x + w; }, X);
  [['1º Venc.', v1, 155], ['2º Venc.', v2, 155], ['Importe', EJEMPLO.cuota, 170], ['Tomador', EJEMPLO.persona, 368]].reduce((x, [t, v, w]) => { celda(t, x, 146, w, 32, 18); celda(v, x, 178, w, 46, 20); return x + w; }, X);
  caja(X, 224, 848, 124); g.fillStyle = '#1c1c1f';
  for (let i = 0, x = X + 40; x < X + 800; i++) { const w = 2 + (i * 7) % 5; g.fillRect(x, 236, w, 70); x += w + 3 + (i * 5) % 4; } // barras de adorno
  letra(g, 'EJEMPLO, NO SIRVE PARA PAGAR', X + 424, 335, 20, { al: 'center', peso: 700 });
  letra(g, `Fecha Emisión: ${fecha(0)}`, X, 400, 18);
});

const tarjeta = (fondo, franja, titulo, filas) => papel(640, 404, (g) => {
  g.beginPath(); g.roundRect(0, 0, 640, 404, 26); g.clip();
  g.fillStyle = fondo; g.fillRect(0, 0, 640, 404); g.fillStyle = franja; g.fillRect(0, 0, 640, 84);
  letra(g, titulo, 32, 55, 33, { peso: 700, color: '#fff', ancho: 576 });
  g.fillStyle = 'rgba(40,50,70,.2)'; g.beginPath(); g.roundRect(32, 116, 170, 210, 12); g.fill();
  g.fillStyle = 'rgba(40,50,70,.45)';
  if (titulo.startsWith('DNI')) { g.beginPath(); g.arc(117, 194, 40, 0, 7); g.fill(); g.beginPath(); g.ellipse(117, 326, 72, 76, 0, PI, 0); g.fill(); }
  else { g.beginPath(); g.roundRect(48, 212, 138, 42, 12); g.fill(); g.beginPath(); g.roundRect(74, 178, 86, 50, 16); g.fill(); for (const x of [80, 154]) { g.beginPath(); g.arc(x, 256, 16, 0, 7); g.fill(); } }
  filas.forEach(([t, v], i) => { letra(g, t, 232, 140 + i * 76, 20, { color: '#55555d' }); letra(g, v, 232, 172 + i * 76, 29, { peso: 700, ancho: 380 }); });
  letra(g, 'Ejemplo sin validez', 32, 374, 20, { color: '#55555d' });
});
const PI = Math.PI;
export const dibujarCedula = () => tarjeta('#dcebe2', '#2c7a55', 'Cédula del vehículo', [['Patente', EJEMPLO.patente], ['Vehículo', EJEMPLO.vehiculo], ['Titular', EJEMPLO.persona]]);
export const dibujarDni = () => tarjeta('#dbe8f3', '#2f6ea3', 'DNI', [['Nombre', EJEMPLO.persona], ['Documento', '00.000.000'], ['Nacionalidad', 'Argentina']]);
