// Mide cuánto tarda la simulación con 8 jugadores y teclas al azar, nivel por nivel.
// node tools/medir.js [texto del nivel] [--en=carpeta de otra copia del proyecto, para comparar] [--pasos=1500]
const path = require('path');
const raiz = path.join(__dirname, '..');
const esbuild = require(path.join(raiz, 'game/node_modules/esbuild'));
const { leerNiveles } = require(path.join(raiz, 'game/niveles'));

const opcion = (n, defecto) => (process.argv.find((a) => a.startsWith(`--${n}=`)) || `=${defecto}`).split('=')[1];
const filtro = process.argv.slice(2).find((a) => !a.startsWith('--')) || '', pasos = Number(opcion('pasos', 1500));
const src = path.resolve(opcion('en', raiz), 'game/src');
const { outputFiles } = esbuild.buildSync({ bundle: true, platform: 'node', target: 'node14', format: 'cjs', write: false,
  stdin: { contents: "export { Mundo } from './sim/mundo'; export { comparar } from './red/cambios';", resolveDir: src } });
const modulo = { exports: {} };
new Function('module', 'exports', 'require', outputFiles[0].text)(modulo, modulo.exports, require);
const { Mundo, comparar } = modulo.exports;

const ms = () => Number(process.hrtime.bigint()) / 1e6;
const ids = [1, 2, 3, 4, 5, 6, 7, 8];
function medir(nivel) {
  const t = { paso: 0, foto: 0, comparar: 0 }, teclas = new Map();
  let azar = 7, m = new Mundo(nivel, ids), antes = m.foto();
  for (let i = 0; i < pasos; i++) {
    for (const id of ids) if ((azar = (azar * 48271) % 2147483647) % 12 === 0) teclas.set(id, azar % 16);
    const a = ms(); m.paso(teclas);
    const b = ms(), f = m.foto();
    const c = ms(); comparar(antes, f);
    t.paso += b - a; t.foto += c - b; t.comparar += ms() - c;
    antes = f;
    if (m.fase !== 'jugando') m = new Mundo(nivel, ids, i + 2);
  }
  return { id: nivel.id, paso: t.paso / pasos, foto: t.foto / pasos, comparar: t.comparar / pasos };
}

const niveles = leerNiveles(path.join(raiz, 'levels')).filter((n) => n.id.includes(filtro));
niveles.slice(0, 10).forEach(medir); // para que el motor ya haya compilado todo
const r = niveles.map(medir), n = (v) => v.toFixed(3).padStart(9);
const fila = (nombre, x) => console.log(nombre.padEnd(28) + n(x.paso) + n(x.foto) + n(x.comparar));
const prom = (k) => r.reduce((t, x) => t + x[k], 0) / r.length;
console.log(`${'ms por paso'.padEnd(28)}     paso     foto comparar`);
fila(`promedio de ${r.length}`, { paso: prom('paso'), foto: prom('foto'), comparar: prom('comparar') });
r.sort((a, b) => b.paso - a.paso).slice(0, 8).forEach((x) => fila(x.id, x));
