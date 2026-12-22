// Conexión directa entre navegadores. PeerJS solo presenta a los jugadores; la partida no pasa por él.
import { Peer, DataConnection } from 'peerjs';
import { COLA_MAX, Conexion, ESPERA, Eventos, SILENCIO } from './conexion';
import { Anfitrion, Canal, LARGO_CODIGO, LETRAS, Lector, leerSala, limpiarCodigo, rechazo } from './sala';
import { VERSION } from './version';

const PREFIJO = 'tukipark-v1-';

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
  const anfitrion = new Anfitrion(codigo, nombre, ev.sala, ev.teclas, ev.pausa);
  const latido = setInterval(() => anfitrion.latido(performance.now()), 1000);
  const cerrar = () => { cerrada = true; clearInterval(latido); peer.destroy(); otra?.cerrar(); };
  const fallar = (motivo: string) => { if (!cerrada) { cerrar(); ev.fin(motivo); } };
  const limite = setTimeout(() => { if (!abierta) fallar(motivoDe('')); }, ESPERA);

  peer.on('open', () => { if (!abierta) { abierta = true; clearTimeout(limite); anfitrion.anunciar(); } });
  peer.on('connection', (c) => {
    const canal = canalDe(c);
    c.on('open', () => anfitrion.abrir(canal, performance.now()));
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
  return { teclas() {}, color: (c) => (otra ? otra.color(c) : anfitrion.color(c)), pausa: () => (otra ? otra.pausa() : anfitrion.pausa()), elegir: (n) => (otra ? otra.elegir(n) : anfitrion.elegir(n)), publicar: (p) => (otra ? otra.publicar(p) : anfitrion.publicar(p)), cerrar };
}

export function entrar(entrada: string, nombre: string, niveles: number, ev: Eventos): Conexion {
  const peer = new Peer({ debug: 0 });
  let con: DataConnection | null = null;
  let cerrada = false;
  let dentro = false;
  let visto = performance.now();
  const lector = new Lector(niveles, () => { if (con?.open) con.send({ t: 'entera' }); });
  const latido = setInterval(() => {
    if (con?.open) con.send({ t: 'vivo' });
    if (dentro && performance.now() - visto > SILENCIO) fallar('Se cortó la conexión con el host.');
  }, 1000);
  const limite = setTimeout(() => { if (!dentro) fallar('No se pudo conectar directo con el host. Puede que una de las dos redes lo bloquee.'); }, ESPERA);
  const cerrar = () => { cerrada = true; clearInterval(latido); clearTimeout(limite); peer.destroy(); };
  const fallar = (motivo: string) => { if (!cerrada) { cerrar(); ev.fin(motivo); } };

  peer.on('open', () => {
    if (con) return;
    const c = con = peer.connect(PREFIJO + limpiarCodigo(entrada), { reliable: true, serialization: 'json' });
    c.on('open', () => c.send({ t: 'hola', nombre, v: VERSION }));
    c.on('data', (m: any) => {
      if (cerrada || !m || typeof m !== 'object') return;
      visto = performance.now();
      const no = rechazo(m);
      if (no) fallar(no);
      else if (m.t === 'sala') { const s = leerSala(m.s); if (s) { dentro = true; ev.sala(s); } }
      else if (m.t === 'host' && dentro) { const p = lector.leer(m.d); if (p) ev.paquete(p); }
    });
    c.on('close', () => fallar('El host cerró la sala.'));
    c.on('error', () => fallar('Se cortó la conexión con el host.'));
  });
  peer.on('error', (e) => { if (!dentro) fallar(motivoDe(e.type)); });
  return { teclas: (b) => { if (con?.open) con.send({ t: 'teclas', b }); }, color: (c) => { if (con?.open) con.send({ t: 'color', c }); }, pausa: () => { if (con?.open) con.send({ t: 'pausa' }); }, elegir() {}, publicar() {}, cerrar };
}
