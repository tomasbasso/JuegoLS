import * as THREE from 'three';

// Avatares .glb con esqueleto (exportados de Avaturn en pose T): se cargan y se acomodan (sentados o de pie) moviendo los huesos.
const PI = Math.PI, ARRIBA = new THREE.Vector3(0, 1, 0), ADELANTE = new THREE.Vector3(0, 0, 1);
const COMPONENTE = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, TAMANO = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };

// Lector mínimo de GLB: mallas con esqueleto, materiales PBR y texturas incluidas. No lee animaciones ni extensiones.
export async function cargarAvatar(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`No se pudo cargar ${url}`);
  const b = await r.arrayBuffer(), vista = new DataView(b), largoJson = vista.getUint32(12, true);
  const j = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 20, largoJson))), inicio = 28 + largoJson;
  const leer = (i) => {
    const a = j.accessors[i], v = j.bufferViews[a.bufferView], T = COMPONENTE[a.componentType], k = TAMANO[a.type], bytes = T.BYTES_PER_ELEMENT;
    const desde = inicio + (v.byteOffset ?? 0) + (a.byteOffset ?? 0), salto = v.byteStride ?? k * bytes, datos = new T(a.count * k);
    const origen = new Uint8Array(b), destino = new Uint8Array(datos.buffer);
    if (salto === k * bytes) destino.set(origen.subarray(desde, desde + destino.length));
    else for (let q = 0; q < a.count; q++) destino.set(origen.subarray(desde + q * salto, desde + q * salto + k * bytes), q * k * bytes);
    return new THREE.BufferAttribute(datos, k, !!a.normalized);
  };
  const imagenes = new Map();
  const textura = async (ref, color = false) => {
    if (!ref) return null;
    const { source, sampler } = j.textures[ref.index], { bufferView, mimeType } = j.images[source], v = j.bufferViews[bufferView];
    if (!imagenes.has(source)) imagenes.set(source, new Promise((ok, mal) => {
      const img = new Image(), dir = URL.createObjectURL(new Blob([new Uint8Array(b, inicio + (v.byteOffset ?? 0), v.byteLength)], { type: mimeType }));
      img.onload = () => { URL.revokeObjectURL(dir); ok(img); }; img.onerror = mal; img.src = dir;
    }));
    const t = new THREE.Texture(await imagenes.get(source));
    t.flipY = false; t.anisotropy = 4; if (color) t.colorSpace = THREE.SRGBColorSpace;
    if (j.samplers?.[sampler]?.wrapS !== 33071) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.needsUpdate = true; return t;
  };
  const materiales = await Promise.all(j.materials.map(async (m) => {
    const p = m.pbrMetallicRoughness, [map, normalMap, orm] = await Promise.all([textura(p.baseColorTexture, true), textura(m.normalTexture), textura(p.metallicRoughnessTexture)]);
    const mat = new THREE.MeshStandardMaterial({ name: m.name, map, normalMap, roughnessMap: orm, metalnessMap: orm, roughness: p.roughnessFactor ?? 1, metalness: p.metallicFactor ?? 1, side: m.doubleSided ? THREE.DoubleSide : THREE.FrontSide });
    if (p.baseColorFactor) { mat.color.setRGB(...p.baseColorFactor.slice(0, 3)); mat.opacity = p.baseColorFactor[3]; }
    if (m.alphaMode === 'MASK') mat.alphaTest = m.alphaCutoff ?? 0.5;
    if (m.alphaMode === 'BLEND') { mat.transparent = true; mat.depthWrite = false; }
    return mat;
  }));

  const deHueso = new Set(j.skins[0].joints), raiz = new THREE.Group();
  const nodos = j.nodes.map((n, i) => {
    const o = deHueso.has(i) ? new THREE.Bone() : new THREE.Group(); o.name = n.name ?? '';
    if (n.translation) o.position.fromArray(n.translation); if (n.rotation) o.quaternion.fromArray(n.rotation); if (n.scale) o.scale.fromArray(n.scale);
    return o;
  });
  j.nodes.forEach((n, i) => n.children?.forEach((c) => nodos[i].add(nodos[c])));
  for (const i of j.scenes[0].nodes) raiz.add(nodos[i]);
  raiz.updateMatrixWorld(true);
  const inversas = leer(j.skins[0].inverseBindMatrices).array;
  const esqueleto = new THREE.Skeleton(j.skins[0].joints.map((i) => nodos[i]), j.skins[0].joints.map((_, i) => new THREE.Matrix4().fromArray(inversas, i * 16)));
  j.nodes.forEach((n) => {
    if (n.mesh === undefined) return;
    for (const p of j.meshes[n.mesh].primitives) {
      const g = new THREE.BufferGeometry();
      for (const [suyo, nuestro] of [['POSITION', 'position'], ['NORMAL', 'normal'], ['TEXCOORD_0', 'uv'], ['JOINTS_0', 'skinIndex'], ['WEIGHTS_0', 'skinWeight']]) g.setAttribute(nuestro, leer(p.attributes[suyo]));
      g.setIndex(leer(p.indices));
      const malla = new THREE.SkinnedMesh(g, materiales[p.material]); malla.name = n.name; malla.frustumCulled = false;
      raiz.add(malla); malla.bind(esqueleto, new THREE.Matrix4());
    }
  });
  return { raiz, huesos: Object.fromEntries(esqueleto.bones.map((h) => [h.name, h])) };
}

