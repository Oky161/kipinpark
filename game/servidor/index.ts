// Sirve el juego y retransmite mensajes dentro de cada sala. No simula nada: eso lo hace el host.
import http from 'http';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { randomInt } from 'crypto';
import { WebSocketServer, WebSocket } from 'ws';

const PUERTO = Number(process.env.PORT) || 8080;
const MAX = 8;
const RAIZ = path.join(__dirname, 'publico');
const TIPOS: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8' };
const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ';

interface Cliente { ws: WebSocket; id: number; nombre: string; vivo: boolean; sala?: Sala }
interface Sala { codigo: string; host: Cliente; gente: Cliente[] }
const salas = new Map<string, Sala>();

const servidor = http.createServer((req, res) => {
  const ruta = (req.url ?? '/').split('?')[0];
  const archivo = ruta === '/' ? 'index.html' : ruta.slice(1);
  // Solo nombres simples: no hay subcarpetas que servir.
  if (!/^[\w-]+\.(html|js|css|json)$/.test(archivo)) { res.writeHead(404).end(); return; }
  fs.readFile(path.join(RAIZ, archivo), (err, datos) => {
    if (err) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'Content-Type': TIPOS[path.extname(archivo)], 'Cache-Control': 'no-cache' }).end(datos);
  });
});

const enviar = (c: Cliente, m: unknown) => { if (c.ws.readyState === WebSocket.OPEN) c.ws.send(JSON.stringify(m)); };

function avisar(s: Sala): void {
  const gente = s.gente.map(({ id, nombre }) => ({ id, nombre }));
  for (const c of s.gente) enviar(c, { t: 'sala', codigo: s.codigo, yo: c.id, host: s.host.id, gente });
}

function salir(c: Cliente): void {
  const s = c.sala;
  if (!s) return;
  c.sala = undefined;
  s.gente = s.gente.filter((x) => x !== c);
  if (s.host === c) {
    salas.delete(s.codigo);
    for (const x of s.gente) { x.sala = undefined; enviar(x, { t: 'fin', motivo: 'El host cerró la sala.' }); }
  } else avisar(s);
}

function recibir(c: Cliente, m: any): void {
  const s = c.sala;
  if (!s && (m.t === 'crear' || m.t === 'entrar')) {
    c.nombre = String(m.nombre ?? '').trim().slice(0, 12) || 'Kipin';
    if (m.t === 'crear') {
      let codigo: string;
      do codigo = Array.from({ length: 4 }, () => LETRAS[randomInt(LETRAS.length)]).join(''); while (salas.has(codigo));
      c.id = 1;
      c.sala = { codigo, host: c, gente: [c] };
      salas.set(codigo, c.sala);
    } else {
      const destino = salas.get(String(m.codigo ?? '').toUpperCase());
      if (!destino) return enviar(c, { t: 'error', motivo: 'No existe una sala con ese código.' });
      if (destino.gente.length >= MAX) return enviar(c, { t: 'error', motivo: 'La sala está llena.' });
      c.id = 1;
      while (destino.gente.some((x) => x.id === c.id)) c.id++;
      c.sala = destino;
      destino.gente.push(c);
    }
    avisar(c.sala);
  } else if (s && m.t === 'salir') salir(c);
  else if (s && m.t === 'host' && s.host === c) {
    for (const x of s.gente) if (x !== c) enviar(x, { t: 'host', d: m.d });
  } else if (s && m.t === 'teclas' && s.host !== c && Number.isInteger(m.b)) enviar(s.host, { t: 'teclas', id: c.id, b: m.b & 15 });
}

const wss = new WebSocketServer({ server: servidor, maxPayload: 32 * 1024 });
const clientes = new Set<Cliente>();
wss.on('connection', (ws) => {
  const c: Cliente = { ws, id: 0, nombre: '', vivo: true };
  clientes.add(c);
  ws.on('pong', () => { c.vivo = true; });
  ws.on('message', (datos) => {
    try {
      const m = JSON.parse(datos.toString());
      if (m && typeof m === 'object') recibir(c, m);
    } catch { ws.close(); }
  });
  ws.on('error', () => ws.terminate());
  ws.on('close', () => { clientes.delete(c); salir(c); });
});
setInterval(() => {
  for (const c of clientes) {
    if (!c.vivo) c.ws.terminate();
    else { c.vivo = false; c.ws.ping(); }
  }
}, 5000);

servidor.on('error', (e) => { console.error(`No se pudo abrir el puerto ${PUERTO}: ${e.message}`); process.exit(1); });
servidor.listen(PUERTO, () => {
  console.log(`KipinPark en http://localhost:${PUERTO}`);
  for (const redes of Object.values(os.networkInterfaces()))
    for (const r of redes ?? []) if (r.family === 'IPv4' && !r.internal) console.log(`En tu red: http://${r.address}:${PUERTO}`);
});
