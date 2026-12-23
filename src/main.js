import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { M, alturaPiso } from './medidas.js';
import { crearOficina } from './oficina.js';
import { cargarAvatar } from './avatar.js';
import { crearEncargo } from './encargo.js';
import { crearCharla } from './charla.js';
import { crearTramite } from './tramite.js';
import { crearCampo } from './campo.js';

const $ = (id) => document.getElementById(id);
const vista = $('vista'), inicio = $('inicio'), ayuda = $('ayuda'), palanca = $('palanca'), perilla = $('perilla');
const tactil = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 1;
const foto = M.fotos[new URLSearchParams(location.search).get('foto')]; // ?foto=fondo|frente|izquierda|derecha

const render = new THREE.WebGLRenderer({ canvas: vista, antialias: true });
render.setPixelRatio(Math.min(devicePixelRatio, tactil ? 1.75 : 2));
render.toneMapping = THREE.NeutralToneMapping;
render.shadowMap.enabled = true;
render.shadowMap.type = THREE.PCFShadowMap;
render.shadowMap.autoUpdate = false; // nada se mueve: las sombras se calculan una sola vez
render.shadowMap.needsUpdate = true;

// Se pide ya mismo, en paralelo con lo demás. Si alguno falla, queda su modelo hecho a mano.
const pedidoAvatares = Promise.all(['joven', 'chica', 'senor', 'senora'].map(async (n) => [n, await cargarAvatar(`./modelos/${n}.glb`).catch((e) => { console.warn(e); return null; })])).then(Object.fromEntries);

const escena = new THREE.Scene();
escena.background = new THREE.Color('#8fbce0');
const pmrem = new THREE.PMREMGenerator(render);
escena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
escena.environmentIntensity = 0.28;
pmrem.dispose();

// Con onload y no decode(): decode() puede quedar esperando si la pestaña no está a la vista.
const imgLogo = new Image();
await new Promise((ok, mal) => { imgLogo.onload = ok; imgLogo.onerror = mal; imgLogo.src = './marca/logo-blanco.png'; });
// Los carteles se dibujan con Sora: hay que tenerla antes.
await Promise.allSettled([document.fonts.load('400 20px Sora'), document.fonts.load('700 20px Sora')]);
const { oficina, choques, ponerHora, animar, gestoChica, laptopSenora, senora, sillaVisitaJoven, joven } = crearOficina(imgLogo, await pedidoAvatares);
setInterval(() => ponerHora(), 10000);
escena.add(oficina);

const camara = new THREE.PerspectiveCamera(70, 1, 0.05, 280);
camara.rotation.order = 'YXZ';
const j = { ...(foto ?? M.inicio) };

function ajustar() {
  const w = innerWidth, h = innerHeight;
  render.setSize(w, h, false);
  camara.aspect = w / h;
  camara.fov = foto ? foto.fov : w < h ? 74 : 60;
  camara.updateProjectionMatrix();
}
addEventListener('resize', ajustar);
ajustar();

// ---------- Movimiento y choques ----------
const teclas = new Set();
const eje = { x: 0, y: 0 }; // palanca táctil
let andando = false;

function resolver() {
  const r = M.jugador.radio, V = M.vereda;
  for (let vuelta = 0; vuelta < 3; vuelta++) {
    for (const c of choques) {
      const px = THREE.MathUtils.clamp(j.x, c.x0, c.x1), pz = THREE.MathUtils.clamp(j.z, c.z0, c.z1);
      const dx = j.x - px, dz = j.z - pz, d = Math.hypot(dx, dz);
      if (d >= r) continue;
      if (d > 1e-6) { j.x = px + (dx / d) * r; j.z = pz + (dz / d) * r; continue; }
      // El centro quedó adentro: sale por el lado más cercano.
      const salidas = [[j.x - c.x0, 'x', c.x0 - r], [c.x1 - j.x, 'x', c.x1 + r], [j.z - c.z0, 'z', c.z0 - r], [c.z1 - j.z, 'z', c.z1 + r]];
      const [, e, v] = salidas.sort((a, b) => a[0] - b[0])[0];
      j[e] = v;
    }
    j.x = THREE.MathUtils.clamp(j.x, V.x0, V.x1);
    j.z = THREE.MathUtils.clamp(j.z, -29.5 + r, V.fachadaEnfrente - r);
  }
}

const apretado = () => choques.some((c) => Math.hypot(
  j.x - THREE.MathUtils.clamp(j.x, c.x0, c.x1), j.z - THREE.MathUtils.clamp(j.z, c.z0, c.z1)) < M.jugador.radio - 0.005);

