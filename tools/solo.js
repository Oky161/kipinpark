// ¿Se puede pasar un nivel sin ayuda? Uno juega y el otro se queda quieto en el inicio; se busca, probando miles de caminos, que el que juega abra el portal y entre.
// node tools/solo.js [texto del nivel] [--segundos=8] [--parte=1/8] [--en=carpeta de otra copia del proyecto]
// Que no lo encuentre no demuestra que no exista: con más segundos busca más. Lo que encuentra sí es seguro: lo jugó.
const path = require('path');
const raiz = path.join(__dirname, '..');
const esbuild = require(path.join(raiz, 'game/node_modules/esbuild'));

const opcion = (n, defecto) => (process.argv.find((a) => a.startsWith(`--${n}=`)) || `=${defecto}`).split('=')[1];
const filtro = process.argv.slice(2).find((a) => !a.startsWith('--')) || '', segundos = Number(opcion('segundos', 8));
const [parte, partes] = opcion('parte', '1/1').split('/').map(Number), copia = path.resolve(opcion('en', raiz));
const { leerNiveles } = require(path.join(copia, 'game/niveles'));
const { outputFiles } = esbuild.buildSync({ bundle: true, platform: 'node', target: 'node14', format: 'cjs', write: false,
  stdin: { contents: "export { Mundo } from './sim/mundo'; export * from './sim/teclas';", resolveDir: path.join(copia, 'game/src') } });
const modulo = { exports: {} };
new Function('module', 'exports', 'require', outputFiles[0].text)(modulo, modulo.exports, require);
const { Mundo, IZQ, DER, SALTAR, BAJAR, ACCION = 0 } = modulo.exports;
const T = 16;

/** Copia del mundo entero. Lo que no cambia durante la partida se comparte. */
const FIJO = new Set(['nivel', 'entero', 'reglas', 'rampas', 'datos', 'entradas', 'corrido']);
function copiar(o, vistos = new Map()) {
  if (o === null || typeof o !== 'object') return o;
  if (vistos.has(o)) return vistos.get(o);
  let c;
  if (Array.isArray(o)) { c = []; vistos.set(o, c); for (const v of o) c.push(copiar(v, vistos)); return c; }
  if (o instanceof Map) { c = new Map(); vistos.set(o, c); for (const [k, v] of o) c.set(copiar(k, vistos), copiar(v, vistos)); return c; }
  if (o instanceof Set) { c = new Set(); vistos.set(o, c); for (const v of o) c.add(copiar(v, vistos)); return c; }
  c = Object.create(Object.getPrototypeOf(o)); vistos.set(o, c);
  for (const k of Object.keys(o)) c[k] = FIJO.has(k) ? o[k] : copiar(o[k], vistos);
  return c;
}
/** Qué hay de distinto entre dos momentos: dónde está quien juega y qué cambió en el nivel. */
const clave = (m) => {
  const j = m.jugadores[0], b = (v) => (v ? 1 : 0);
  return [Math.round(j.x / 8), Math.round((j.y + j.h) / 8), b(j.piso), j.s, j.w, m.farol.de, b(m.abierto), m.poder(j) || '', m.semillas.length, m.tiron.cede,
    m.botones.map((q) => b(q.activo)).join(''), m.compuertas.map((q) => b(q.abierta)).join(''), m.puentes.map((q) => b(q.firme)).join(''), m.dianas.map((q) => b(q.activo)).join(''),
    m.bloques.map((q) => Math.round(q.x / 8) + ':' + Math.round(q.y / 8)).join(), m.bichos.length, m.ladrillos.length, m.pelotas.map((q) => Math.round(q.x / 32)).join(), m.jugadores[1].x >> 5].join('|');
};
/** Lo que más cuenta para seguir: haber cambiado algo del nivel; después, cuánto avanzó. */
const avance = (m) => m.jugadores[0].x / T + 25 * (m.farol.de === 1) + 60 * m.abierto + 12 * (m.botones.filter((b) => b.activo && b.fijo).length + m.compuertas.filter((c) => c.abierta).length) - 8 * m.semillas.length;

function buscar(nivel, tope) {
  let azar = 7;
  const al = (n) => (azar = (azar * 48271) % 2147483647) % n, inicio = new Mundo(nivel, [1, 2]);
  const guardados = [{ m: inicio, veces: 0, a: 0, antes: null, hizo: null }], vistos = new Set([clave(inicio)]), hasta = Date.now() + tope * 1000;
  let lejos = 0;
  while (Date.now() < hasta) {
    // De unos cuantos al azar, el menos probado; una de cada tres veces, el que más avanzó.
    let g = guardados[al(guardados.length)];
    const porAvance = al(3) === 0;
    for (let k = 0; k < 12; k++) { const q = guardados[al(guardados.length)]; if (porAvance ? q.a - q.veces * 2 > g.a - g.veces * 2 : q.veces < g.veces) g = q; }
    g.veces++;
    const m = copiar(g.m), hizo = [];
    for (let vez = 0; vez < 6 && m.fase === 'jugando'; vez++) {
      const d = [DER, DER, DER, IZQ, IZQ, 0][al(6)], extra = [0, SALTAR, SALTAR, SALTAR, 0, BAJAR, ACCION, 0][al(8)], pasos = 3 + al(al(5) ? 28 : 120);
      for (let t = 0; t < pasos && m.fase === 'jugando'; t++) {
        // En el portal se entra con saltar: ahí se aprieta de a toques.
        const toca = m.abierto && Math.abs(m.jugadores[0].x - m.portal.x) < 20 ? (t % 2 ? SALTAR : 0) : 0;
        const tecla = toca ? toca : d | (extra === BAJAR || extra === ACCION ? (t < 2 ? extra : 0) : t < 24 ? extra : 0);
        m.paso(new Map([[1, tecla], [2, 0]]));
        if (m.jugadores[0].dentro) return { m, g, lejos, guardados: guardados.length };
      }
      hizo.push(d);
      if (m.fase !== 'jugando' || m.jugadores[0].muerto) break;
      const k = clave(m);
      if (!vistos.has(k)) { vistos.add(k); const a = avance(m); lejos = Math.max(lejos, m.jugadores[0].x / T); guardados.push({ m: copiar(m), veces: 0, a, antes: g }); }
    }
    // Para no llenar la memoria se van los más probados.
    if (guardados.length > 12000) { guardados.sort((p, q) => q.a - q.veces - (p.a - p.veces)); guardados.length = 8000; }
  }
  return { lejos, guardados: guardados.length };
}

const niveles = leerNiveles(path.join(copia, 'levels')).filter((n) => !n.modo && n.id.includes(filtro)).filter((_, i) => i % partes === parte - 1);
for (const n of niveles) {
  const r = n.reglas || {};
  // Con un personaje para todos, o el tablero de piezas, cada uno tiene parte de las teclas: solo no se puede ni empezar.
  if (r.compartido || r.encastre) { console.log(`no     ${n.id}: las teclas están repartidas`); continue; }
  const q = buscar(n, segundos), ancho = n.mapa[0].length;
  if (q.m) {
    const paradas = []; for (let g = q.g; g; g = g.antes) paradas.unshift(Math.round(g.m.jugadores[0].x / T));
    console.log(`SE PUEDE ${n.id}: en ${Math.round(q.m.tick / 60)} s, por ${paradas.filter((x, i) => x !== paradas[i - 1]).join(' ')}`);
  } else console.log(`no     ${n.id}: llegó a ${Math.round(q.lejos)} de ${ancho} (${q.guardados} estados)`);
}
