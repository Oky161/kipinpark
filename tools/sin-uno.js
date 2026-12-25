// ¿Se gana con uno menos? Juega cada nivel con una persona simulada, bots de la sala y uno que se queda quieto en el inicio. Si igual abren el portal, ese no hacía falta.
// node tools/sin-uno.js [texto] [--parte=1/8] [--con=2,3,4,5,6,7,8] [--segundos=90]
// Que no lo logren no demuestra que no se pueda: los bots cuentan con él. Que lo logren, sí.
const fs = require('fs');
const path = require('path');
const raiz = path.join(__dirname, '..');
const esbuild = require(path.join(raiz, 'game/node_modules/esbuild'));
const archivo = path.join(raiz, `game/dist/sin-uno-${process.pid}.js`);
fs.mkdirSync(path.dirname(archivo), { recursive: true });
esbuild.buildSync({ bundle: true, platform: 'node', target: 'node14', format: 'cjs', outfile: archivo, logLevel: 'warning', define: { __VERSION__: '"x"', __PUBLICA__: '"x"' },
  stdin: { contents: "export { PERSONAS } from './personas'; import './personas-saltos'; import './personas-mezclas'; import './personas-ultimo'; import './personas-clasicos/indice'; export { enOrden } from './marco'; export { Mundo } from '../game/src/sim/mundo'; export { Cerebro } from '../game/src/bots/cerebro'; export { salida } from '../game/src/bots/salida';", resolveDir: path.join(raiz, 'tests'), loader: 'ts' } });
const { PERSONAS, enOrden, Mundo, Cerebro, salida } = require(archivo);
fs.unlinkSync(archivo);
const opcion = (n, d) => (process.argv.find((a) => a.startsWith(`--${n}=`)) || `=${d}`).split('=')[1];
const texto = process.argv.slice(2).find((a) => !a.startsWith('--')) || '', [parte, partes] = opcion('parte', '1/1').split('/').map(Number);
const cuantos = opcion('con', '3,4,5,6,8').split(',').map(Number), limite = 60 * Number(opcion('segundos', '90'));

/** Una partida con `n`: el último no hace nada. `cuenta`: si los bots lo toman por uno de ellos o por una persona quieta. */
function abren(nivel, persona, n, cuenta) {
  const ids = Array.from({ length: n }, (_, i) => i + 1), bots = new Set(ids.slice(1, cuenta ? n : n - 1));
  for (let paso = 0; paso < limite;) {
    const m = new Mundo(nivel, ids, 1), cerebro = new Cerebro(nivel.id, bots), cola = [0, 0];
    for (; m.fase === 'jugando' && paso < limite; paso++) {
      if (m.abierto && !m.mandos.length) return true;
      const j = m.jugadores[0], entradas = new Map();
      cola.push(j.dentro && !m.mandos.length ? 0 : salida(m, j) ?? persona(m, j, 0, bots));
      entradas.set(1, cola.shift() | (j.salto && j.vy * j.s < 0 ? 4 : 0));
      for (const [i, t] of cerebro.pensar(m, entradas)) entradas.set(i, t);
      entradas.set(n, 0);
      m.paso(entradas);
    }
  }
  return false;
}
let k = 0;
for (const nivel of enOrden().filter((q) => q.id.includes(texto) && !q.modo)) {
  if (k++ % partes !== parte - 1) continue;
  if (!PERSONAS[nivel.id]) { console.log(`${nivel.id.padEnd(34)} sin personas simuladas`); continue; }
  const gana = cuantos.filter((n) => Object.values(PERSONAS[nivel.id]).some((p) => abren(nivel, p, n, true) || abren(nivel, p, n, false)));
  console.log(`${nivel.id.padEnd(34)} ${gana.length ? `se gana con uno menos si son ${gana.join(' ')}` : 'no lo lograron'}`);
}