const vel = { x: 0, z: 0 };
function paso(dt) {
  const t = (...cs) => (cs.some((c) => teclas.has(c)) ? 1 : 0);
  j.giro += (t('ArrowLeft') - t('ArrowRight')) * 1.8 * dt;
  let lado = t('KeyD') - t('KeyA') + eje.x;
  let frente = t('KeyW', 'ArrowUp') - t('KeyS', 'ArrowDown') - eje.y;
  const n = Math.hypot(lado, frente);
  if (n > 1) { lado /= n; frente /= n; }
  const v = M.jugador.velocidad * (j.z > 2.4 ? 1.7 : 1), // afuera se camina más rápido: la cuadra es larga
    s = Math.sin(j.giro), c = Math.cos(j.giro), k = 1 - Math.exp(-12 * dt);
  vel.x += ((lado * c - frente * s) * v - vel.x) * k;
  vel.z += ((-lado * s - frente * c) * v - vel.z) * k;
  const x0 = j.x, z0 = j.z;
  j.x += vel.x * dt; j.z += vel.z * dt;
  resolver();
  if (apretado()) { j.x = x0; j.z = z0; } // hueco más angosto que el jugador
}

function mirar(dx, dy, sens) {
  if (!andando || charla.ocupado()) return;
  j.giro -= dx * sens;
  j.inclinacion = THREE.MathUtils.clamp(j.inclinacion - dy * sens, -1.3, 1.3);
}

// ---------- Controles ----------
const deMovimiento = /^(Key[WASD]|Arrow(Up|Down|Left|Right))$/;
addEventListener('keydown', (e) => {
  if (!andando || e.metaKey || e.ctrlKey || e.altKey || !deMovimiento.test(e.code)) return;
  teclas.add(e.code); e.preventDefault(); ocultarAyuda();
});
addEventListener('keyup', (e) => teclas.delete(e.code));
const soltarTodo = () => { teclas.clear(); eje.x = eje.y = 0; perilla.style.transform = ''; };
addEventListener('blur', soltarTodo);
document.addEventListener('visibilitychange', soltarTodo);

let dedo = null;
vista.addEventListener('pointerdown', (e) => {
  if (!andando || dedo || document.pointerLockElement) return;
  dedo = { id: e.pointerId, x: e.clientX, y: e.clientY };
  vista.setPointerCapture(e.pointerId);
});
vista.addEventListener('pointermove', (e) => {
  if (document.pointerLockElement === vista) return mirar(e.movementX, e.movementY, 0.0022);
  if (!dedo || e.pointerId !== dedo.id) return;
  mirar(-(e.clientX - dedo.x), -(e.clientY - dedo.y), 0.0045); // arrastrar mueve la escena
  dedo.x = e.clientX; dedo.y = e.clientY;
});
for (const ev of ['pointerup', 'pointercancel']) vista.addEventListener(ev, (e) => { if (dedo?.id === e.pointerId) dedo = null; });

// Después de Esc, un clic en la escena vuelve a capturar el mouse.
vista.addEventListener('click', () => {
  if (andando && !tactil && !document.pointerLockElement) Promise.resolve(vista.requestPointerLock?.()).catch(() => {});
});

let idPalanca = null;
const moverPalanca = (e) => {
  const b = palanca.getBoundingClientRect(), R = b.width / 2;
  let x = (e.clientX - b.left - R) / R, y = (e.clientY - b.top - R) / R;
  const n = Math.max(1, Math.hypot(x, y));
  x /= n; y /= n;
  const quieta = Math.hypot(x, y) < 0.12;
  eje.x = quieta ? 0 : x; eje.y = quieta ? 0 : y;
  perilla.style.transform = `translate(${x * 40}px, ${y * 40}px)`;
};
palanca.addEventListener('pointerdown', (e) => {
  if (idPalanca !== null) return;
  idPalanca = e.pointerId; palanca.setPointerCapture(e.pointerId); moverPalanca(e); ocultarAyuda();
});
palanca.addEventListener('pointermove', (e) => { if (e.pointerId === idPalanca) moverPalanca(e); });
for (const ev of ['pointerup', 'pointercancel']) palanca.addEventListener(ev, (e) => {
  if (e.pointerId !== idPalanca) return;
  idPalanca = null; eje.x = eje.y = 0; perilla.style.transform = '';
});

// ---------- Trámites ----------
// Foto de verdad de la escena: se dibuja desde el celular del joven y se recorta a 4:3.
const lenteFoto = new THREE.PerspectiveCamera(50, 1, 0.05, 280);
function sacarFoto(desde, hacia) {
  const { width: w, height: h } = vista, ancho = Math.min(w, h * 4 / 3), alto = ancho * 3 / 4;
  lenteFoto.aspect = w / h; lenteFoto.fov = 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(29)) * h / alto)); lenteFoto.updateProjectionMatrix();
  lenteFoto.position.copy(desde); lenteFoto.lookAt(hacia); render.render(escena, lenteFoto);
  const c = document.createElement('canvas'); c.width = 640; c.height = 480;
  c.getContext('2d').drawImage(vista, (w - ancho) / 2, (h - alto) / 2, ancho, alto, 0, 0, 640, 480);
  return c;
}
const encargo = joven && crearEncargo({ ...joven, sacarFoto });
const charla = crearCharla({
  j,
  alEmpezar() {
    andando = false; soltarTodo(); vel.x = vel.z = 0; dedo = null; idPalanca = null;
    palanca.hidden = true; ayuda.hidden = true;
    if (document.pointerLockElement) document.exitPointerLock();
  },
  alTerminar() {
    andando = true; palanca.hidden = !tactil;
    vista.focus({ preventScroll: true });
    if (!tactil) Promise.resolve(vista.requestPointerLock?.()).catch(() => {});
  },
});

