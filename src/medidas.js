// Medidas en metros, estimadas a partir de las fotos de `referencias/`.
// Ejes: x crece hacia la pared del reloj; z crece hacia la calle. La pared del logo es la del fondo.
const PI = Math.PI, PI2 = PI / 2;
export const M = {
  sala: { izq: -5.1, der: 1.0, fondo: -7.3, frente: 0.6, alto: 2.75 },
  frente: { vidrioIzq: -3.9, puertaIzq: -0.48, puertaDer: 0.57, alto: 2.2 },
  vereda: {
    y: -0.34, fachada: 1.0, cordon: 5.2, x0: -66, x1: 34,
    cordonEnfrente: 17, fachadaEnfrente: 20.5,
    // Escalones uno dentro del otro, de arriba hacia abajo, y rampa pegada a la pared.
    escalones: [
      { x0: -0.55, x1: 0.85, z1: 1.8, y: 0 },
      { x0: -1.0, x1: 1.0, z1: 2.1, y: -0.113 },
      { x0: -1.45, x1: 1.4, z1: 2.42, y: -0.227 },
    ],
    rampa: 3.5,
    arboles: [-6.8, -2.9, 2.8], canteros: 3.95, poste: { x: 5.9, z: 4.1 },
  },
  mostrador: { x0: -0.95, x1: 0.97, z: -2.95, prof: 0.62, alto: 1.1 },
  senor: { nombre: 'Mario', x: -0.2, z: -3.85, cartel: 1.98 },
  chica: { nombre: 'Andrea', cartel: 1.5, x: -1.116, z: -6.356, giro: -0.82 },
  impresoraChica: { x: -1.905, z: -6.52, salida: 0.893, frente: 0.174 }, // a la derecha de la chica; la hoja sale hacia +x
  impresoraTomi: { x: -4.33, z: -0.75, salida: 0.917, frente: 0.171 }, // la hoja sale hacia z-
  senora: { nombre: 'Clarisa', cartel: 1.5, x: -3.3, z: -6.36, giro: 0.06 },
  joven: { nombre: 'Tomi', cartel: 1.58, x: -4.21, z: -1.5, giro: PI2 - 0.25 },
  auto: { x: -0.3, z: 6.6 }, // el auto a asegurar, estacionado enfrente de la agencia
  camita: { x: -3.2, z: -6.98 },
  puertaCerca: { z0: -2.25, z1: -1.35, alto: 2.05 },
  puertaReloj: { z0: -6.3, z1: -5.5, alto: 2.05 },
  puertaFondo: { x0: -4.55, x1: -3.8, alto: 2.05 },
  escritorioIzq: { x: -3.075, z: -5.4, ancho: 1.75 },
  escritorioDer: { x: -1.225, z: -5.4, ancho: 1.95 },
  escritorioFrente: { x: -3.3, z: -1.35, ancho: 1.75 },
  mesaArbol: { x: 0.36, z: -7.07, ancho: 1.2, prof: 0.42, alto: 1.05 },
  jugador: { ojos: 1.6, radio: 0.24, velocidad: 2.1 },
  inicio: { x: -1.0, z: 4.75, giro: 0.02, inclinacion: 0.06 },
  // ?foto=fondo|frente|izquierda|derecha: cámara puesta donde se sacó cada foto, para comparar.
  fotos: {
    chica: { x: -2.3, z: -4.55, giro: -0.62, inclinacion: -0.22, ojos: 1.55, fov: 40 },
    joven: { x: -2.9, z: -0.1, giro: 0.767, inclinacion: -0.2, ojos: 1.55, fov: 42 },
    senora: { x: -3.0, z: -4.7, giro: 0.2, inclinacion: -0.24, ojos: 1.5, fov: 42 },
    senor: { x: -0.35, z: -2.1, giro: -0.08, inclinacion: -0.1, ojos: 1.6, fov: 48 },
    afuera: { x: -0.95, z: 5.7, giro: 0.08, inclinacion: 0.09, ojos: 1.5, fov: 56 },
    entrada: { x: 0.1, z: 5.1, giro: 0, inclinacion: -0.16, ojos: 1.5, fov: 50 },
    cuadra: { x: -0.7, z: 11.5, giro: 0, inclinacion: 0.03, ojos: 1.6, fov: 52 },
    vecino: { x: -10.6, z: 11.6, giro: -0.24, inclinacion: -0.16, ojos: 2.6, fov: 50 },
    rosado: { x: -23.2, z: 13, giro: 0, inclinacion: 0.03, ojos: 2.5, fov: 72 },
    plaza: { x: -4, z: 10.5, giro: PI2 + 0.05, inclinacion: 0.05, ojos: 2.2, fov: 70 },
    esquina: { x: -4, z: 10.5, giro: -PI2 - 0.05, inclinacion: 0.05, ojos: 2.2, fov: 70 },
    enfrente: { x: -4, z: 8.5, giro: PI, inclinacion: 0.05, ojos: 2.0, fov: 70 },
    farmacia: { x: -41, z: 10.3, giro: 0.3, inclinacion: -0.05, ojos: 2.6, fov: 72 },
    veterinaria: { x: -27.4, z: 7.5, giro: PI, inclinacion: 0.03, ojos: 2.4, fov: 62 },
    colorada: { x: -4.2, z: 12.2, giro: PI + 0.25, inclinacion: -0.06, ojos: 2.4, fov: 56 },
    carniceria: { x: 7.6, z: 11.8, giro: -0.32, inclinacion: -0.03, ojos: 2.5, fov: 58 },
    fondo: { x: -1.9, z: -2.65, giro: 0, inclinacion: -0.15, ojos: 1.5, fov: 44 },
    frente: { x: -2.1, z: -4.6, giro: Math.PI, inclinacion: 0, ojos: 1.5, fov: 44 },
    izquierda: { x: 0, z: -1.3, giro: Math.PI / 2, inclinacion: -0.1, ojos: 1.45, fov: 44 },
    mostrador: { x: -0.1, z: -4.75, giro: Math.PI, inclinacion: -0.42, ojos: 1.5, fov: 50 },
    fichero: { x: -2.6, z: -5.0, giro: Math.PI / 2 + 0.35, inclinacion: -0.08, ojos: 1.6, fov: 62 },
    izquierdo: { x: -3.0, z: -4.55, giro: 0, inclinacion: -0.75, ojos: 1.65, fov: 50 },
    puesto: { x: 0.2, z: -6.45, giro: Math.PI / 2 - 0.12, inclinacion: -0.45, ojos: 1.5, fov: 50 },
    puestoFrente: { x: -4.0, z: -2.2, giro: Math.PI + 0.35, inclinacion: -0.55, ojos: 1.6, fov: 66 },
    rincon: { x: -3.6, z: -1.6, giro: Math.PI + 0.42, inclinacion: -0.12, ojos: 1.6, fov: 72 },
    marron: { x: -4.1, z: -6.75, giro: -1.25, inclinacion: -0.72, ojos: 0.95, fov: 42 },
    cucha: { x: -4.15, z: -6.55, giro: -PI2 + 0.1, inclinacion: -0.5, ojos: 1.6, fov: 74 },
    derecha: { x: -0.35, z: -1.8, giro: -0.42, inclinacion: 0.02, ojos: 1.5, fov: 62 },
  },
};

// Altura del piso en cada punto: adentro 0, afuera según escalones, rampa o vereda.
export function alturaPiso(x, z) {
  const { y, fachada, cordon, cordonEnfrente, escalones, rampa } = M.vereda, [arriba] = escalones;
  if (z < fachada) return x < -6.3 ? y : 0; // la entrada de al lado está a nivel de vereda
  if (z > cordon + 0.1 && z < cordonEnfrente - 0.1) return y - 0.14; // la calle
  let alto = y;
  for (const e of escalones) if (x >= e.x0 && x <= e.x1 && z <= e.z1) alto = Math.max(alto, e.y);
  if (z <= arriba.z1 && x > arriba.x1 && x < rampa) alto = Math.max(alto, (y * (x - arriba.x1)) / (rampa - arriba.x1));
  return alto;
}
