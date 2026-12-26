// Efectos sintetizados en el momento, sin archivos: ondas simples y cortas, como los sprites.
type Nota = [desde: number, hasta: number, dura: number];
interface Efecto { onda: OscillatorType | 'ruido'; notas: Nota[]; vol?: number }

const EFECTOS = {
  salto: { onda: 'square', notas: [[220, 440, 0.09]], vol: 0.5 },
  'salto-grave': { onda: 'square', notas: [[110, 200, 0.12]], vol: 0.6 },
  'salto-agudo': { onda: 'square', notas: [[440, 820, 0.07]], vol: 0.4 },
  retumba: { onda: 'triangle', notas: [[90, 45, 0.14]], vol: 1 },
  aterriza: { onda: 'triangle', notas: [[150, 80, 0.06]], vol: 0.7 },
  aleteo: { onda: 'triangle', notas: [[300, 420, 0.06]] },
  rebote: { onda: 'square', notas: [[180, 720, 0.16]] },
  impulso: { onda: 'square', notas: [[240, 620, 0.1], [620, 480, 0.12]], vol: 0.6 },
  liviano: { onda: 'triangle', notas: [[240, 520, 0.22]] },
  pesado: { onda: 'triangle', notas: [[300, 110, 0.22]] },
  gira: { onda: 'triangle', notas: [[260, 560, 0.09], [560, 330, 0.1]] },
  resbala: { onda: 'ruido', notas: [[1300, 800, 0.08]], vol: 0.25 },
  aplasta: { onda: 'square', notas: [[320, 90, 0.1]] },
  caida: { onda: 'square', notas: [[520, 390, 0.09], [390, 290, 0.09], [290, 70, 0.28]] },
  cielo: { onda: 'triangle', notas: [[900, 300, 0.3]] },
  lampara: { onda: 'triangle', notas: [[660, 660, 0.06], [880, 880, 0.06], [1320, 1320, 0.14]] },
  pase: { onda: 'triangle', notas: [[880, 880, 0.05], [1175, 1175, 0.08]] },
  portal: { onda: 'square', notas: [[392, 392, 0.08], [523, 523, 0.08], [659, 659, 0.08], [784, 784, 0.2]] },
  entra: { onda: 'triangle', notas: [[440, 880, 0.14]] },
  sale: { onda: 'triangle', notas: [[880, 440, 0.14]] },
  semilla: { onda: 'triangle', notas: [[988, 988, 0.05], [1319, 1319, 0.12]] },
  aprieta: { onda: 'square', notas: [[260, 200, 0.05], [390, 390, 0.06]], vol: 0.6 },
  suelta: { onda: 'square', notas: [[300, 200, 0.07]], vol: 0.5 },
  abre: { onda: 'square', notas: [[130, 200, 0.07], [200, 260, 0.09]], vol: 0.35 },
  porton: { onda: 'triangle', notas: [[196, 262, 0.09], [262, 392, 0.1], [523, 523, 0.07], [784, 784, 0.16]] },
  cierra: { onda: 'square', notas: [[260, 180, 0.07], [180, 90, 0.09]], vol: 0.35 },
  sube: { onda: 'triangle', notas: [[190, 210, 0.05]], vol: 0.5 },
  traba: { onda: 'square', notas: [[330, 330, 0.04], [495, 495, 0.08]], vol: 0.45 },
  posta: { onda: 'triangle', notas: [[587, 587, 0.06], [880, 880, 0.12]] },
  escudo: { onda: 'triangle', notas: [[330, 660, 0.1], [660, 660, 0.08]] },
  frena: { onda: 'square', notas: [[1100, 700, 0.05]], vol: 0.4 },
  turno: { onda: 'triangle', notas: [[494, 494, 0.05], [740, 740, 0.07]], vol: 0.8 },
  clic: { onda: 'triangle', notas: [[520, 390, 0.04]], vol: 0.7 },
  cruje: { onda: 'ruido', notas: [[900, 300, 0.12]], vol: 0.45 },
  arrastra: { onda: 'ruido', notas: [[240, 180, 0.09]], vol: 0.5 },
  marca: { onda: 'square', notas: [[740, 740, 0.05], [988, 988, 0.09]], vol: 0.5 },
  estira: { onda: 'triangle', notas: [[300, 340, 0.05]], vol: 0.5 },
  encoge: { onda: 'triangle', notas: [[620, 560, 0.05]], vol: 0.45 },
  tiro: { onda: 'ruido', notas: [[700, 120, 0.14]], vol: 0.4 },
  rayo: { onda: 'sawtooth', notas: [[1400, 500, 0.1]], vol: 0.25 },
  patea: { onda: 'triangle', notas: [[260, 130, 0.08]] },
  rompe: { onda: 'ruido', notas: [[1500, 500, 0.06], [800, 200, 0.1]], vol: 0.5 },
  pinta: { onda: 'triangle', notas: [[420, 560, 0.05]], vol: 0.5 },
  encastra: { onda: 'square', notas: [[170, 110, 0.06]], vol: 0.5 },
  fila: { onda: 'triangle', notas: [[523, 523, 0.06], [784, 784, 0.06], [1047, 1047, 0.14]] },
  reloj: { onda: 'triangle', notas: [[784, 784, 0.06], [1047, 1047, 0.06], [784, 784, 0.06]] },
  agarra: { onda: 'triangle', notas: [[440, 440, 0.05], [660, 660, 0.05], [880, 990, 0.1]] },
  deja: { onda: 'triangle', notas: [[660, 440, 0.09]], vol: 0.7 },
  globo: { onda: 'triangle', notas: [[420, 640, 0.05]], vol: 0.5 },
  onda: { onda: 'triangle', notas: [[760, 620, 0.06]], vol: 0.4 },
  'rueda-abre': { onda: 'triangle', notas: [[300, 360, 0.03]], vol: 0.3 },
  rueda: { onda: 'triangle', notas: [[130, 105, 0.05]], vol: 0.55 },
  amenaza: { onda: 'sawtooth', notas: [[90, 150, 0.16], [150, 210, 0.18]], vol: 0.6 },
  golpe: { onda: 'square', notas: [[620, 160, 0.12], [240, 90, 0.16]], vol: 0.7 },
  fase: { onda: 'square', notas: [[196, 196, 0.09], [262, 262, 0.09], [330, 330, 0.09], [262, 392, 0.22]], vol: 0.6 },
  vencido: { onda: 'square', notas: [[523, 523, 0.09], [392, 392, 0.09], [659, 659, 0.09], [784, 1047, 0.3]], vol: 0.7 },
  choca: { onda: 'ruido', notas: [[500, 120, 0.13]], vol: 0.6 },
  agranda: { onda: 'square', notas: [[130, 190, 0.08], [165, 240, 0.08], [210, 330, 0.16]], vol: 0.7 },
  achica: { onda: 'square', notas: [[900, 700, 0.06], [1050, 820, 0.06], [1250, 1500, 0.09]], vol: 0.45 },
  tamano: { onda: 'triangle', notas: [[330, 495, 0.08], [495, 440, 0.12]] },
  brota: { onda: 'triangle', notas: [[260, 520, 0.09]], vol: 0.5 },
  atrae: { onda: 'sawtooth', notas: [[200, 700, 0.12]], vol: 0.4 },
  lanza: { onda: 'sawtooth', notas: [[700, 180, 0.14]], vol: 0.4 },
  punto: { onda: 'square', notas: [[660, 660, 0.05]], vol: 0.4 },
  tic: { onda: 'square', notas: [[1000, 1000, 0.03]], vol: 0.4 },
  aviso: { onda: 'square', notas: [[587, 587, 0.08], [587, 587, 0.08]], vol: 0.5 },
  rojo: { onda: 'square', notas: [[196, 196, 0.22]], vol: 0.7 },
  verde: { onda: 'square', notas: [[523, 784, 0.12]], vol: 0.5 },
  pausa: { onda: 'triangle', notas: [[523, 523, 0.07], [392, 392, 0.1]] },
  victoria: { onda: 'square', notas: [[523, 523, 0.1], [659, 659, 0.1], [784, 784, 0.1], [1047, 1047, 0.34]] },
  derrota: { onda: 'square', notas: [[330, 330, 0.13], [262, 262, 0.13], [196, 180, 0.32]] },
} satisfies Record<string, Efecto>;
export type Nombre = keyof typeof EFECTOS;

