import * as THREE from 'three';
import { unirMallas } from './unir.js';

const PI2 = Math.PI / 2;

// Kala, la perra negra de la entrada: mediana, de orejas caídas, con collar y chapita. Mira a +z.
export function crearKala() {
  const pelo = new THREE.MeshStandardMaterial({ color: '#1b1a1c', roughness: 0.72 });
  const pelo2 = new THREE.MeshStandardMaterial({ color: '#29272a', roughness: 0.8 });
  const nariz = new THREE.MeshStandardMaterial({ color: '#060607', roughness: 0.25 });
  const ojo = new THREE.MeshStandardMaterial({ color: '#5a3414', roughness: 0.15 });
  const metal = new THREE.MeshStandardMaterial({ color: '#c9ccd0', roughness: 0.3, metalness: 0.8 });
  const bola = (g, m, x, y, z, r, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) => {
    const o = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), m);
    o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(rx, 0, rz); g.add(o); return o;
  };
  const hueso = (g, m, a, b, r1, r2) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
    const o = new THREE.Mesh(new THREE.CylinderGeometry(r2, r1, A.distanceTo(B), 12), m);
    o.position.copy(A).add(B).multiplyScalar(0.5);
    o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
    g.add(o); return o;
  };

  const cuerpo = new THREE.Group();
  bola(cuerpo, pelo, 0, 0.33, 0.13, 0.115, 0.92, 1.08, 1.15);
  bola(cuerpo, pelo, 0, 0.335, 0, 0.105, 0.95, 1, 1.7);
  bola(cuerpo, pelo, 0, 0.335, -0.15, 0.1, 0.95, 1.02, 1.15);
  bola(cuerpo, pelo2, 0, 0.27, 0.19, 0.06, 1, 1.2, 0.8);
  hueso(cuerpo, pelo, [0, 0.38, 0.17], [0, 0.49, 0.25], 0.078, 0.06);
  for (const s of [-1, 1]) {
    hueso(cuerpo, pelo, [s * 0.062, 0.3, 0.17], [s * 0.062, 0.14, 0.165], 0.042, 0.026);
    hueso(cuerpo, pelo, [s * 0.062, 0.15, 0.165], [s * 0.062, 0.02, 0.175], 0.026, 0.021);
    bola(cuerpo, pelo, s * 0.062, 0.018, 0.19, 0.027, 1, 0.68, 1.35);
    bola(cuerpo, pelo, s * 0.058, 0.27, -0.17, 0.068, 0.72, 1.25, 1.05);
    hueso(cuerpo, pelo, [s * 0.062, 0.22, -0.16], [s * 0.062, 0.13, -0.225], 0.036, 0.023);
    hueso(cuerpo, pelo, [s * 0.062, 0.135, -0.225], [s * 0.062, 0.02, -0.2], 0.023, 0.02);
    bola(cuerpo, pelo, s * 0.062, 0.018, -0.185, 0.027, 1, 0.68, 1.35);
  }
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.069, 0.009, 8, 24), nariz);
  collar.position.set(0, 0.435, 0.21); collar.rotation.x = 0.95; cuerpo.add(collar);
  const chapa = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.004, 18), metal);
  chapa.position.set(0, 0.36, 0.268); chapa.rotation.x = PI2 - 0.25; cuerpo.add(chapa);

  const cabeza = new THREE.Group(); // el origen es la nuca
  bola(cabeza, pelo, 0, 0.04, 0.045, 0.076, 0.98, 0.92, 1.05);
  bola(cabeza, pelo, 0, 0.012, 0.12, 0.042, 0.95, 0.82, 1.5);
  bola(cabeza, pelo2, 0, -0.008, 0.115, 0.034, 0.95, 0.6, 1.5);
  bola(cabeza, nariz, 0, 0.026, 0.182, 0.015, 1.2, 0.85, 0.8);
  for (const s of [-1, 1]) {
    bola(cabeza, ojo, s * 0.033, 0.058, 0.107, 0.0105);
    bola(cabeza, nariz, s * 0.034, 0.059, 0.1125, 0.0065);
    bola(cabeza, metal, s * 0.031, 0.063, 0.1175, 0.0018);
    bola(cabeza, pelo2, s * 0.074, 0.035, 0.035, 0.044, 0.36, 1.25, 0.85, 0.15, s * 0.22);
  }

  const cola = new THREE.Group(); // el origen es la base
  const p = [[0, 0, 0], [0, 0.03, -0.07], [0, 0.09, -0.12], [0, 0.16, -0.135], [0, 0.22, -0.115]];
  for (let i = 1; i < p.length; i++) { hueso(cola, pelo, p[i - 1], p[i], 0.024 - i * 0.003, 0.021 - i * 0.003); bola(cola, pelo, ...p[i], 0.0225 - i * 0.003); }

  const perro = new THREE.Group();
  for (const g of [cuerpo, cabeza, cola]) { unirMallas(g); perro.add(g); }
  cabeza.position.set(0, 0.5, 0.26);
  cola.position.set(0, 0.375, -0.235);
  // Sombra suave en el piso: el perro se mueve y las sombras de la escena son fijas.
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 4, 32, 32, 31);
  gr.addColorStop(0, 'rgba(0,0,0,.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  const sombra = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.72), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  sombra.rotation.x = -PI2; sombra.position.y = 0.006; perro.add(sombra);
  perro.traverse((o) => { o.userData.suelto = true; o.castShadow = false; });

  let giroCabeza = 0;
  const mover = (t, dt, camara) => {
    const dx = camara.x - perro.position.x, dz = camara.z - perro.position.z, d = Math.hypot(dx, dz);
    let g = Math.atan2(dx, dz) - perro.rotation.y;
    g = Math.atan2(Math.sin(g), Math.cos(g));
    const ve = d < 6 && Math.abs(g) < 2;
    giroCabeza += ((ve ? THREE.MathUtils.clamp(g, -1.15, 1.15) : Math.sin(t * 0.4) * 0.4) - giroCabeza) * (1 - Math.exp(-5 * dt));
    cabeza.rotation.y = giroCabeza;
    cabeza.rotation.x = ve ? -0.28 * THREE.MathUtils.clamp(2.5 - d, 0, 1) : 0.05;
    cola.rotation.y = Math.sin(t * (d < 2.5 ? 15 : 7)) * (d < 2.5 ? 0.55 : 0.28); // más contento de cerca
    cuerpo.scale.y = 1 + Math.sin(t * 3.2) * 0.006;
  };
  return { perro, mover };
}

