// Conexión directa entre navegadores. PeerJS solo presenta a los jugadores; la partida no pasa por él.
import { Peer, DataConnection } from 'peerjs';
import { COLA_MAX, Conexion, ESPERA, Eventos, SILENCIO } from './conexion';
import { Eco } from './eco';
import { leerGesto } from './gestos';
import { abrirRapido } from './rapido';
import { Anfitrion, Canal, CanalRapido, LARGO_CODIGO, LETRAS, leerSala, limpiarCodigo, rechazo } from './sala';
import { VERSION } from './version';
import { REPETIR, Visitante } from './visitante';

const PREFIJO = 'tukipark-v1-';
/** Largo máximo de un mensaje del canal rápido: lo que manda un invitado y lo que manda el host. */
const TOPE_INVITADO = 512, TOPE_HOST = 64 * 1024;

const nuevoCodigo = () => {
  // 31 letras: se descartan los bytes que harían a unas más probables que otras.
  let s = '';
  while (s.length < LARGO_CODIGO) {
    const b = crypto.getRandomValues(new Uint8Array(1))[0];
    if (b < 248) s += LETRAS[b % LETRAS.length];
  }
  return s;
};

const motivoDe = (tipo: string) => ({
  'peer-unavailable': 'No existe una sala con ese código.',
  'browser-incompatible': 'Este navegador no permite conexiones directas.',
} as Record<string, string>)[tipo] ?? 'No se pudo contactar al servicio que arma las salas. Probá de nuevo.';

const canalDe = (c: DataConnection): Canal => ({
  enviar(m, prescindible) {
    if (!c.open || (prescindible && (c.dataChannel?.bufferedAmount ?? 0) > COLA_MAX)) return false;
    c.send(m);
    return true;
  },
  // Con margen para que salga el último mensaje.
  cerrar: () => { setTimeout(() => c.close(), 200); },
});

export function crear(nombre: string, ev: Eventos, intento = 0): Conexion {
  const codigo = nuevoCodigo();
  const peer = new Peer(PREFIJO + codigo, { debug: 0 });
  let cerrada = false;
  let abierta = false;
  let otra: Conexion | null = null;
  const anfitrion = new Anfitrion(codigo, nombre, ev.sala, ev.teclas, ev.pausa, ev.gesto);
  const latido = setInterval(() => anfitrion.latido(performance.now()), 1000);
  const cerrar = () => { cerrada = true; clearInterval(latido); peer.destroy(); otra?.cerrar(); };
  const fallar = (motivo: string) => { if (!cerrada) { cerrar(); ev.fin(motivo); } };
  const limite = setTimeout(() => { if (!abierta) fallar(motivoDe('')); }, ESPERA);

  peer.on('open', () => { if (!abierta) { abierta = true; clearTimeout(limite); anfitrion.anunciar(); } });
  peer.on('connection', (c) => {
    const canal = canalDe(c);
    c.on('open', () => {
      canal.rapido = abrirRapido(c, TOPE_INVITADO, (m) => anfitrion.recibirRapido(canal, m, performance.now()));
      anfitrion.abrir(canal, performance.now());
    });
    c.on('data', (m) => anfitrion.recibir(canal, m, performance.now()));
    c.on('close', () => anfitrion.cerrar(canal));
    c.on('error', () => anfitrion.cerrar(canal));
  });
  // Si se corta el servicio de presentación, la partida sigue; solo hace falta para que entre más gente.
  peer.on('disconnected', () => { if (!cerrada && abierta) setTimeout(() => { if (!cerrada && peer.disconnected && !peer.destroyed) peer.reconnect(); }, 3000); });
  peer.on('error', (e) => {
    if (abierta || cerrada) return;
    clearTimeout(limite);
    if (e.type === 'unavailable-id' && intento < 3) { cerrar(); otra = crear(nombre, ev, intento + 1); } else fallar(motivoDe(e.type));
  });
  return {
    teclas() {},
    color: (c) => (otra ?? anfitrion).color(c),
    pausa: () => (otra ?? anfitrion).pausa(),
    gesto: (g) => (otra ?? anfitrion).gesto(g),
    elegir: (n) => (otra ?? anfitrion).elegir(n),
    agregarBot: () => (otra ?? anfitrion).agregarBot(),
    sacar: (id) => (otra ?? anfitrion).sacar(id),
    ping: () => null,
    publicar: (p) => (otra ? otra.publicar(p) : anfitrion.publicar(p, performance.now())),
    cerrar,
  };
}

