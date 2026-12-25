// Juega un nivel con personas simuladas y bots de la sala, y dice cuánto tardan o dónde se traban.
// node tools/probar-bots.js 197 [--ver] [--como=sostiene] [--con=1y3,2y5]   CADA=60 para ver menos
const fs = require('fs');
const path = require('path');
const raiz = path.join(__dirname, '..');
const esbuild = require(path.join(raiz, 'game/node_modules/esbuild'));
const salida = path.join(raiz, `game/dist/probar-bots-${process.pid}.js`);
fs.mkdirSync(path.dirname(salida), { recursive: true });
esbuild.buildSync({ bundle: true, platform: 'node', target: 'node14', format: 'cjs', outfile: salida, logLevel: 'warning', define: { __VERSION__: '"x"', __PUBLICA__: '"x"' },
  stdin: { contents: "export { jugar, PERSONAS } from './personas'; import './personas-saltos'; import './personas-mezclas'; import './personas-ultimo'; import './personas-clasicos/indice'; export { enOrden } from './marco';", resolveDir: path.join(raiz, 'tests'), loader: 'ts' } });
const { jugar, PERSONAS, enOrden } = require(salida);
fs.unlinkSync(salida);
const opcion = (n, d) => (process.argv.find((a) => a.startsWith(`--${n}=`)) || `=${d}`).split('=')[1];
const id = process.argv.slice(2).find((a) => !a.startsWith('--')) || '', ver = process.argv.includes('--ver'), cada = Number(process.env.CADA) || 20;
const con = opcion('con', '1y1,2y1,1y3,2y2,3y1,1y5,2y5,1y7,4y4').split(',').map((c) => c.split('y').map(Number));
for (const n of enOrden().filter((q) => q.id.includes(id) && PERSONAS[q.id])) for (const [como, p] of Object.entries(PERSONAS[n.id])) if (como.includes(opcion('como', ''))) for (const [g, b] of con) {
  const mirar = ver ? (m, _e, paso) => { if (paso % cada === 0) console.log(paso, m.jugadores.map((j) => `${j.id > g ? 'b' : ''}${j.id}:${j.x},${j.y + j.h}${j.muerto ? 'M' : j.dentro ? 'D' : ''}`).join(' '), `farol ${m.farol.de}`, `semillas ${m.semillas.length}`, m.bloques.map((b) => `caja ${b.x},${b.y + b.h}`).join(' ')); } : undefined;
  const r = jugar(n, n.id, p, g, b, 1, 60 * 180, 2, mirar);
  console.log(n.id, `"${como}"`, `${g} y ${b}:`, r.gano ? `${(r.pasos / 60).toFixed(1)} s` : 'NO TERMINAN', `intentos ${r.intentos}`, r.muertes.slice(0, 6).join(', '));
}