const CLAVE = 'tukipark.sonido';
const VOLUMEN = 0.09;
const CLAVE_VOLUMEN = 'tukipark.volumen';
/** De 0 a 100; en 50 suena a `VOLUMEN`. */
let volumen = Math.min(100, Math.max(0, Number(localStorage.getItem(CLAVE_VOLUMEN) ?? 50) || 0));
/** Silenciado aparte del volumen, que queda donde estaba. */
let callado = localStorage.getItem(CLAVE) === 'no';
let ctx: AudioContext | null = null;
let ruido: AudioBuffer | null = null;
const ultima = new Map<Nombre, number>();

export const volumenActual = () => volumen;
export const suena = () => !callado && volumen > 0;
export function silenciar(si: boolean): void { callado = si; localStorage.setItem(CLAVE, si ? 'no' : 'si'); }
/** Mover la barra vuelve a prender el sonido. */
export function ponerVolumen(v: number): void {
  volumen = v; localStorage.setItem(CLAVE_VOLUMEN, String(v));
  silenciar(false);
}

// El navegador solo deja sonar después de un clic o una tecla.
const despertar = () => { try { ctx ??= new AudioContext(); if (ctx.state === 'suspended') void ctx.resume(); } catch { /* sin audio se juega igual */ } };
addEventListener('pointerdown', despertar);
addEventListener('keydown', despertar);