crearTramite({ charla, escena, logo: imgLogo, j, gesto: gestoChica, encargo });
const caminata = senora.cuerpo && crearEncargo({ ...senora, casa: M.senora, corre: [0, -0.22], regreso: [[-4.4, -3.4], [-4.27, -5.0], [-4.25, -6.45]] });
crearCampo({ charla, escena, logo: imgLogo, j, encargo, joven, senora, caminata, laptop: laptopSenora, silla: sillaVisitaJoven });

// ---------- Nombres ----------
// Al acercarse y mirar a alguien aparece su nombre arriba de la cabeza.
const cartel = $('nombre'), cabeza = new THREE.Vector3(), adelante = new THREE.Vector3();
function nombrar() {
  let quien = null, mejor = 0.86;
  if (andando && !charla.ocupado()) for (const p of [M.senor, M.chica, M.senora, M.joven]) {
    const anda = p === M.joven ? encargo : p === M.senora ? caminata : null, { x, z } = anda?.donde ?? p, dx = x - j.x, dz = z - j.z, d = Math.hypot(dx, dz);
    const frente = (-Math.sin(j.giro) * dx - Math.cos(j.giro) * dz) / (d || 1);
    if (d < 2.6 && frente > mejor) { mejor = frente; quien = p; cabeza.set(x, p.cartel + (anda ? anda.donde.y + 0.4 * anda.parado() : 0), z); }
  }
  if (quien) {
    adelante.copy(cabeza).project(camara); cartel.textContent = quien.nombre;
    cartel.style.transform = `translate(${(adelante.x + 1) / 2 * innerWidth}px, ${Math.max(40, (1 - adelante.y) / 2 * innerHeight)}px) translate(-50%, -100%)`;
  }
  cartel.hidden = !quien;
}

// ---------- Inicio ----------
document.body.classList.toggle('tactil', tactil);
if (tactil) $('instrucciones').textContent = 'Caminá con la palanca de la izquierda. Arrastrá el dedo para mirar.';
function ocultarAyuda() { ayuda.style.opacity = 0; }
$('entrar').addEventListener('click', () => {
  andando = true;
  inicio.hidden = true;
  palanca.hidden = !tactil;
  vista.focus({ preventScroll: true });
  if (tactil) return;
  ayuda.textContent = 'W, A, S y D para caminar. Con Esc soltás el mouse; con un clic volvés.';
  ayuda.hidden = false;
  // Si el navegador no deja capturar el mouse, se mira arrastrando.
  Promise.resolve(vista.requestPointerLock?.()).catch(() => { ayuda.textContent = 'W, A, S y D para caminar. Arrastrá para mirar.'; });
});
// Prepara materiales y texturas sin congelar la página, y recién ahí habilita el botón.
camara.position.set(j.x, M.jugador.ojos, j.z); camara.rotation.set(j.inclinacion, j.giro, 0);
performance.mark('armado');
await render.compileAsync(escena, camara);
performance.mark('compilado');
const texturas = new Set();
escena.traverse((o) => { if (o.material?.map) texturas.add(o.material.map); });
let corte = performance.now();
for (const t of texturas) {
  if (t.image?.width) render.initTexture(t);
  if (performance.now() - corte > 50) { await new Promise((ok) => setTimeout(ok)); corte = performance.now(); }
}
performance.mark('texturas');
render.render(escena, camara);
performance.mark('dibujado');
if (foto) inicio.hidden = true;
$('entrar').disabled = false;
$('entrar').textContent = 'Entrar';

let antes = performance.now(), piso = alturaPiso(j.x, j.z);
render.setAnimationLoop((ahora) => {
  const dt = Math.min(0.05, Math.max(0, (ahora - antes) / 1000));
  antes = ahora;
  if (andando && !charla.ocupado()) paso(dt);
  charla.mover(dt, andando);
  piso += (alturaPiso(j.x, j.z) - piso) * (1 - Math.exp(-9 * dt)); // sube y baja los escalones sin saltos
  encargo?.mover(dt); caminata?.mover(dt);
  camara.position.set(j.x, charla.vista.alto ?? piso + (foto?.ojos ?? M.jugador.ojos) - charla.vista.baja, j.z);
  animar(ahora / 1000, dt, j);
  camara.rotation.set(j.inclinacion, j.giro, 0);
  render.render(escena, camara);
  nombrar();
});

// Para pruebas desde la consola.
window.recorrido = { j, choques, paso, teclas, render, encargo, caminata };
