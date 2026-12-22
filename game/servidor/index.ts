// npm start: entrega los mismos archivos que GitHub Pages (modo directo).
// npm run tunel: además releva las partidas y abre un link público temporal con cloudflared.
import http from 'http';
import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';
import { montarRelevo } from './relevo';

const TUNEL = process.argv.includes('--tunel');
const SIN_LINK = process.argv.includes('--sin-link');
const PUERTO = Number(process.env.PORT) || (TUNEL ? 8081 : 8080);
const RAIZ = path.join(__dirname, 'publico');
const TIPOS: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.json': 'application/json; charset=utf-8' };

const servidor = http.createServer((req, res) => {
  const ruta = (req.url ?? '/').split('?')[0];
  const archivo = ruta === '/' ? 'index.html' : ruta.slice(1);
  // Solo nombres simples: no hay subcarpetas que servir.
  if (!/^[\w-]+\.(html|js|css|svg|json)$/.test(archivo)) { res.writeHead(404).end(); return; }
  const cabeceras = { 'Content-Type': TIPOS[path.extname(archivo)], 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' };
  if (archivo === 'modo.json') { res.writeHead(200, cabeceras).end(JSON.stringify({ modo: TUNEL ? 'tunel' : 'directo' })); return; }
  fs.readFile(path.join(RAIZ, archivo), (err, datos) => {
    if (err) { res.writeHead(404).end(); return; }
    res.writeHead(200, cabeceras).end(datos);
  });
});

function abrirLink(): void {
  const p = spawn('cloudflared', ['tunnel', '--no-autoupdate', '--url', `http://127.0.0.1:${PUERTO}`], { stdio: ['ignore', 'ignore', 'pipe'] });
  let visto = false;
  let texto = '';
  p.stderr.on('data', (d) => {
    if (visto) return;
    texto = (texto + d).slice(-8000);
    const link = /https:\/\/(?!api\.)[a-z0-9-]+\.trycloudflare\.com/.exec(texto);
    if (link) { visto = true; console.log(`\nLink para tus amigos: ${link[0]}\nEntrá vos también por ahí. Ctrl+C lo cierra.\n`); }
  });
  p.on('error', () => console.log('\nFalta cloudflared, así que no hay link público. Instalalo y volvé a abrir la terminal:\n  winget install --id Cloudflare.cloudflared\n'));
  p.on('exit', (c) => { if (c !== null) { console.log(`El túnel se cerró (código ${c}).`); if (!visto) console.log(texto); } });
  process.on('exit', () => p.kill());
  process.on('SIGINT', () => process.exit());
}

if (TUNEL) montarRelevo(servidor);
servidor.on('error', (e) => { console.error(`No se pudo abrir el puerto ${PUERTO}: ${e.message}`); process.exit(1); });
const listo = () => {
  console.log(`KipinPark (modo ${TUNEL ? 'túnel' : 'directo'}) en http://localhost:${PUERTO}`);
  if (TUNEL && !SIN_LINK) abrirLink();
};
// Con túnel solo se escucha en esta PC: de afuera se entra únicamente por el link.
if (TUNEL) servidor.listen(PUERTO, '127.0.0.1', listo); else servidor.listen(PUERTO, listo);
