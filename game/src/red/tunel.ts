// Modo de prueba: todo pasa por el servidor de la PC. Las reglas de la sala son las mismas que en directo.
import { Anfitrion, Canal, Lector, leerSala, limpiarCodigo, rechazo } from './sala';
import { VERSION } from './version';
import { COLA_MAX, Conexion, ESPERA, Eventos, SILENCIO } from './conexion';
import { Eco } from './eco';
import { leerGesto } from './gestos';

const abrir = (consulta: string) => {
  const u = new URL(`sala?${consulta}`, location.href);
  u.protocol = u.protocol === 'https:' ? 'wss:' : 'ws:';
  return new WebSocket(u.href);
};
const leer = (e: MessageEvent): any => { try { return JSON.parse(e.data); } catch { return null; } };
const CORTE = 'Se cortó la conexión con el servidor.';

export function crear(nombre: string, ev: Eventos): Conexion {
  const ws = abrir('crear=1');
  const canales = new Map<number, Canal>();
  let anfitrion: Anfitrion | null = null;
  let cerrada = false;
  const mandar = (o: unknown) => { if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(o)); };
  const latido = setInterval(() => anfitrion?.latido(performance.now()), 1000);
  const limite = setTimeout(() => { if (!anfitrion) fallar(CORTE); }, ESPERA);
  const cerrar = () => { cerrada = true; clearInterval(latido); clearTimeout(limite); ws.close(); };
  const fallar = (motivo: string) => { if (!cerrada) { cerrar(); ev.fin(motivo); } };

  ws.onclose = (e) => fallar(e.reason || CORTE);
  ws.onmessage = (e) => {
    const o = leer(e);
    if (!o || cerrada) return;
    if (o.codigo && !anfitrion) {
      anfitrion = new Anfitrion(limpiarCodigo(String(o.codigo)), nombre, ev.sala, ev.teclas, ev.pausa, ev.gesto);
      anfitrion.anunciar();
      return;
    }
    if (!anfitrion || !Number.isInteger(o.n)) return;
    if (o.abre) {
      const canal: Canal = {
        enviar: (m, prescindible) => {
          if (prescindible && ws.bufferedAmount >= COLA_MAX) return false;
          mandar({ n: o.n, m });
          return true;
        },
        cerrar: () => mandar({ n: o.n, echar: true }),
      };
      canales.set(o.n, canal);
      anfitrion.abrir(canal, performance.now());
      return;
    }
    const canal = canales.get(o.n);
    if (!canal) return;
    if (o.cierra) { canales.delete(o.n); anfitrion.cerrar(canal); } else anfitrion.recibir(canal, o.m, performance.now());
  };
  return { teclas() {}, ping: () => null, color: (c) => anfitrion?.color(c), pausa: () => anfitrion?.pausa(), gesto: (g) => anfitrion?.gesto(g), elegir: (n) => anfitrion?.elegir(n), publicar: (p) => anfitrion?.publicar(p), agregarBot: () => anfitrion?.agregarBot(), sacar: (id) => anfitrion?.sacar(id), cerrar };
}

export function entrar(codigo: string, nombre: string, niveles: number, ev: Eventos): Conexion {
  const ws = abrir(`entrar=${limpiarCodigo(codigo)}`);
  let cerrada = false;
  let dentro = false;
  let visto = performance.now();
  const mandar = (o: unknown) => { if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(o)); };
  const lector = new Lector(niveles, () => mandar({ t: 'entera' }));
  const eco = new Eco(mandar);
  const latido = setInterval(() => {
    mandar({ t: 'vivo' });
    if (dentro) eco.latido(performance.now());
    if (performance.now() - visto > SILENCIO) fallar(CORTE);
  }, 1000);
  const cerrar = () => { cerrada = true; clearInterval(latido); ws.close(); };
  const fallar = (motivo: string) => { if (!cerrada) { cerrar(); ev.fin(motivo); } };

  ws.onopen = () => mandar({ t: 'hola', nombre, v: VERSION });
  ws.onclose = (e) => fallar(e.reason || CORTE);
  ws.onmessage = (e) => {
    const m = leer(e);
    if (!m || cerrada) return;
    visto = performance.now();
    const no = rechazo(m);
    if (no) fallar(no);
    else if (m.t === 'sala') { const s = leerSala(m.s); if (s) { dentro = true; ev.sala(s); } }
    else if (m.t === 'host' && dentro) { const p = lector.leer(m.d); if (p) ev.paquete(p); }
    else if (m.t === 'gesto' && dentro) { const g = leerGesto(m.g); if (g && Number.isInteger(m.de)) ev.gesto(m.de, g); }
    else eco.leer(m, visto);
  };
  return { ping: () => eco.ping(performance.now()), teclas: (b) => mandar({ t: 'teclas', b }), color: (c) => mandar({ t: 'color', c }), pausa: () => mandar({ t: 'pausa' }), gesto: (g) => mandar({ t: 'gesto', g }), elegir() {}, publicar() {}, agregarBot() {}, sacar() {}, cerrar };
}
