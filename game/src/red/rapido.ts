// El canal sin orden ni reenvíos, sobre la misma conexión que arma PeerJS: con `reliable: false`, PeerJS solo saca el orden.
import type { DataConnection } from 'peerjs';
import type { CanalRapido } from './anfitrion';

/** Los dos lados lo crean con el mismo número, así no hay nada que negociar. PeerJS usa los primeros. */
const NUMERO = 100;
/** Lo que espera para salir, en bytes: más que esto ya llegaría tarde. */
const COLA = 16 * 1024;

/** `llega` recibe cada mensaje, o null si no se entiende; `tope`, el largo máximo que se acepta. Si no se puede crear, queda cerrado. */
export function abrirRapido(c: DataConnection, tope: number, llega: (m: unknown) => void, alAbrir: () => void = () => {}): CanalRapido {
  let canal: RTCDataChannel | null = null;
  try { canal = c.peerConnection.createDataChannel('rapido', { negotiated: true, id: NUMERO, ordered: false, maxRetransmits: 0 }); } catch { /* va todo por el confiable */ }
  if (canal) {
    canal.onopen = alAbrir;
    canal.onmessage = (e) => {
      let m: unknown = null;
      if (typeof e.data === 'string' && e.data.length <= tope) try { m = JSON.parse(e.data); } catch { /* queda en null */ }
      llega(m);
    };
  }
  return {
    abierto: () => canal?.readyState === 'open',
    enviar(m) {
      if (canal?.readyState !== 'open' || canal.bufferedAmount > COLA) return false;
      try { canal.send(JSON.stringify(m)); return true; } catch { return false; }
    },
  };
}
