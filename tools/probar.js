// Corre el plan de bots de un nivel y dice cuánto tarda o en qué etapa se traba.
// node tools/probar.js 125 2,3,5,8 [--ver]   con --ver, dónde está cada uno cada 20 pasos (CADA=60 para menos)
const fs = require('fs');
const path = require('path');
const raiz = path.join(__dirname, '..');
const esbuild = require(path.join(raiz, 'game/node_modules/esbuild'));

const salida = path.join(raiz, `game/dist/probar-${process.pid}.js`);
fs.mkdirSync(path.dirname(salida), { recursive: true });
esbuild.buildSync({ bundle: true, platform: 'node', target: 'node14', format: 'cjs', outfile: salida, logLevel: 'warning', define: { __VERSION__: '"x"', __PUBLICA__: '"x"' },
  stdin: { contents: "export { completar } from './completar'; export { enOrden } from './marco'; export { planes } from './planes/indice'; export { validar } from '../game/src/sim/mundo';", resolveDir: path.join(raiz, 'tests'), loader: 'ts' } });
const { completar, enOrden, planes, validar } = require(salida);
fs.unlinkSync(salida);

const [id = '', cuantos = '2,3,5,8'] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const ver = process.argv.includes('--ver'), cada = Number(process.env.CADA) || 20;
for (const n of enOrden().filter((q) => q.id.includes(id))) {
  const mal = validar(n);
  if (mal.length) { console.log(n.id, mal); continue; }
  for (const c of cuantos.split(',').map(Number)) {
    let ultimo = -1;
    const mirar = (m) => { const extra = m.bloques.map((b) => `caja ${b.x},${b.y + b.h} `).join('') + m.fantasmas.map((f) => `${f.x},${f.y}${f.quieto ? 'q' : ''}`).join(' ');
      if (!ver || m.tick % cada || m.tick === ultimo) return;
      ultimo = m.tick;
      console.log(m.tick, m.jugadores.map((j) => `${j.id}:${j.x},${j.y + j.h}${j.muerto ? 'M' : j.dentro ? 'D' : ''}`).join(' '), `farol ${m.farol.de}`, `semillas ${m.semillas.length}`, extra);
    };
    try { const m = completar(n, c, planes[n.id], mirar); console.log(n.id, `con ${c}: ${(m.tick / 60).toFixed(1)} s`); }
    catch (e) { console.log(n.id, `con ${c}: FALLA`, e.message.slice(0, 400)); }
  }
}