export function entrar(entrada: string, nombre: string, niveles: number, ev: Eventos): Conexion {
  const peer = new Peer({ debug: 0 });
  let con: DataConnection | null = null;
  let cerrada = false;
  let dentro = false;
  let visto = performance.now();
  let rapido: CanalRapido | null = null;
  const mandar = (m: unknown) => { if (con?.open) con.send(m); };
  const visitante = new Visitante(niveles, mandar, { abierto: () => !!rapido?.abierto(), enviar: (m) => !!rapido?.enviar(m) });
  const eco = new Eco(mandar);
  const repeticion = setInterval(() => visitante.repetir(), REPETIR);
  const latido = setInterval(() => {
    mandar({ t: 'vivo' });
    visitante.latido();
    if (dentro) eco.latido(performance.now());
    if (dentro && performance.now() - visto > SILENCIO) fallar('Se cortó la conexión con el host.');
  }, 1000);
  const limite = setTimeout(() => { if (!dentro) fallar('No se pudo conectar directo con el host. Puede que una de las dos redes lo bloquee.'); }, ESPERA);
  const cerrar = () => { cerrada = true; clearInterval(latido); clearInterval(repeticion); clearTimeout(limite); peer.destroy(); };
  const fallar = (motivo: string) => { if (!cerrada) { cerrar(); ev.fin(motivo); } };

  peer.on('open', () => {
    if (con) return;
    const c = con = peer.connect(PREFIJO + limpiarCodigo(entrada), { reliable: true, serialization: 'json' });
    const partida = (d: unknown) => { const p = visitante.leer(d); if (p) ev.paquete(p); };
    c.on('open', () => {
      c.send({ t: 'hola', nombre, v: VERSION });
      rapido = abrirRapido(c, TOPE_HOST, (m: any) => {
        if (cerrada || !m || typeof m !== 'object') return;
        visto = performance.now();
        visitante.llegoRapido(visto);
        if (m.t === 'host' && dentro) partida(m.d);
      }, () => visitante.latido());
    });
    c.on('data', (m: any) => {
      if (cerrada || !m || typeof m !== 'object') return;
      visto = performance.now();
      const no = rechazo(m);
      if (no) fallar(no);
      else if (m.t === 'sala') { const s = leerSala(m.s); if (s) { dentro = true; ev.sala(s); } }
      else if (m.t === 'host' && dentro) partida(m.d);
      else if (m.t === 'gesto' && dentro) { const g = leerGesto(m.g); if (g && Number.isInteger(m.de)) ev.gesto(m.de, g); }
      else eco.leer(m, visto);
    });
    c.on('close', () => fallar('El host cerró la sala.'));
    c.on('error', () => fallar('Se cortó la conexión con el host.'));
  });
  peer.on('error', (e) => { if (!dentro) fallar(motivoDe(e.type)); });
  return {
    teclas: (b) => { if (con?.open) visitante.teclas(b, performance.now()); },
    color: (c) => mandar({ t: 'color', c }),
    pausa: () => mandar({ t: 'pausa' }),
    gesto: (g) => mandar({ t: 'gesto', g }),
    ping: () => eco.ping(performance.now()),
    elegir() {}, publicar() {}, agregarBot() {}, sacar() {}, cerrar,
  };
}
