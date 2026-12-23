import * as THREE from 'three';
import { M } from './medidas.js';
import { dibujarConstancia, dibujarSobreBlanco } from './papeles.js';
import { calmo, mezclar, crear, boton, fila, imagen } from './charla.js';
import { LOTES, crearMapa, crearNota, coordenadas, hectareas, loteEn } from './mapa.js';

// Seguro de un cultivo: se habla con Clarisa, se marcan los campos en la computadora de Tomi,
// él anota las coordenadas en un papel y se lo lleva a ella. Ella termina el seguro en la suya, lo imprime
// en la impresora de Tomi, va a buscarlo, lo dobla y lo entrega en un sobre blanco.
const BAJA = M.jugador.ojos - 1.22, MESA = 0.757, CULTIVOS = ['Soja', 'Maíz', 'Trigo', 'Girasol'];
const SILLA = { x: M.escritorioIzq.x - 0.45, z: M.escritorioIzq.z + 0.72 };
const CON_CLARISA = { ...SILLA, giro: -0.12, inclinacion: -0.42, baja: BAJA };
const PANTALLA = new THREE.Vector3(M.escritorioFrente.x - 0.307, 1.063, M.escritorioFrente.z);
const JUNTO = { x: -4.27, z: -2.2 }, hacia = ({ x, z }) => Math.atan2(JUNTO.x - x, JUNTO.z - z);
const CON_TOMI = { ...JUNTO, giro: hacia(PANTALLA), inclinacion: -0.46, baja: BAJA }, VIENDO_LA_ENTREGA = { x: -3.95, z: -3.45, giro: -0.42, inclinacion: -0.24, baja: 0.1 };
const IDA = [[-3.3, -3.7], [-3.55, -2.75], [-4.3, -2.6]], VUELTA = [[-4.25, -2.7], [-3.95, -3.3]];
// Por dónde pasa la silla de visita del puesto de Tomi hasta quedar a su lado: x, z, giro.
const SILLA_TOMI = [[M.escritorioFrente.x + 0.65, M.escritorioFrente.z - 0.15, Math.PI / 2], [-2.75, -2.75, 0], [-4.45, -2.75, -1.2], [-4.45, -2.17, -2.1]];
const HOJA = [-3.86, 0.785, -1.42], JUNTO_A_CLARISA = [-2.7, -4.93], EN_SU_MESA = [-2.86, MESA + 0.004, -5.72];
const IMP = M.impresoraTomi, LARGO = 0.212, ANCHO = 0.15, BOCA = [IMP.x, IMP.salida, IMP.z - IMP.frente];
const A_LA_IMPRESORA = [[-3.65, -6.5], [-4.25, -6.45], [-4.27, -5.0], [-4.4, -3.4], [-4.5, -2.6], [-4.76, -2.15], [-4.8, -1.22]];
const DOBLEZ = [M.senora.x + 0.02, 0.765, -5.93], SOBRE = [-3.02, 0.776, -5.9], AL_CLIENTE = [-3.46, 1.0, -5.16]; // queda en las manos del cliente


const VIENDO_LA_IMPRESORA = { x: -2.65, z: -0.5, giro: 0.45, inclinacion: -0.2, baja: 0 }, VIENDO_EL_SOBRE = { x: -3.2, z: -5.05, giro: 0, inclinacion: -0.86, baja: 0 };

