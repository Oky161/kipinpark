// ¿Hace falta cada uno? Por nivel y por cantidad de jugadores, qué piezas piden a todos: sin una de esas, alcanza con uno menos.
// node tools/uno-menos.js [texto del nivel] [--todo]   sin --todo, solo los que tienen alguna cantidad sin pieza estricta
// Dice qué hay en el mapa, no que se use: si la pieza se puede esquivar, eso se mira jugando.
const path = require('path');
const raiz = path.join(__dirname, '..');
const esbuild = require(path.join(raiz, 'game/node_modules/esbuild'));
const { leerNiveles } = require(path.join(raiz, 'game/niveles'));
const { outputFiles } = esbuild.buildSync({ bundle: true, platform: 'node', target: 'node14', format: 'cjs', write: false,
  stdin: { contents: "export { Mundo } from './sim/mundo';", resolveDir: path.join(raiz, 'game/src') } });
const modulo = { exports: {} };
new Function('module', 'exports', 'require', outputFiles[0].text)(modulo, modulo.exports, require);
const { Mundo } = modulo.exports, CUANTOS = [2, 3, 4, 5, 6, 7, 8];
/** Con cuántos la escalera necesita a todos: su último escalón es una pirámide justa. */
const ESCALERA = new Set([2, 4, 7]);

function estrictas(nivel, n) {
  const ids = Array.from({ length: n }, (_, i) => i + 1), m = new Mundo(nivel, ids, 1), r = new Set(), { reglas } = m;
  if (reglas.compartido) r.add('compartido');
  if (m.vehiculos?.length || m.vehiculo) r.add('vehículo');
  if (m.semillas.length && ids.every((id) => m.semillas.some((s) => s.de === id))) r.add('semillas propias');
  if (reglas.cuerda) r.add('cuerda');
  if (nivel.crece && ESCALERA.has(n)) r.add('escalera');
  // Los que no entran en la escalera sostienen la campana, o la sostienen todos menos quien busca.
  const campana = reglas.campana && m.botones.find((b) => b.canal === reglas.campana);
  if (campana && (campana.pide >= n - 1 || nivel.crece)) r.add('campana');
  for (const [que, lista] of [['botón', m.botones], ['caja', m.bloques], ['ascensor', m.ascensores]]) if (lista.some((q) => q.pide >= n)) r.add(que);
  // Botones de un mismo canal o de varios que juntos piden a todos: puede hacer falta tenerlos a la vez.
  if (!r.has('botón') && m.botones.length > 1 && m.botones.reduce((s, b) => s + b.pide, 0) >= n) r.add('(botones sumados)');
  return [...r];
}
const filtro = process.argv.slice(2).find((a) => !a.startsWith('--')) || '', todo = process.argv.includes('--todo');
let mal = 0, total = 0;
for (const nivel of leerNiveles(path.join(raiz, 'levels')).filter((q) => q.id.includes(filtro) && !q.modo)) {
  const por = CUANTOS.map((n) => estrictas(nivel, n)), faltan = CUANTOS.filter((_, i) => !por[i].some((s) => s[0] !== '('));
  total++; if (faltan.length) mal++;
  if (!faltan.length && !todo) continue;
  const juntas = [...new Set(por.flat())].join(', ') || 'ninguna';
  console.log(`${nivel.id.padEnd(34)} ${faltan.length ? `alcanza con uno menos si son ${faltan.join(' ')}` : 'pide a todos siempre'}   [${juntas}]`);
}
console.log(`${mal} de ${total} niveles tienen alguna cantidad sin una pieza que pida a todos.`);
