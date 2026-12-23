import * as THREE from 'three';

// Junta en una sola malla todo lo que comparte material y no se mueve.
// Baja cientos de dibujos por cuadro a unas decenas: clave para el celular.
export function unirMallas(raiz) {
  raiz.updateMatrixWorld(true);
  const lotes = new Map();
  raiz.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.userData.suelto || o.material.transparent) return;
    const clave = `${o.material.uuid}|${o.castShadow}|${o.receiveShadow}`;
    if (!lotes.has(clave)) lotes.set(clave, []);
    lotes.get(clave).push(o);
  });
  for (const mallas of lotes.values()) {
    if (mallas.length < 2) continue;
    const partes = mallas.map((o) => {
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      return g.applyMatrix4(o.matrixWorld);
    });
    const total = partes.reduce((n, g) => n + g.attributes.position.count, 0);
    const junta = new THREE.BufferGeometry();
    for (const [nombre, k] of [['position', 3], ['normal', 3], ['uv', 2]]) {
      const datos = new Float32Array(total * k);
      let i = 0;
      for (const g of partes) { datos.set(g.attributes[nombre].array, i); i += g.attributes[nombre].array.length; }
      junta.setAttribute(nombre, new THREE.BufferAttribute(datos, k));
    }
    const una = new THREE.Mesh(junta, mallas[0].material);
    una.castShadow = mallas[0].castShadow; una.receiveShadow = mallas[0].receiveShadow;
    for (const o of mallas) { o.removeFromParent(); o.geometry.dispose(); }
    for (const g of partes) g.dispose();
    raiz.add(una);
  }
}
