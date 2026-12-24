// Busca si dos jugando al azar llegan al portal, para encontrar atajos: niveles que se pasan sin resolver lo que proponen.
// node tools/duo.js 127 [--segundos=45] [--semilla=7] [--ver] [--sin="m.bloques[0].x < 7 * 16"]
// --sin corta los caminos donde se cumple eso: si igual sale, hay otra forma. Que no encuentre nada no demuestra que no exista.
const fs = require('fs');
const path = require('path');
const raiz = path.join(__dirname, '..'), T = 16;
const esbuild = require(path.join(raiz, 'game/node_modules/esbuild'));
const { leerNiveles } = require(path.join(raiz, 'game/niveles'));

const { outputFiles } = esbuild.buildSync({ bundle: true, platform: 'node', target: 'node14', format: 'cjs', write: false,
  stdin: { contents: "export { Mundo, validar } from './sim/mundo'; export * from './sim/teclas';", resolveDir: path.join(raiz, 'game/src') } });
const modulo = { exports: {} };
new Function('module', 'exports', 'require', outputFiles[0].text)(modulo, modulo.exports, require);
const { Mundo, validar, IZQ, DER, SALTAR, BAJAR, ACCION } = modulo.exports;
// La copia del mundo es la misma que usa la búsqueda de a uno.
const solo = fs.readFileSync(path.join(__dirname, 'solo.js'), 'utf8');
const copiar = new Function(`${solo.slice(solo.indexOf('const FIJO'), solo.indexOf('/** Qué hay de distinto'))}; return copiar;`)();

const opcion = (n, defecto) => { const a = process.argv.find((q) => q.startsWith(`--${n}=`)); return a ? a.slice(n.length + 3) : defecto; };
const nivel = leerNiveles(path.join(raiz, 'levels')).find((n) => n.id.startsWith(process.argv[2])), corta = opcion('sin', '');
const sin = corta ? new Function('m', `return ${corta}`) : () => false;
const mal = validar(nivel);
if (mal.length) { console.log(nivel.id, mal); process.exit(1); }

let azar = Number(opcion('semilla', '7'));
const al = (n) => (azar = (azar * 48271) % 2147483647) % n;
const piezas = (m) => [m.botones.map((q) => +!!q.activo).join(''), m.compuertas.map((q) => +!!q.abierta).join(''), m.puentes.map((q) => +!!q.firme).join(''),
  m.bloques.map((q) => `${Math.round(q.x / 8)}:${Math.round(q.y / 8)}`).join(), m.farol.de, +!!m.abierto, m.grietas.length].join('|');
const clave = (m) => `${m.jugadores.map((j) => [Math.round(j.x / 12), Math.round((j.y + j.h) / 8), j.s, j.w, m.poder(j) || '', +!!j.dentro].join()).join(';')}|${piezas(m)}`;
const puntos = (m) => {
  const j = m.jugadores;
  return Math.min(...j.map((q) => (q.dentro ? 99 : q.x / T))) * 1.5 + Math.max(...j.map((q) => q.x / T)) * 0.3 + 25 * (m.farol.de >= 0) + 60 * !!m.abierto + 80 * j.filter((q) => q.dentro).length;
};

const inicio = new Mundo(nivel, [1, 2]), vistos = new Set([clave(inicio)]), hasta = Date.now() + Number(opcion('segundos', '45')) * 1000;
let estados = [{ m: inicio, veces: 0, puntos: 0, antes: null }], final = null;
while (Date.now() < hasta && !final) {
  // Un tercio de las veces sigue desde donde más avanzó; el resto, desde donde menos probó.
  let g = estados[al(estados.length)];
  const mejor = !al(3);
  for (let k = 0; k < 14; k++) { const q = estados[al(estados.length)]; if (mejor ? q.puntos - q.veces * 2 > g.puntos - g.veces * 2 : q.veces < g.veces) g = q; }
  g.veces++;
  const m = copiar(g.m);
  for (let r = 0; r < 5 && m.fase === 'jugando'; r++) {
    const hace = [0, 1].map(() => ({ d: [DER, DER, IZQ, IZQ, 0, 0][al(6)], x: [0, SALTAR, SALTAR, SALTAR, 0, BAJAR, ACCION][al(7)] })), dura = 3 + al(al(4) ? 30 : 110);
    for (let t = 0; t < dura && m.fase === 'jugando'; t++) m.paso(new Map(m.jugadores.map((j, i) => {
      const q = hace[i];
      if (j.dentro) return [j.id, 0];
      if (m.abierto && Math.abs(j.x - m.portal.x) < 14) return [j.id, t % 2 ? SALTAR : 0];
      return [j.id, q.d | (q.x === ACCION || q.x === BAJAR ? (t < 2 ? q.x : 0) : t < 24 ? q.x : 0)];
    })));
    if (m.fase === 'victoria' || m.jugadores.every((j) => j.dentro)) { final = { m, g }; break; }
    if (m.fase !== 'jugando' || sin(m)) break;
    const k = clave(m);
    if (vistos.has(k)) continue;
    vistos.add(k);
    estados.push({ m: copiar(m), veces: 0, puntos: puntos(m), antes: g });
  }
  if (estados.length > 9000) { estados.sort((p, q) => q.puntos - q.veces - (p.puntos - p.veces)); estados.length = 6000; }
}
if (!final) console.log(`no     ${nivel.id}: ${estados.length} estados`);
else {
  console.log(`SALE   ${nivel.id}: en ${(final.m.tick / 60).toFixed(0)} s`);
  const camino = [];
  for (let g = final.g; g; g = g.antes) camino.unshift(g.m);
  // Cada línea: casillas y poder de cada uno, y botones, compuertas, puentes, cajas, lámpara, portal y grietas.
  if (process.argv.includes('--ver')) for (const m of camino) console.log(m.jugadores.map((j) => `${(j.x / T).toFixed(0)},${((j.y + j.h) / T).toFixed(1)}${m.poder(j) || ''}`).join('  '), piezas(m));
}