export function crearCampo({ charla, escena, logo, j, encargo, joven, senora, caminata, laptop, silla }) {
  const ella = senora.cuerpo ? senora.gesto : null;
  const { decir, luego, caminar, terminar } = charla, tomi = joven?.gesto;
  const mapa = crearMapa(), nota = crearNota(), elegidos = new Set();
  let constancia = null, cultivo = '', escribe = -1, enMano = false, meta = null, recorridoSilla = 0, sillaVa = 0, abre = 0, reloj = 0;

  const textura = (lienzo) => { const t = new THREE.CanvasTexture(lienzo); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const pantalla = new THREE.Mesh(new THREE.PlaneGeometry(0.592, 0.328), new THREE.MeshBasicMaterial({ map: textura(mapa.lienzo), toneMapped: false }));
  pantalla.position.copy(PANTALLA); pantalla.rotation.y = -Math.PI / 2; pantalla.visible = false; escena.add(pantalla);
  const hoja = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.204), new THREE.MeshStandardMaterial({ map: textura(nota.lienzo), roughness: 0.8, side: THREE.DoubleSide }));
  hoja.rotation.set(-Math.PI / 2, 0, -Math.PI / 2); hoja.visible = false; escena.add(hoja);
  const birome = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.003, 0.14, 8), new THREE.MeshStandardMaterial({ color: '#1f4fa3', roughness: 0.4 }));
  birome.rotation.set(0.35, 0, 0.45); birome.visible = false; escena.add(birome);
  const punta = new THREE.Vector3();

  // La hoja impresa: tres tercios con dos bisagras, para poder doblarla.
  const poliza = new THREE.Group(), T = LARGO / 3, papelHoja = new THREE.MeshStandardMaterial({ map: textura(dibujarConstancia(logo, '', [], 0)), roughness: 0.7 }), dorso = new THREE.MeshStandardMaterial({ color: '#f6f6f4', roughness: 0.8, side: THREE.BackSide });
  const tercio = (i) => { // 0 arriba, 1 medio, 2 abajo; z crece hacia abajo de la hoja
    const g = new THREE.PlaneGeometry(ANCHO, T); g.rotateX(-Math.PI / 2); const uv = g.attributes.uv; for (let q = 0; q < 4; q++) uv.setY(q, (uv.getY(q) + 2 - i) / 3);
    const bisagra = new THREE.Group(), lado = i - 1; bisagra.position.z = lado * T / 2; g.translate(0, 0, lado * T / 2); bisagra.add(new THREE.Mesh(g, papelHoja), new THREE.Mesh(g, dorso)); poliza.add(bisagra); return bisagra;
  };
  const [arriba, , abajo] = [tercio(0), tercio(1), tercio(2)]; poliza.visible = false; escena.add(poliza);
  // Sobre blanco con la solapa abierta hacia atrás.
  const sobre = new THREE.Group(), blanco = (lienzo) => new THREE.MeshStandardMaterial({ map: textura(lienzo), roughness: 0.8 }), S = [0.2, 0.1];
  const cara = new THREE.Mesh(new THREE.PlaneGeometry(...S), blanco(dibujarSobreBlanco(false))); cara.rotation.x = -Math.PI / 2; cara.position.y = 0.007; sobre.add(cara);
  const fondoSobre = new THREE.Mesh(new THREE.PlaneGeometry(...S), new THREE.MeshStandardMaterial({ color: '#ecebe7', roughness: 0.9 })); fondoSobre.rotation.x = -Math.PI / 2; sobre.add(fondoSobre);
  const solapa = new THREE.Group(), forma = new THREE.Shape([new THREE.Vector2(-S[0] / 2, 0), new THREE.Vector2(S[0] / 2, 0), new THREE.Vector2(0.018, 0.062), new THREE.Vector2(-0.018, 0.062)]);
  const tela = new THREE.Mesh(new THREE.ShapeGeometry(forma), new THREE.MeshStandardMaterial({ color: '#f1f0ed', roughness: 0.85, side: THREE.DoubleSide })); tela.rotation.x = -Math.PI / 2; solapa.add(tela); solapa.position.set(0, 0.008, -S[1] / 2); sobre.add(solapa);
  sobre.visible = false; escena.add(sobre);
  let etapa = '', va = 0; // etapa: sale | mano | dobla | mete | cierra | entrega
  const pasar = (e) => { etapa = e; va = 0; };

  const clarisa = (texto, ...hijos) => decir(`${M.senora.nombre}, seguros de campo`, texto, ...hijos);
  const dibujar = () => { mapa.dibujar(elegidos); pantalla.material.map.needsUpdate = true; };
  const anotar = (cuanto) => { nota.dibujar(cultivo, [...elegidos], cuanto); hoja.material.map.needsUpdate = true; };
  const lista = () => LOTES.filter((l) => elegidos.has(l));
  const cuantos = () => `${elegidos.size} ${elegidos.size === 1 ? 'campo' : 'campos'}, ${hectareas(lista())} hectáreas`;
  const quieto = () => { if (tomi) { tomi.mano = tomi.mirada = null; tomi.teclea = false; } };

  function empezar() {
    caminata?.listo();
    if (ella) ella.cuelga = true;
    clarisa('¡Hola! Sentate. Yo me encargo de los seguros de campo. ¿Qué cultivo querés asegurar?',
      fila(...CULTIVOS.map((c) => boton(c, () => { cultivo = c; mandarConTomi(); }))), fila(boton('Irme', terminar, 'suave')));
  }
  function mandarConTomi() {
    clarisa(`Perfecto, ${cultivo.toLowerCase()}. Primero sentate con ${M.joven.nombre} y marquen los campos en su computadora. Después volvé conmigo.`,
      fila(boton(`Ir con ${M.joven.nombre}`, ir), boton('Cambiar el cultivo', empezar, 'suave')));
  }
  function ir() {
    encargo?.listo(); // si todavía estaba volviendo de otra cosa
    recorridoSilla = 3; pantalla.visible = true; dibujar();
    decir(M.joven.nombre, 'Vení, sentate acá al lado mío.');
    caminar(IDA, CON_TOMI, marcar, M.joven);
  }
  function marcar() {
    if (tomi) { tomi.mirada = PANTALLA; tomi.teclea = true; }
    const total = crear('p', { className: 'total' }), error = crear('p', { className: 'error' }); error.setAttribute('role', 'alert'); total.setAttribute('aria-live', 'polite');
    const botones = LOTES.map((l) => boton(l.nombre, () => tocar(l), 'lote'));
    const poner = () => { dibujar(); error.textContent = ''; total.textContent = elegidos.size ? `Marcaste ${cuantos()}.` : 'Tocá tus campos en el mapa.'; botones.forEach((b, i) => b.setAttribute('aria-pressed', elegidos.has(LOTES[i]))); };
    const tocar = (l) => { elegidos.has(l) ? elegidos.delete(l) : elegidos.add(l); poner(); };
    const dibujo = imagen(mapa.lienzo, 'Vista aérea con ocho campos. Se eligen con los botones de abajo.', 'mapa');
    dibujo.onclick = (e) => { const b = dibujo.getBoundingClientRect(), l = loteEn((e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height); if (l) tocar(l); };
    decir(M.joven.nombre, 'Miremos la pantalla. ¿Cuáles son tus campos?', dibujo, crear('div', { className: 'lotes' }, ...botones), total,
      fila(boton('Listo, son estos', () => { if (elegidos.size) escribir(); else error.textContent = 'Marcá al menos un campo.'; })), error);
    poner();
  }
  function escribir() {
    hoja.position.set(...HOJA); hoja.rotation.z = -Math.PI / 2; hoja.visible = birome.visible = true; enMano = false; meta = null;
    if (tomi) { tomi.teclea = false; tomi.mirada = new THREE.Vector3(...HOJA); }
    escribe = 0; anotar(0);
    decir(M.joven.nombre, 'Bárbaro. Saco las coordenadas de Google Earth y te las anoto en este papel…');
    charla.viajar({ ...JUNTO, giro: hacia({ x: HOJA[0], z: HOJA[2] }), inclinacion: -0.62, baja: BAJA - 0.1 });
  }
  function anotado() {
    escribe = -1; birome.visible = false; quieto();
    decir(M.joven.nombre, `Listo, están las coordenadas de ${elegidos.size === 1 ? 'tu campo' : 'tus campos'}. Volvé con ${M.senora.nombre}, que yo le llevo el papel.`, crear('div', { className: 'fila' },
      imagen(nota.lienzo, `Nota a mano: ${cultivo}, ${cuantos()}. ${lista().map((l) => `${l.nombre}: ${coordenadas(l)}`).join('. ')}`, 'nota'),
      crear('div', { className: 'columna' }, boton(`Volver con ${M.senora.nombre}`, volver))));
  }
  function volver() {
    recorridoSilla = 0; clarisa(`Ahí viene ${M.joven.nombre} con el papel.`);
    let llego = false, dejo = false; const sigue = () => { if (llego && dejo) recibir(); };
    caminar(VUELTA, VIENDO_LA_ENTREGA, () => { llego = true; sigue(); }, M.senora);
    if (!encargo) { dejar(); dejo = true; return; }
    encargo.llevar({
      espera: 1.5, hasta: JUNTO_A_CLARISA, mira: [M.senora.x, M.senora.z],
      sale: () => { enMano = true; pantalla.visible = false; },
      entrega: () => { dejar(); dejo = true; sigue(); },
    });
  }
  const dejar = () => { enMano = false; pantalla.visible = false; meta = new THREE.Vector3(...EN_SU_MESA); };
  function recibir() {
    clarisa(`Gracias, ${M.joven.nombre}. Cargo las coordenadas y termino el seguro…`);
    charla.viajar(CON_CLARISA); abre = 1;
    if (ella) { ella.mirada = new THREE.Vector3(...EN_SU_MESA); }
    luego(1400, () => {
      if (ella) { ella.mirada = new THREE.Vector3(M.senora.x, 0.9, -5.85); ella.teclea = true; }
      luego(3400, imprimir);
    });
  }

  function imprimir() {
    if (ella) { ella.mirada = null; ella.teclea = false; }
    const lotes = lista().map((l) => ({ nombre: l.nombre, ha: l.ha, donde: coordenadas(l) }));
    constancia = dibujarConstancia(logo, cultivo, lotes, hectareas(lista())); papelHoja.map.image = constancia; papelHoja.map.needsUpdate = true;
    clarisa(`Ya está. Lo mandé a la impresora de ${M.joven.nombre}, voy a buscar la hoja.`);
    abre = 0; arriba.rotation.x = abajo.rotation.x = 0; hoja.visible = false;
    if (!ella || !caminata) { poliza.visible = true; poliza.position.set(...DOBLEZ); poliza.rotation.y = Math.PI; return doblar(); }
    luego(900, () => {
      const vuelta = A_LA_IMPRESORA.slice().reverse().slice(1);
      caminata.hacer([
        ...A_LA_IMPRESORA.map((ir, i) => ({ ir, al: i === 3 ? () => { poliza.visible = true; poliza.rotation.y = 0; pasar('sale'); } : null })),
        { dar: [IMP.x, BOCA[2] - 0.12], agarra: true, al: () => pasar('mano') }, ...vuelta.map((ir, i) => ({ ir, al: i === 3 ? () => charla.viajar(CON_CLARISA) : null })),
      ], doblar);
      charla.viajar(VIENDO_LA_IMPRESORA);
      luego(950, () => { charla.vista.guia = mirarla; });
    });
  }
  const mirarla = (dt) => { // el cliente la sigue con la vista
    const p = caminata.donde, dx = p.x - j.x, dz = p.z - j.z, d = Math.atan2(-dx, -dz) - j.giro, k = 1 - Math.exp(-4 * dt);
    j.giro += Math.atan2(Math.sin(d), Math.cos(d)) * k; j.inclinacion = mezclar(j.inclinacion, Math.atan2(-0.75, Math.hypot(dx, dz)), k);
  };
  function doblar() {
    clarisa('La doblo y te la pongo en un sobre.'); sobre.visible = true; sobre.position.set(...SOBRE); sobre.rotation.x = solapa.rotation.x = 0; pasar('dobla'); charla.viajar(VIENDO_EL_SOBRE);
    if (ella) ella.mirada = new THREE.Vector3(DOBLEZ[0], DOBLEZ[1], DOBLEZ[2]);
  }
  function entregado() {
    if (ella) ella.mirada = ella.mano = null;
    clarisa(`Acá tenés, ya quedó asegurado tu cultivo de ${cultivo.toLowerCase()}.`);
    luego(1200, () => {
      const dato = (t, v) => [crear('dt', { textContent: t }), crear('dd', { textContent: v })];
      clarisa(`Acá tenés, ya quedó asegurado tu cultivo de ${cultivo.toLowerCase()}.`, crear('div', { className: 'fila' },
        imagen(constancia, `Hoja del seguro de cultivo: ${cultivo}, ${cuantos()}. Es un ejemplo sin validez.`, 'nota'),
        crear('div', { className: 'columna' },
          crear('dl', { className: 'resumen' }, ...dato('Cultivo', cultivo), ...dato(elegidos.size === 1 ? 'Campo' : 'Campos', lista().map((l) => l.nombre.replace('Lote ', '')).join(', ')), ...dato('Superficie', `${hectareas(lista())} hectáreas`)),
          crear('p', { className: 'aclaracion', textContent: 'Demostración: los campos y las coordenadas son inventados.' }), boton('Gracias, hasta luego', terminar))));
    });
  }
  function alIrse() {
    elegidos.clear(); escribe = -1; enMano = false; meta = null; recorridoSilla = 0; abre = 0;
    etapa = ''; poliza.visible = sobre.visible = false; caminata?.dejarDeLlevar(); if (ella) ella.mano = null;
    hoja.visible = birome.visible = pantalla.visible = false; quieto(); encargo?.dejarDeLlevar();
    if (ella) { ella.cuelga = ella.teclea = false; ella.mirada = null; }
  }

  // ---------- Lo que se mueve ----------
  const cerradaEn = laptop && laptop.o.position.clone(), giroCerrada = laptop?.o.rotation.y; let abierta = 0;
  const cuadro = (dt) => {
    reloj += dt;
    sillaVa = calmo ? recorridoSilla : THREE.MathUtils.clamp(sillaVa + Math.sign(recorridoSilla - sillaVa) * Math.min(Math.abs(recorridoSilla - sillaVa), dt * 1.7), 0, 3);
    if (silla) { const i = Math.min(2, Math.floor(sillaVa)), u = sillaVa - i, a = SILLA_TOMI[i], b = SILLA_TOMI[i + 1]; silla.position.set(mezclar(a[0], b[0], u), 0, mezclar(a[1], b[1], u)); silla.rotation.y = mezclar(a[2], b[2], u); }
    if (laptop && abierta !== abre) {
      abierta = calmo ? abre : THREE.MathUtils.clamp(abierta + Math.sign(abre - abierta) * dt / 1.3, 0, 1);
      const trae = THREE.MathUtils.smoothstep(abierta, 0, 0.55), tapa = THREE.MathUtils.smoothstep(abierta, 0.5, 1);
      laptop.o.position.set(mezclar(cerradaEn.x, M.senora.x - 0.015, trae), mezclar(cerradaEn.y, 0.754, trae) + 0.05 * Math.sin(Math.PI * trae), mezclar(cerradaEn.z, -5.93, trae));
      laptop.o.rotation.y = giroCerrada * (1 - trae); laptop.tapa.rotation.x = mezclar(-Math.PI / 2, 0.3, tapa);
    }
    if (escribe >= 0) {
      const antes = escribe; escribe = Math.min(1, escribe + dt / (2.6 + elegidos.size * 0.7));
      if (Math.floor(antes * 60) !== Math.floor(escribe * 60)) anotar(escribe);
      const renglon = (escribe * 8) % 1; // la mano va y viene como si escribiera
      if (tomi) tomi.mano = new THREE.Vector3(HOJA[0] + 0.05 - escribe * 0.09, HOJA[1] + 0.02 + 0.006 * Math.sin(reloj * 23), HOJA[2] - 0.05 + renglon * 0.1);
      if (tomi) { tomi.punta(punta); birome.position.set(punta.x + 0.02, punta.y + 0.035, punta.z); }
      if (escribe >= 1) { anotar(1); anotado(); }
    }
    if (etapa) {
      const [x, y, z] = DOBLEZ, suave = (a, b) => THREE.MathUtils.smoothstep(va, a, b); va += dt;
      if (etapa === 'sale') poliza.position.set(BOCA[0], BOCA[1], mezclar(BOCA[2] + LARGO / 2, BOCA[2] - LARGO / 2 + 0.02, Math.min(1, va / 1.5)));
      if (etapa === 'mano') { ella.punta(punta); punta.y -= 0.03; const r = senora.persona.rotation.y; punta.x += Math.sin(r) * 0.07; punta.z += Math.cos(r) * 0.07; poliza.position.lerp(punta, 1 - Math.exp(-22 * dt)); poliza.rotation.y = r; }
      if (etapa === 'dobla') { // primero la apoya, después dobla un tercio y el otro
        poliza.position.lerp(punta.set(x, y, z), 1 - Math.exp(-7 * dt)); const g = Math.PI - poliza.rotation.y; poliza.rotation.y += Math.atan2(Math.sin(g), Math.cos(g)) * (1 - Math.exp(-7 * dt));
        arriba.rotation.x = suave(0.9, 1.6) * Math.PI * 0.985; abajo.rotation.x = -suave(1.8, 2.5) * Math.PI * 0.97;
        if (ella) ella.mano = va < 0.5 ? null : new THREE.Vector3(x, y + 0.04 + 0.05 * (Math.sin(suave(0.9, 1.6) * Math.PI) + Math.sin(suave(1.8, 2.5) * Math.PI)), z + (va < 1.7 ? mezclar(0.08, 0, suave(0.9, 1.6)) : mezclar(-0.08, 0, suave(1.8, 2.5))));
        if (va > 2.8) pasar('mete');
      } else if (etapa === 'mete') { // entra por atrás, entre las dos caras del sobre
        const a = suave(0, 0.7), b = suave(0.7, 1.4); poliza.position.set(mezclar(x, SOBRE[0], a), mezclar(y, SOBRE[1] + 0.001, b) + 0.03 * Math.sin(Math.PI * a), mezclar(mezclar(z, SOBRE[2] - 0.1, a), SOBRE[2], b));
        if (ella) ella.mano = new THREE.Vector3(poliza.position.x, poliza.position.y + 0.04, poliza.position.z);
        if (va > 1.5) { poliza.visible = false; pasar('cierra'); }
      } else if (etapa === 'cierra') {
        solapa.rotation.x = suave(0, 0.7) * Math.PI * 0.995;
        if (va > 0.9) { pasar('entrega'); charla.viajar(CON_CLARISA); }
      } else if (etapa === 'entrega') {
        const a = suave(0.3, 1.5); sobre.rotation.x = a * 0.95; sobre.position.set(mezclar(SOBRE[0], AL_CLIENTE[0], a), mezclar(SOBRE[1], AL_CLIENTE[1], a) + 0.06 * Math.sin(Math.PI * a), mezclar(SOBRE[2], AL_CLIENTE[2], a));
        if (ella) ella.mano = new THREE.Vector3(sobre.position.x, sobre.position.y + 0.04, Math.min(sobre.position.z, -5.75));
        if (va > 1.6) { etapa = ''; entregado(); }
      }
    }
    if (enMano && tomi) { tomi.punta(punta); hoja.position.lerp(punta.setY(punta.y - 0.03), 1 - Math.exp(-16 * dt)); hoja.rotation.z = joven.persona.rotation.y - Math.PI; }
    if (meta) { hoja.rotation.z = mezclar(hoja.rotation.z, Math.PI, 1 - Math.exp(-6 * dt)); hoja.position.lerp(meta, calmo ? 1 : 1 - Math.exp(-5 * dt)); }
  };
  charla.sumar({ persona: M.senora, silla: SILLA, sentado: CON_CLARISA, empezar, alIrse, cuadro });
}
