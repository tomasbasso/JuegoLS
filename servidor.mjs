// Servidor local para probar el recorrido: node servidor.mjs
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('.', import.meta.url));
const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png', '.woff': 'font/woff', '.glb': 'model/gltf-binary' };
const puerto = Number(process.env.PORT) || 5178;

createServer(async (req, res) => {
  try {
    let ruta = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (ruta === '/') ruta = '/index.html';
    const archivo = normalize(join(raiz, ruta));
    const tipo = tipos[extname(archivo)];
    if (!archivo.startsWith(raiz) || !tipo || archivo.includes(`${sep}.`)) throw new Error('no');
    const datos = await readFile(archivo);
    res.writeHead(200, { 'content-type': tipo, 'cache-control': 'no-store' }).end(datos);
  } catch {
    res.writeHead(404).end('No encontrado');
  }
}).listen(puerto, '127.0.0.1', () => console.log(`Recorrido en http://localhost:${puerto}`));
