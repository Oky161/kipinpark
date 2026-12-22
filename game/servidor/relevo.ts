// Relevo del modo túnel: pasa mensajes entre el host y sus invitados, con límites. No los interpreta.
import type http from 'http';
import { randomInt } from 'crypto';
import { WebSocketServer, WebSocket } from 'ws';
import { LARGO_CODIGO, LETRAS } from '../src/red/sala';

export { WebSocket };
export const LIMITES = { conexiones: 40, salas: 4, porSala: 16, fallosPorMinuto: 20, mensajesInvitado: 150, mensajesHost: 2500, cola: 256 * 1024 };

interface Sala { host: WebSocket; invitados: Map<number, WebSocket>; proximo: number }

export function montarRelevo(servidor: http.Server): WebSocketServer {
  const salas = new Map<string, Sala>();
  const vivos = new WeakSet<WebSocket>();
  let fallos: number[] = [];
  const wss = new WebSocketServer({
    server: servidor, path: '/sala', maxPayload: 32 * 1024,
    // Otra página abierta en el navegador de alguien no puede usar el relevo.
    verifyClient: ({ req }: { req: http.IncomingMessage }) => {
      try { return new URL(req.headers.origin ?? '').host === req.headers.host; } catch { return false; }
    },
  });
  const mandar = (ws: WebSocket, o: unknown) => {
    if (ws.readyState === WebSocket.OPEN && ws.bufferedAmount < LIMITES.cola) ws.send(typeof o === 'string' ? o : JSON.stringify(o));
  };

  /** Lee JSON y corta a quien se pase de mensajes por segundo. */
  const escuchar = (ws: WebSocket, tope: number, f: (m: any) => void) => {
    let desde = Date.now(), cuenta = 0;
    ws.on('message', (d) => {
      const t = Date.now();
      if (t - desde >= 1000) { desde = t; cuenta = 0; }
      if (++cuenta > tope) { ws.close(1008, 'Demasiados mensajes.'); return; }
      let m: any;
      try { m = JSON.parse(d.toString()); } catch { ws.close(1008, 'Mensaje inválido.'); return; }
      if (m && typeof m === 'object') f(m);
    });
  };

  wss.on('connection', (ws, req) => {
    vivos.add(ws);
    ws.on('pong', () => vivos.add(ws));
    ws.on('error', () => ws.terminate());
    if (wss.clients.size > LIMITES.conexiones) { ws.close(1013, 'El servidor está lleno.'); return; }
    const q = new URL(req.url ?? '/', 'http://x').searchParams;

    if (q.has('crear')) {
      if (salas.size >= LIMITES.salas) { ws.close(1013, 'Hay demasiadas salas abiertas.'); return; }
      let codigo: string;
      do codigo = Array.from({ length: LARGO_CODIGO }, () => LETRAS[randomInt(LETRAS.length)]).join(''); while (salas.has(codigo));
      const sala: Sala = { host: ws, invitados: new Map(), proximo: 1 };
      salas.set(codigo, sala);
      escuchar(ws, LIMITES.mensajesHost, (m) => {
        const g = sala.invitados.get(m.n);
        if (!g) return;
        if (m.echar) g.close(1000, 'Saliste de la sala.'); else mandar(g, m.m);
      });
      ws.on('close', () => { salas.delete(codigo); for (const g of sala.invitados.values()) g.close(1000, 'El host cerró la sala.'); });
      mandar(ws, { codigo });
      return;
    }

    const ahora = Date.now();
    fallos = fallos.filter((t) => ahora - t < 60000);
    if (fallos.length >= LIMITES.fallosPorMinuto) { ws.close(1013, 'Demasiados intentos. Esperá un minuto.'); return; }
    const sala = salas.get(q.get('entrar') ?? '');
    if (!sala) { fallos.push(ahora); ws.close(1000, 'No existe una sala con ese código.'); return; }
    if (sala.invitados.size >= LIMITES.porSala) { ws.close(1013, 'La sala está llena.'); return; }
    const n = sala.proximo++;
    sala.invitados.set(n, ws);
    mandar(sala.host, { n, abre: true });
    escuchar(ws, LIMITES.mensajesInvitado, (m) => mandar(sala.host, { n, m }));
    ws.on('close', () => { sala.invitados.delete(n); mandar(sala.host, { n, cierra: true }); });
  });

  const pulso = setInterval(() => {
    for (const ws of wss.clients) { if (!vivos.has(ws)) ws.terminate(); else { vivos.delete(ws); ws.ping(); } }
  }, 10000);
  wss.on('close', () => clearInterval(pulso));
  return wss;
}
