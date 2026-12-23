import * as THREE from 'three';
import { M } from './medidas.js';
import { calmo, mezclar, crear, boton, fila, imagen } from './charla.js';
import { EJEMPLO, dibujarSobre, dibujarHoja, dibujarCupon, dibujarCedula, dibujarDni } from './papeles.js';

// Trámite en el escritorio 1, con la chica: el jugador es el cliente y se lleva una póliza o un cupón de pago.
const SILLA = { x: M.escritorioDer.x + 0.12, z: M.escritorioDer.z + 0.68 }, BAJA = M.jugador.ojos - 1.22, MESA = 0.757;
const PATENTES = /^([A-Z]{2}\d{3}[A-Z]{2}|[A-Z]{3}\d{3}|[A-Z]\d{3}[A-Z]{3}|\d{3}[A-Z]{3})$/; // autos y motos, formato nuevo y viejo
const SENTADO = { x: SILLA.x, z: SILLA.z, giro: 0.02, inclinacion: -0.42, baja: BAJA };

export function crearTramite({ charla, escena, logo, j, gesto, encargo }) {
  const { decir, luego, viajar, terminar, vista, dice, cuerpo } = charla;
  let entregados = new Set();

  // ---------- Papeles sobre el escritorio ----------
  const DEL_CLIENTE = [SILLA.x + 0.05, MESA + 0.12, -4.95], EN_MANO = [-1.2, 0.98, -6.02], SOBRE_VACIO = [-1.0, MESA + 0.002, -5.86];
  const IMP = M.impresoraChica;
  const textura = (lienzo) => { const t = new THREE.CanvasTexture(lienzo); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const crearHoja = (lienzo, ancho, giro) => {
    const o = new THREE.Mesh(new THREE.PlaneGeometry(ancho, ancho * lienzo.height / lienzo.width), new THREE.MeshStandardMaterial({ map: textura(lienzo), roughness: 0.6, transparent: true, side: THREE.DoubleSide }));
    o.rotation.set(-Math.PI / 2, 0, giro); o.visible = false; escena.add(o);
    return { o, giro, girar: giro, meta: null, enMano: false, sale: null };
  };
  const lienzos = { cedula: dibujarCedula(), dni: dibujarDni(), vacio: dibujarSobre(logo, false), sobre: dibujarSobre(logo, true), hoja: dibujarHoja(logo), cupon: dibujarCupon(logo, EJEMPLO.patente) };
  const hojas = { cedula: crearHoja(lienzos.cedula, 0.11, 0.12), dni: crearHoja(lienzos.dni, 0.11, -0.1), sobre: crearHoja(lienzos.vacio, 0.25, 0.05), hoja: crearHoja(lienzos.hoja, 0.15, 0.05), cupon: crearHoja(lienzos.cupon, 0.29, -0.04) };
  const sobreVacio = hojas.sobre.o.material.map, sobreLleno = textura(lienzos.sobre);
  const mandar = (n, origen, destino, seVa = false) => {
    const h = hojas[n]; if (origen) h.o.position.set(...origen);
    h.o.visible = true; h.enMano = false; h.sale = null; h.girar = h.giro; h.meta = new THREE.Vector3(...destino); h.seVa = seVa;
  };
  const soltarGesto = () => { if (gesto) gesto.mirada = gesto.mano = null; };
  const guardar = () => { for (const h of Object.values(hojas)) { h.o.visible = h.enMano = false; h.meta = h.sale = null; } hojas.sobre.o.material.map = sobreVacio; soltarGesto(); };

  // La hoja sale de la impresora; ella la mira, la agarra con la mano derecha y la trae al escritorio.
  function imprimir(n, giroHoja, largo, alTraerla) {
    const h = hojas[n], boca = IMP.x + IMP.frente, borde = boca + largo - 0.02;
    const enBoca = new THREE.Vector3(borde - 0.03, IMP.salida, IMP.z);
    if (gesto) gesto.mirada = enBoca;
    viajar({ x: SILLA.x, z: SILLA.z, giro: 0.24, inclinacion: -0.36, baja: BAJA });
    luego(500, () => {
      h.o.visible = true; h.o.rotation.z = h.girar = giroHoja; h.o.position.set(boca - largo / 2, IMP.salida, IMP.z);
      h.sale = { de: boca - largo / 2, a: borde - largo / 2, va: 0 };
      luego(1700, () => {
        if (gesto) gesto.mano = enBoca;
        luego(750, () => {
          h.sale = null; h.enMano = !!gesto; h.girar = h.giro;
          if (gesto) { gesto.mirada = null; gesto.mano = new THREE.Vector3(...EN_MANO); }
          viajar(SENTADO);
          luego(850, () => { alTraerla(); setTimeout(soltarGesto, 350); });
        });
      });
    });
  }

  // ---------- Conversación ----------
  const mostrar = (texto, ...hijos) => decir(`${M.chica.nombre}, escritorio 1`, texto, ...hijos);
  // Primero se ve cómo lo pasa por el escritorio y después aparece en grande.
  const entregar = (texto, ...hijos) => { mostrar(texto); luego(1300, () => mostrar(texto, ...hijos)); };
  const irme = (texto = 'Irme') => boton(texto, terminar, 'suave');

  const elegir = (texto = '¡Hola! Sentate. ¿Qué necesitás?') => {
    guardar(); entregados = new Set();
    mostrar(texto, fila(boton('Hacer una póliza', pedirPapeles), boton('Perdí mi cupón de pago', pedirPatente), irme()));
  };

  const NOMBRES = { cedula: 'la cédula del vehículo', dni: 'tu DNI' };
  function pedirPapeles() {
    guardar();
    const faltan = ['cedula', 'dni'].filter((n) => !entregados.has(n));
    if (!faltan.length) return hacerPoliza();
    for (const n of entregados) hojas[n].o.visible = true;
    const cartas = faltan.map((n) => crear('button', { type: 'button', className: 'carta', onclick: () => {
      entregados.add(n); pedirPapeles(); mandar(n, DEL_CLIENTE, [SILLA.x + (n === 'cedula' ? -0.09 : 0.06), MESA, -5.52]);
    } }, imagen(lienzos[n], '', 'documento'), crear('span', { textContent: `Dar ${NOMBRES[n]}` })));
    mostrar(entregados.size ? `Gracias. Me falta ${NOMBRES[faltan[0]]}.` : 'Para la póliza necesito la cédula del vehículo y tu DNI.', crear('div', { className: 'fila cartas' }, ...cartas), fila(volver()));
  }
  const volver = () => boton('Volver', () => elegir('Dale. ¿Qué necesitás?'), 'suave');

  // Mientras ella hace la póliza, el joven del otro escritorio sale a sacarle fotos al auto.
  let modo = null, fotos = [];
  function hacerPoliza() {
    for (const n of entregados) hojas[n].o.visible = true;
    fotos = [];
    if (!encargo) return imprimirPoliza();
    const tira = crear('div', { className: 'fotos' }), adelantar = boton('Adelantar', () => { encargo.apurar(); adelantar.remove(); }, 'suave');
    if (gesto) gesto.mirada = new THREE.Vector3(M.joven.x, 1.2, M.joven.z);
    modo = 'joven'; vista.guia = seguirlo; mostrar(`Perfecto, voy haciendo la póliza. ${M.joven.nombre}, ¿le sacás fotos al auto, por favor? Está afuera.`);
    luego(3000, () => {
      decir(M.joven.nombre, 'Dale, ya voy.', fila(adelantar));
      soltarGesto();
      encargo.pedir({
        foto: (nombre, lienzo) => {
          fotos.push(nombre); dice.textContent = fotos.length < 4 ? `Sacando fotos del auto: ${fotos.length} de 4.` : 'Ya están los cuatro lados. Vuelvo para adentro.';
          if (!tira.isConnected) cuerpo.prepend(tira);
          tira.append(crear('figure', {}, imagen(lienzo, `Foto del auto, ${nombre.toLowerCase()}`, 'foto'), crear('figcaption', { textContent: nombre })));
        },
        vuelve: () => { adelantar.remove(); modo = null; vista.guia = vista.alto = null; charla.ponerse(SENTADO); imprimirPoliza(tira); },
      });
    });
  }
  function imprimirPoliza(tira) {
    mostrar(tira ? 'Listas las fotos. Te imprimo la póliza…' : 'Perfecto, tengo todo. Te imprimo la póliza…', ...(tira ? [tira] : []));
    mandar('sobre', SOBRE_VACIO, SOBRE_VACIO);
    imprimir('hoja', Math.PI / 2, 0.212, () => {
      mandar('hoja', null, SOBRE_VACIO, true);
      luego(600, () => {
        soltarGesto(); hojas.hoja.o.visible = false; hojas.sobre.o.material.map = sobreLleno;
        // La póliza siempre sale con su cupón de pago.
        const cupon = cuponPara(EJEMPLO.patente); dice.textContent = 'La póliza ya está en el sobre. Te imprimo también el cupón de pago…';
        imprimir('cupon', 0, 0.29, () => {
          for (const n of entregados) mandar(n, null, DEL_CLIENTE, true);
          mandar('sobre', null, [SILLA.x - 0.16, MESA + 0.002, -5.53]); mandar('cupon', null, [SILLA.x + 0.15, MESA + 0.004, -5.5]);
          entregar('Listo, acá tenés tu póliza y el cupón de pago. Te devuelvo la cédula y el DNI.', crear('div', { className: 'fila' },
            imagen(lienzos.sobre, 'Sobre rojo de La Segunda con la póliza adentro. Es un ejemplo sin validez.', 'sobre'),
            crear('div', { className: 'columna' }, boton('Gracias, me los llevo', terminar))), enMarco(cupon, EJEMPLO.patente));
        });
      });
    });
  }

  function pedirPatente() {
    guardar(); entregados = new Set();
    const campo = crear('input', { id: 'patente', name: 'patente', type: 'text', maxLength: 9, autocomplete: 'off', autocapitalize: 'characters', spellcheck: false, placeholder: 'AA000AA' });
    const error = crear('p', { id: 'error', className: 'error' }); error.setAttribute('role', 'alert'); campo.setAttribute('aria-describedby', 'error');
    campo.oninput = () => { error.textContent = ''; campo.removeAttribute('aria-invalid'); };
    const form = crear('form', { noValidate: true, onsubmit: (e) => {
      e.preventDefault();
      const patente = campo.value.toUpperCase().replace(/[\s.-]/g, '');
      if (PATENTES.test(patente)) return hacerCupon(patente);
      error.textContent = patente ? 'Esa patente no está completa. Escribila como AA000AA o AAA000.' : 'Escribí la patente para buscar el cupón.';
      campo.setAttribute('aria-invalid', 'true'); campo.focus();
    } }, crear('label', { htmlFor: 'patente', textContent: 'Patente del vehículo' }), fila(campo, crear('button', { type: 'submit', textContent: 'Dar la patente' }), volver()), error);
    mostrar('No hay problema, te lo imprimo de nuevo. Decime la patente del vehículo.', form);
  }

  const cuponPara = (patente) => {
    const nuevo = dibujarCupon(logo, patente), mapa = hojas.cupon.o.material.map;
    mapa.image = nuevo; mapa.needsUpdate = true; return nuevo;
  };
  const enMarco = (lienzo, patente) => {
    const marco = crear('div', { className: 'marco', tabIndex: 0 }, imagen(lienzo, `Cupón de pago de ejemplo para la patente ${patente}, cuota 1 de 3. No sirve para pagar.`, 'cupon'));
    marco.setAttribute('role', 'group'); marco.setAttribute('aria-label', 'Cupón de pago'); return marco;
  };

  function hacerCupon(patente) {
    mostrar(`${patente}, perfecto. Te imprimo el cupón…`);
    const nuevo = cuponPara(patente);
    imprimir('cupon', 0, 0.29, () => {
      mandar('cupon', null, [SILLA.x, MESA + 0.002, -5.5]);
      entregar('Acá tenés tu cupón de pago.', enMarco(nuevo, patente), fila(boton('Gracias, me lo llevo', terminar), boton('Hacer una póliza', pedirPapeles, 'suave')));
    });
  }

  const punta = new THREE.Vector3();
  // Cuando el joven sale, la vista pasa a la calle: desde adentro lo tapan las persianas.
  const CALLE = { x: M.auto.x + 0.3, y: 2.5, z: M.auto.z + 8.3 };
  let eraAfuera = false;
  const seguirlo = (dt) => {
    const p = encargo.donde, afuera = encargo.afuera(), corte = afuera !== eraAfuera; eraAfuera = afuera;
    vista.avance = 1; vista.alto = afuera ? CALLE.y : null; if (afuera) { j.x = CALLE.x; j.z = CALLE.z; } else { j.x = SILLA.x; j.z = SILLA.z; }
    vista.baja = mezclar(vista.baja, 0, 1 - Math.exp(-3 * dt)); // adentro se para para verlo
    const dx = p.x - j.x, dz = p.z - j.z, ojo = afuera ? CALLE.y : M.jugador.ojos - vista.baja, d = Math.atan2(-dx, -dz) * (afuera ? 0.65 : 1) - j.giro, k = corte || calmo ? 1 : 1 - Math.exp(-3.5 * dt);
    j.giro += Math.atan2(Math.sin(d), Math.cos(d)) * k;
    j.inclinacion = mezclar(j.inclinacion, afuera ? -0.3 : Math.atan2(p.y + 0.95 - ojo, Math.hypot(dx, dz)) - 0.08, k);
  };

  const cuadro = (dt) => {
    if (!modo) eraAfuera = false;
    for (const h of Object.values(hojas)) {
      if (!h.o.visible) continue;
      h.o.rotation.z = mezclar(h.o.rotation.z, h.girar, 1 - Math.exp(-6 * dt));
      if (h.sale) { h.sale.va = Math.min(1, h.sale.va + dt / 1.5); h.o.position.x = mezclar(h.sale.de, h.sale.a, h.sale.va); }
      if (h.enMano) { gesto.punta(punta); punta.y -= 0.02; h.o.position.lerp(punta, 1 - Math.exp(-14 * dt)); }
      if (!h.meta) continue;
      h.o.position.lerp(h.meta, calmo ? 1 : 1 - Math.exp(-5 * dt));
      if (h.o.position.distanceTo(h.meta) < 0.004) { h.o.position.copy(h.meta); h.meta = null; if (h.seVa) h.o.visible = false; }
    }
  };
  const alIrse = () => { if (modo) encargo.cancelar(); modo = null; guardar(); };
  charla.sumar({ persona: M.chica, silla: SILLA, sentado: SENTADO, empezar: () => elegir(), alIrse, cuadro });
}