// Sentado, con las manos sobre el teclado. Mira a +z; el piso es y = 0. `manos` es la muñeca izquierda (la otra va espejada).
// Con `parado` queda de pie: la mano derecha apoyada (muñeca en `apoyo`) y el brazo izquierdo al costado.
// Con `telefono` lo sostiene en la oreja derecha y apoya la otra mano (muñeca en `reposo`).
// `manga` es hasta dónde llega la manga en la pose T: saca la piel de abajo para que no atraviese la tela al doblar el brazo.
export function acomodarAvatar({ raiz, huesos: H }, { cadera = 0.635, inclinado = 0.1, manos = [0.1, 0.815, 0.245], parado = false, apoyo = [-0.27, 1.15, 0.3], telefono = false, reposo = [0.09, 0.805, 0.34], agarre = [-0.036, -0.1, 0.002], manga = 0, alcance = 3.8, escala = 1, tonos = {} } = {}) {
  // `tonos` multiplica el color de cada material: { body: [r, g, b], hair: [...] }
  raiz.traverse((o) => { for (const k in tonos) if (o.material?.name.includes(k)) o.material.color.setRGB(...tonos[k]); });
  const persona = new THREE.Group(); raiz.scale.setScalar(escala); persona.add(raiz); persona.updateMatrixWorld(true);
  // Todo se mide respecto de la persona, así sirve también cuando ya está ubicada y girada en la oficina.
  const giroDe = (o) => o.getWorldQuaternion(new THREE.Quaternion()).premultiply(persona.quaternion.clone().invert()), lugar = (o) => persona.worldToLocal(o.getWorldPosition(new THREE.Vector3()));
  const base = new Map(Object.values(H).map((h) => [h, giroDe(h)])), eje = (a, c) => lugar(H[c]).sub(lugar(H[a])).normalize();
  // Lleva un hueso a una orientación dada en el espacio del modelo.
  const poner = (h, q) => { h.quaternion.copy(giroDe(h.parent).invert().multiply(q)); h.updateMatrixWorld(true); };
  const marco = (d, u) => { const z = d.clone().normalize(), x = u.clone().cross(z).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, z.clone().cross(x), z)); };
  const orientar = (h, d0, u0, d, u) => poner(h, marco(d, u).multiply(marco(d0, u0).invert()).multiply(base.get(h)));

  const ejes = {}; // direcciones en la pose T, antes de mover nada
  for (const L of ['Left', 'Right']) for (const [a, c] of [['UpLeg', 'Leg'], ['Leg', 'Foot'], ['Arm', 'ForeArm'], ['ForeArm', 'Hand'], ['Hand', 'HandMiddle1']]) ejes[L + a] = eje(L + a, L + c);
  const brazo = lugar(H.LeftForeArm).distanceTo(lugar(H.LeftArm)), antebrazo = lugar(H.LeftHand).distanceTo(lugar(H.LeftForeArm));

  if (manga) {
    const g = raiz.children.find((o) => o.isSkinnedMesh && o.name.includes('body')).geometry, p = g.attributes.position, n = g.attributes.normal, i0 = g.index.array, quedan = [];
    const tapado = (i, hasta) => Math.abs(p.getX(i)) > 0.13 && Math.abs(p.getX(i)) < hasta && p.getY(i) > 1.25 && p.getY(i) < 1.6;
    for (let i = 0; i < i0.length; i += 3) if (![0, 1, 2].every((q) => tapado(i0[i + q], manga - 0.05))) quedan.push(i0[i], i0[i + 1], i0[i + 2]);
    for (let i = 0; i < p.count; i++) if (tapado(i, manga)) p.setXYZ(i, p.getX(i), p.getY(i) - n.getY(i) * 0.01, p.getZ(i) - n.getZ(i) * 0.01);
    g.setIndex(quedan);
  }
  let tel = null;
  if (telefono) { // la oreja es el punto de la cabeza que más sale hacia la derecha
    const p = raiz.children.find((o) => o.isSkinnedMesh && o.name.includes('body')).geometry.attributes.position, v = new THREE.Vector3(), oreja = new THREE.Vector3(9, 0, 0), piso = H.Head.getWorldPosition(v).y / escala;
    for (let i = 0; i < p.count; i++) if (v.fromBufferAttribute(p, i).y > piso && v.x < oreja.x) oreja.copy(v);
    tel = new THREE.Group(); const pieza = (w, h, d, color, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: 0.35 })); o.position.set(x, y, z); tel.add(o); };
    pieza(0.0085, 0.146, 0.07, '#d9b3a4', 0, 0, 0); pieza(0.001, 0.138, 0.064, '#121214', 0.0046, 0, 0); pieza(0.002, 0.026, 0.024, '#121214', -0.0048, 0.054, -0.016);
    tel.position.copy(oreja).multiplyScalar(escala).add(new THREE.Vector3(-0.004, -0.035, 0.028)); tel.rotation.set(-0.42, 0.1, 0.06); persona.add(tel); tel.updateMatrixWorld(true); H.Head.attach(tel);
  }
  const caderaDePie = H.Hips.position.y; if (!parado) H.Hips.position.y = cadera / escala; persona.updateMatrixWorld(true);
  const inclinar = (h, a) => poner(h, new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), a).multiply(base.get(h)));
  inclinar(H.Spine, inclinado * 0.5); inclinar(H.Spine1, inclinado); inclinar(H.Spine2, inclinado * 1.2);

  // Brazo: con el hombro y la muñeca fijos se calcula dónde cae el codo. `dorso` es hacia dónde mira el dorso de la mano.
  const posarBrazo = (L, s, meta, polo, dMano, dorso) => {
    const hombro = lugar(H[`${L}Arm`]), recta = meta.clone().sub(hombro), d = Math.min(recta.length(), (brazo + antebrazo) * 0.995); recta.normalize();
    const a = (brazo ** 2 - antebrazo ** 2 + d ** 2) / (2 * d), alto = Math.sqrt(Math.max(0, brazo ** 2 - a ** 2)); polo.addScaledVector(recta, -polo.dot(recta)).normalize();
    const codo = hombro.clone().addScaledVector(recta, a).addScaledVector(polo, alto), dBrazo = codo.clone().sub(hombro).normalize(), dAnte = hombro.clone().addScaledVector(recta, d).sub(codo).normalize();
    const bisagra = dAnte.clone().cross(dBrazo).multiplyScalar(s).normalize();
    orientar(H[`${L}Arm`], ejes[`${L}Arm`], ARRIBA, dBrazo, bisagra);
    orientar(H[`${L}ForeArm`], ejes[`${L}ForeArm`], ARRIBA, dAnte, bisagra.add(dorso));
    orientar(H[`${L}Hand`], ejes[`${L}Hand`], ARRIBA, dMano, dorso);
  };
  // El teléfono va pegado a la cabeza, en la oreja derecha, y la mano lo sigue.
  const deTel = (x, y, z) => persona.worldToLocal(tel.localToWorld(new THREE.Vector3(x, y, z)));
  const atender = () => { const c = deTel(0, 0, 0); posarBrazo('Right', -1, deTel(...agarre), new THREE.Vector3(-0.5, -1, 0.6), deTel(0.012, 0.1, 0.03).sub(c).normalize(), deTel(-1, 0, 0).sub(c).normalize()); };

  // Un gesto pedido desde afuera, en coordenadas de la oficina: `mirada` y `mano` (qué toca con la mano derecha). `teclea` la pone a escribir y `cuelga` hace que deje el teléfono. En null vuelve a lo suyo.
  const gesto = { mirada: null, mano: null, teclea: false, cuelga: false, punta: (v) => H.RightHandMiddle1.getWorldPosition(v) };
  const mira = new THREE.Vector3(), objetivo = new THREE.Vector3(); let estirado = 0;
  const estirar = (dt) => {
    if (gesto.mano) { const p = persona.worldToLocal(gesto.mano.clone()); estirado < 0.01 ? objetivo.copy(p) : objetivo.lerp(p, 1 - Math.exp(-7 * dt)); }
    estirado += ((gesto.mano ? 1 : 0) - estirado) * (1 - Math.exp(-6 * dt)); if (!gesto.mano && estirado < 0.002) estirado = 0;
    persona.updateMatrixWorld(true);
    const hacia = objetivo.clone().sub(lugar(H.RightArm)).setY(0).normalize(), quieta = new THREE.Vector3(-manos[0], manos[1], manos[2]);
    const meta = quieta.lerp(objetivo.clone().addScaledVector(hacia, -0.1).add(new THREE.Vector3(0, 0.03, 0)), estirado);
    meta.y += 0.12 * Math.sin(PI * estirado); // levanta la mano para no arrastrarla por el escritorio
    posarBrazo('Right', -1, meta, new THREE.Vector3(-0.55, -0.6, -0.6), new THREE.Vector3(0.12, -0.1, 1).lerp(hacia.setY(-0.1), estirado).normalize(), ARRIBA);
  };

  const dedos = [];
  for (const [L, s] of [['Left', 1], ['Right', -1]]) {
    const colgado = parado && s === 1; // brazo suelto al costado
    orientar(H[`${L}UpLeg`], ejes[`${L}UpLeg`], ADELANTE, ...(parado ? [new THREE.Vector3(s * 0.05, -1, 0.02), ADELANTE] : [new THREE.Vector3(s * 0.12, -0.2, 0.97), ARRIBA]));
    orientar(H[`${L}Leg`], ejes[`${L}Leg`], ADELANTE, new THREE.Vector3(s * 0.02, -1, parado ? -0.03 : 0.06), ADELANTE);
    poner(H[`${L}Foot`], new THREE.Quaternion().setFromAxisAngle(ARRIBA, s * 0.12).multiply(base.get(H[`${L}Foot`])));
    let [meta, polo, dMano, dorso] = colgado ? [lugar(H.LeftArm).add(new THREE.Vector3(0.085, -(brazo + antebrazo) * 0.965, 0.06)), new THREE.Vector3(0.25, 0, -1), new THREE.Vector3(-0.04, -1, 0.12), new THREE.Vector3(1, 0, 0.25)]
      : telefono && s === 1 ? [new THREE.Vector3(...reposo), new THREE.Vector3(0.55, -0.6, -0.4), new THREE.Vector3(-0.75, -0.06, 0.65), ARRIBA]
      : [parado ? new THREE.Vector3(...apoyo) : new THREE.Vector3(s * manos[0], manos[1], manos[2]), new THREE.Vector3(s * 0.55, -0.6, -0.6), new THREE.Vector3(s * -0.12, -0.1, 1), ARRIBA];
    dMano.normalize(); if (tel && s === -1) atender(); else posarBrazo(L, s, meta, polo, dMano, dorso);
    if (tel && s === -1) { dMano = deTel(0.012, 0.1, 0.03).sub(deTel(0, 0, 0)).normalize(); dorso = deTel(-1, 0, 0).sub(deTel(0, 0, 0)).normalize(); }
    // Dedos apenas doblados hacia el teclado
    const flexion = dMano.clone().cross(dorso.clone().negate()).normalize();
    for (const [n, dedo] of ['Index', 'Middle', 'Ring', 'Pinky'].entries()) for (const [i, cuanto] of (tel && s === -1 ? [0.12, 0.42, 0.4] : [0.12, 0.38, 0.3]).entries()) {
      const h = H[`${L}Hand${dedo}${i + 1}`], local = flexion.clone().applyQuaternion(giroDe(h.parent).invert());
      h.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(local, cuanto)); h.updateMatrixWorld(true);
      if (i === 0 && !parado) dedos.push({ h, local, quieto: h.quaternion.clone(), fase: n * 1.7 + s * 2.1 });
    }
  }

  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 4, 32, 32, 31);
  gr.addColorStop(0, 'rgba(0,0,0,.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  const sombra = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.65), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  sombra.rotation.x = -PI / 2; sombra.position.set(0, 0.006, parado ? 0.03 : 0.15); persona.add(sombra);

  let pecho = giroDe(H.Spine2).invert(), altura = lugar(H.Head).y + 0.09;
  const qCuello = new THREE.Quaternion(), qCabeza = new THREE.Quaternion(), qDedo = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ');
  let colgado = 0; const enOreja = () => tel && colgado < 0.5;
  let giro = 0, cabeceo = 0.05, tecleo = 0, dePie = 0, ocupado = 0, celu = null;
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z), sentadoAlto = altura;
  // Para levantarse y salir a caminar. `pie`: 0 sentado, 1 parado. `marcha`: cuánto camina. `fase`: en qué punto del paso va. `foto`: cuánto levanta el celular.
  const postura = (pie, marcha, fase, foto, dar = 0) => { // `dar`: cuánto extiende la mano derecha para entregar algo
    const tiende = (s) => (s < 0 ? dar : 0);
    dePie = pie; ocupado = Math.max(marcha, foto);
    H.Hips.position.y = THREE.MathUtils.lerp(cadera / escala, caderaDePie, pie) - marcha * (0.012 + 0.014 * Math.cos(fase * 2)); persona.updateMatrixWorld(true);
    const echado = inclinado * (1 - pie) + 0.28 * Math.sin(PI * pie) + 0.025 * marcha;
    inclinar(H.Spine, echado * 0.5); inclinar(H.Spine1, echado); inclinar(H.Spine2, echado * 1.2);
    pecho = giroDe(H.Spine2).invert(); altura = sentadoAlto + (caderaDePie * escala - cadera) * pie;
    for (const [L, s] of [['Left', 1], ['Right', -1]]) {
      const f = fase + (s > 0 ? 0 : PI), va = Math.sin(f) * 0.44 * marcha, dobla = marcha * (0.12 + 0.85 * Math.max(0, Math.cos(f)));
      const muslo = v3(s * 0.12, -0.2, 0.97).lerp(v3(s * 0.03, -Math.cos(va + dobla * 0.3), Math.sin(va + dobla * 0.3)), pie), canilla = v3(s * 0.02, -1, 0.06).lerp(v3(s * 0.01, -Math.cos(va - dobla * 0.7), Math.sin(va - dobla * 0.7)), pie);
      orientar(H[`${L}UpLeg`], ejes[`${L}UpLeg`], ADELANTE, muslo, ARRIBA.clone().lerp(ADELANTE, pie));
      orientar(H[`${L}Leg`], ejes[`${L}Leg`], ADELANTE, canilla, ADELANTE);
      poner(H[`${L}Foot`], new THREE.Quaternion().setFromEuler(new THREE.Euler(pie * marcha * (dobla * 0.45 - Math.max(0, va) * 0.5), s * 0.12, 0, 'YXZ')).multiply(base.get(H[`${L}Foot`])));
      const hombro = lugar(H[`${L}Arm`]), suelto = hombro.clone().add(v3(s * 0.08, -(brazo + antebrazo) * (0.965 - 0.03 * marcha), 0.05 - va * 0.55));
      const meta = (tel && s > 0 ? v3(...reposo) : v3(s * manos[0], manos[1], manos[2])).lerp(suelto, pie).lerp(v3(s * 0.085, altura - 0.12, 0.36), foto).lerp(v3(-0.1, 1.0, 0.42), tiende(s));
      const polo = v3(s * 0.55, -0.6, -0.6).lerp(v3(s * 0.25, 0, -1), pie).lerp(v3(s * 0.6, -1, 0), foto);
      const dMano = v3(s * -0.12, -0.1, 1).lerp(v3(s * -0.04, -1, 0.12), pie).lerp(v3(s * -0.35, 0.9, 0.2), foto).lerp(v3(0, 0, 1), tiende(s)).normalize();
      posarBrazo(L, s, meta, polo, dMano, v3(0, 1, 0).lerp(v3(s, 0, 0.25), pie).lerp(v3(s * 0.75, 0.1, 0.65), foto).lerp(ARRIBA, tiende(s)).normalize());
    }
    if (!celu) { celu = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.074, 0.009), new THREE.MeshStandardMaterial({ color: '#17181b', roughness: 0.35 })); persona.add(celu); }
    celu.visible = foto > 0.35; celu.position.set(0, altura - 0.02, 0.4); sombra.position.z = 0.15 - 0.12 * pie;
  };
  const mover = (t, dt, camara) => { // teclea, y cuando alguien se acerca levanta la vista y lo sigue
    const m = gesto.mirada ?? mira.set(camara.x, 1.6, camara.z), dx = m.x - persona.position.x, dz = m.z - persona.position.z, d = Math.hypot(dx, dz), k = 1 - Math.exp(-4 * dt);
    let g = Math.atan2(dx, dz) - persona.rotation.y; g = Math.atan2(Math.sin(g), Math.cos(g));
    const ve = !!gesto.mirada || (ocupado < 0.1 && d < alcance && Math.abs(g) < 1.9);
    giro += ((ve ? THREE.MathUtils.clamp(g, enOreja() ? -0.05 : -1.1, enOreja() ? 0.5 : 1.1) : Math.sin(t * 0.3) * 0.08) - giro) * k;
    cabeceo += ((ve ? 0.02 * Math.sin(t * 1.1) - THREE.MathUtils.clamp(Math.atan2(m.y - altura, d) * 0.8, gesto.mirada ? -0.4 : -0.1, 0.35) : parado || dePie > 0.5 ? 0.03 : 0.14) - cabeceo) * k;
    tecleo += ((gesto.teclea ? 1 : ve || tel ? 0 : 1) - tecleo) * k;
    qCuello.setFromEuler(e.set(cabeceo * 0.4, giro * 0.4, 0)).multiply(base.get(H.Neck)); H.Neck.quaternion.copy(pecho).multiply(qCuello);
    qCabeza.setFromEuler(e.set(cabeceo, giro, 0)).multiply(base.get(H.Head)); H.Head.quaternion.copy(qCuello.invert()).multiply(qCabeza);
    if (tel && dePie < 0.02) {
      colgado = THREE.MathUtils.clamp(colgado + (gesto.cuelga ? dt : -dt) / 0.8, 0, 1); tel.visible = enOreja(); persona.updateMatrixWorld(true);
      if (!colgado) atender();
      else if (colgado === 1 && (gesto.mano || estirado)) estirar(dt);
      else { // baja la mano del oído al teclado
        const u = THREE.MathUtils.smoothstep(colgado, 0, 1), c = deTel(0, 0, 0);
        posarBrazo('Right', -1, deTel(...agarre).lerp(new THREE.Vector3(-manos[0], manos[1], manos[2]), u), new THREE.Vector3(-0.5, -1, 0.6).lerp(new THREE.Vector3(-0.55, -0.6, -0.6), u), deTel(0.012, 0.1, 0.03).sub(c).normalize().lerp(new THREE.Vector3(0.12, -0.1, 1), u).normalize(), deTel(-1, 0, 0).sub(c).normalize().lerp(ARRIBA, u).normalize());
      }
    } else if (!tel && (gesto.mano || estirado)) estirar(dt);
    for (const { h, local, quieto, fase } of dedos) h.quaternion.copy(quieto).premultiply(qDedo.setFromAxisAngle(local, (1 - dePie) * tecleo * 0.16 * Math.max(0, Math.sin(t * 9 + fase * 3) * Math.sin(t * 1.3 + fase))));
  };
  // Las dos manos a la vez, en coordenadas de la persona: muñeca, hacia dónde van los dedos y hacia dónde mira el dorso. `torsion` gira el torso.
  const brazos = (izquierda, derecha, torsion = 0) => {
    persona.updateMatrixWorld(true);
    for (const [h, a, g] of [[H.Spine, 0.5, 0.3], [H.Spine1, 1, 0.65], [H.Spine2, 1.2, 1]]) poner(h, new THREE.Quaternion().setFromEuler(new THREE.Euler(inclinado * a, torsion * g, 0, 'YXZ')).multiply(base.get(h)));
    pecho = giroDe(H.Spine2).invert();
    for (const [L, s, m] of [['Left', 1, izquierda], ['Right', -1, derecha]]) posarBrazo(L, s, m.muneca, v3(s * 0.6, -0.65, -0.45), m.dedos, m.dorso);
  };
  return { persona, mover, gesto, postura, brazos };
}