export function sonar(n: Nombre): void {
  if (!suena() || !ctx || ctx.state !== 'running') return;
  const ahora = ctx.currentTime;
  // Ocho saltando a la vez no tienen que sonar ocho veces más fuerte.
  if (ahora - (ultima.get(n) ?? -1) < 0.05) return;
  ultima.set(n, ahora);
  const e: Efecto = EFECTOS[n];
  let t = ahora;
  for (const [desde, hasta, dura] of e.notas) {
    // El filtro le saca casi toda la fuerza al ruido grave: se la devuelve, para que suene parejo con las ondas.
    const fuerza = e.onda === 'ruido' ? Math.min(5, Math.sqrt(ctx.sampleRate / 3 / (desde + hasta))) : 1;
    const g = ctx.createGain(), v = VOLUMEN * (volumen / 50) * (e.vol ?? 1) * fuerza;
    g.gain.setValueAtTime(v, t);
    g.gain.setValueAtTime(v, t + dura * 0.6);
    g.gain.linearRampToValueAtTime(0, t + dura);
    g.connect(ctx.destination);
    if (e.onda === 'ruido') {
      if (!ruido) {
        ruido = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate);
        const d = ruido.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      const s = ctx.createBufferSource(), filtro = ctx.createBiquadFilter();
      s.buffer = ruido; filtro.type = 'lowpass';
      filtro.frequency.setValueAtTime(desde * 3, t);
      filtro.frequency.linearRampToValueAtTime(hasta * 3, t + dura);
      s.connect(filtro).connect(g); s.start(t); s.stop(t + dura);
    } else {
      const o = ctx.createOscillator();
      o.type = e.onda;
      o.frequency.setValueAtTime(desde, t);
      o.frequency.exponentialRampToValueAtTime(hasta, t + dura);
      o.connect(g); o.start(t); o.stop(t + dura);
    }
    t += dura;
  }
}