// La marrón: chiquita, canela con la cara y el pecho claros y orejas grandes paradas. Echada en su camita, mira a +z.
export function crearMarron() {
  const mat = (color, roughness = 0.75) => new THREE.MeshStandardMaterial({ color, roughness });
  const pelo = mat('#bd8a52'), crema = mat('#e3cfae'), rosa = mat('#b98270'), oscuro = mat('#120e0d', 0.25), ojo = mat('#2a1710', 0.15), brillo = mat('#ffffff', 0.2);
  const bola = (g, m, x, y, z, r, sx = 1, sy = 1, sz = 1, rz = 0) => {
    const o = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), m);
    o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.z = rz; g.add(o); return o;
  };
  const hueso = (g, m, a, b, r1, r2) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), o = new THREE.Mesh(new THREE.CylinderGeometry(r2, r1, A.distanceTo(B), 14), m);
    o.position.copy(A).add(B).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); g.add(o);
  };

  const cuerpo = new THREE.Group();
  bola(cuerpo, pelo, 0, 0.085, 0.07, 0.072, 1, 1.1, 1); bola(cuerpo, pelo, 0, 0.08, -0.02, 0.076, 1.02, 1, 1.4); bola(cuerpo, pelo, 0.012, 0.076, -0.11, 0.076, 1.08, 1, 1);
  bola(cuerpo, crema, 0, 0.092, 0.097, 0.058, 0.92, 1.2, 0.95);
  hueso(cuerpo, pelo, [0, 0.12, 0.075], [0, 0.205, 0.11], 0.056, 0.044); hueso(cuerpo, crema, [0, 0.115, 0.1], [0, 0.195, 0.128], 0.043, 0.034);
  for (const s of [-1, 1]) {
    bola(cuerpo, pelo, s * 0.068, 0.056, -0.095, 0.052, 0.66, 1, 1.3); bola(cuerpo, crema, s * 0.086, 0.018, -0.035, 0.017, 1, 0.8, 1.9);
    bola(cuerpo, pelo, s * 0.054, 0.066, 0.085, 0.037, 0.76, 1.2, 1); hueso(cuerpo, pelo, [s * 0.05, 0.03, 0.09], [s * 0.04, 0.022, 0.165], 0.021, 0.016);
    bola(cuerpo, crema, s * 0.04, 0.019, 0.174, 0.0185, 1, 0.75, 1.35);
  }

  const cabeza = new THREE.Group(); // el origen es la nuca
  bola(cabeza, pelo, 0, 0.034, 0.024, 0.055, 1.04, 0.95, 1.02); bola(cabeza, crema, 0, 0.025, 0.036, 0.048, 1.02, 1, 1); bola(cabeza, crema, 0, 0.008, 0.083, 0.0225, 0.95, 0.86, 1.4);
  bola(cabeza, oscuro, 0, 0.0165, 0.1125, 0.0092, 1.2, 0.88, 0.75);
  for (const s of [-1, 1]) {
    bola(cabeza, crema, s * 0.025, 0.008, 0.05, 0.029);
    bola(cabeza, oscuro, s * 0.0225, 0.036, 0.0765, 0.0098, 1.1, 0.95, 0.8); bola(cabeza, ojo, s * 0.0225, 0.036, 0.0785, 0.0085); bola(cabeza, brillo, s * 0.0205, 0.0395, 0.0866, 0.0014);
    // Oreja parada: un cono aplastado con el interior rosado asomando adelante
    for (const [m, r, h, y, z] of [[pelo, 0.028, 0.088, 0.094, 0.018], [rosa, 0.021, 0.07, 0.092, 0.0245]]) {
      const o = new THREE.Mesh(new THREE.ConeGeometry(r, h, 20), m); o.scale.z = 0.36; o.position.set(s * 0.049, y, z); o.rotation.set(0, s * 0.25, s * -0.36); cabeza.add(o);
    }
  }

  const cola = new THREE.Group(), p = [[0, 0, 0], [0.04, -0.012, -0.022], [0.08, -0.02, -0.015], [0.11, -0.022, 0.015]]; // el origen es la base
  for (let i = 1; i < p.length; i++) { hueso(cola, pelo, p[i - 1], p[i], 0.017 - i * 0.002, 0.015 - i * 0.002); bola(cola, pelo, ...p[i], 0.0152 - i * 0.002); }

  const perro = new THREE.Group();
  for (const g of [cuerpo, cabeza, cola]) { unirMallas(g); perro.add(g); }
  cabeza.position.set(0, 0.2, 0.105); cola.position.set(0.03, 0.06, -0.175);
  perro.traverse((o) => { o.userData.suelto = true; o.castShadow = false; });

  let giro = 0, alza = 0;
  const mover = (t, dt, camara) => {
    const dx = camara.x - perro.position.x, dz = camara.z - perro.position.z, d = Math.hypot(dx, dz), k = 1 - Math.exp(-5 * dt);
    let g = Math.atan2(dx, dz) - perro.rotation.y; g = Math.atan2(Math.sin(g), Math.cos(g));
    const ve = d < 4 && Math.abs(g) < 2.1;
    giro += ((ve ? THREE.MathUtils.clamp(g, -1.2, 1.2) : Math.sin(t * 0.4) * 0.35) - giro) * k;
    alza += ((ve ? THREE.MathUtils.clamp(Math.atan2(1.15, d) * 0.6, 0, 0.5) : 0) - alza) * k;
    cabeza.rotation.set(-alza, giro, 0, 'YXZ');
    cola.rotation.y = Math.sin(t * (d < 2.2 ? 13 : 3)) * (d < 2.2 ? 0.3 : 0.06); // más contenta de cerca
    cuerpo.scale.y = 1 + Math.sin(t * 2.6) * 0.008;
  };
  return { perro, mover };
}
