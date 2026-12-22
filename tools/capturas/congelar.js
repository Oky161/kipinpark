// Va antes que el juego: el reloj, el azar, los cuadros y el audio los maneja la prueba. Con eso, dos corridas dibujan lo mismo.
(() => {
  let ahora = 1000, azar = 7, pedido = 0;
  let cuadros = new Map();
  const relojes = new Set(), oido = [];
  performance.now = () => ahora;
  Math.random = () => (azar = (azar * 48271) % 2147483647) / 2147483647;
  window.requestAnimationFrame = (f) => { cuadros.set(++pedido, f); return pedido; };
  window.cancelAnimationFrame = (n) => { cuadros.delete(n); };
  // Los saltitos del menú caen cuando quieren: no se comparan.
  Element.prototype.animate = () => ({ cancel() {}, finish() {} });
  // El reloj del host va en un Worker: acá late cuando lo pide la prueba.
  window.Worker = class { constructor() { relojes.add(this); } terminate() { relojes.delete(this); } };
  // El audio no suena: se anota qué se pidió y cuándo.
  const parametro = (de) => ({ setValueAtTime: (v, t) => oido.push([de, v, t]), linearRampToValueAtTime: (v, t) => oido.push([de, 'l', v, t]),
    exponentialRampToValueAtTime: (v, t) => oido.push([de, 'e', v, t]) });
  const nodo = (de) => ({ gain: parametro(`${de}.g`), frequency: parametro(`${de}.f`), connect: (q) => q,
    start(t) { oido.push([de, this.type, 'start', t]); }, stop(t) { oido.push([de, 'stop', t]); } });
  window.AudioContext = class {
    constructor() { this.state = 'running'; this.sampleRate = 48000; this.destination = {}; }
    get currentTime() { return ahora / 1000; }
    createGain() { return nodo('volumen'); }
    createOscillator() { return nodo('onda'); }
    createBiquadFilter() { return nodo('filtro'); }
    createBufferSource() { return nodo('ruido'); }
    createBuffer(_c, largo) { return { getChannelData: () => new Float32Array(largo) }; }
  };
  window.prueba = {
    oido,
    poner(t) { ahora = t; },
    sembrar(n = 7) { azar = n; },
    /** Corre `ms` de tiempo: el host late cada 4 ms y se dibuja 60 veces por segundo. */
    avanzar(ms) {
      for (const fin = ahora + ms; ahora < fin;) {
        ahora += 4;
        relojes.forEach((r) => r.onmessage && r.onmessage({ data: 0 }));
        if (Math.floor(ahora * 0.06) === Math.floor((ahora - 4) * 0.06)) continue;
        const van = cuadros;
        cuadros = new Map();
        van.forEach((f) => f(ahora));
      }
    },
  };
})();
