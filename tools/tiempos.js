// Corre los bots en cada nivel de campaña y escribe levels/tiempos.json, de donde salen las medallas. Tarda unos diez segundos.
// node tools/tiempos.js [texto del nivel] [--ver: solo muestra, no escribe]
// Avisa si algún tiempo cambió más de un 10 %. Lo puesto en `mano` se conserva. Cómo se calculan los límites: docs/logros.md.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');

if (!isMainThread) {
  const { medir } = require(workerData);
  parentPort.on('message', ({ id, n }) => {
    try { parentPort.postMessage({ s: medir(id, n) }); } catch (e) { parentPort.postMessage({ error: `${id} con ${n}: ${e.message}` }); }
  });
} else principal();

async function principal() {
  const raiz = path.join(__dirname, '..'), destino = path.join(raiz, 'levels/tiempos.json');
  const esbuild = require(path.join(raiz, 'game/node_modules/esbuild'));
  const filtro = process.argv.slice(2).find((a) => !a.startsWith('--')) || '', ver = process.argv.includes('--ver');
  // En dist/: desde ahí las pruebas encuentran levels/.
  const paquete = path.join(raiz, 'game/dist/tiempos.js');
  esbuild.buildSync({ bundle: true, platform: 'node', target: 'node14', format: 'cjs', outfile: paquete, logLevel: 'warning',
    define: { __VERSION__: '"x"', __PUBLICA__: '"x"' }, entryPoints: [path.join(raiz, 'tests/tiempos.ts')] });
  const { lista, anotar, CANTIDADES, limites } = require(paquete);
  const antes = fs.existsSync(destino) ? JSON.parse(fs.readFileSync(destino, 'utf8')) : {};
  const van = lista.filter((id) => id.includes(filtro)), bots = {}, errores = [];
  // Primero los de más gente, que son los que más tardan: así ningún hilo queda solo al final.
  const tareas = van.flatMap((id) => CANTIDADES.map((n, i) => ({ id, n, i }))).sort((a, b) => b.n - a.n);
  await Promise.all(Array.from({ length: Math.max(1, Math.min(8, os.cpus().length - 2)) }, () => new Promise((listo, mal) => {
    const w = new Worker(__filename, { workerData: paquete });
    let t;
    const seguir = () => { t = tareas.shift(); if (t) w.postMessage(t); else { listo(); void w.terminate(); } };
    w.on('message', ({ s, error }) => { if (error) errores.push(error); else (bots[t.id] = bots[t.id] || [])[t.i] = s; seguir(); });
    w.on('error', mal);
    seguir();
  })));
  if (errores.length) { console.log(errores.join('\n')); process.exitCode = 1; return; }

  const nuevos = {};
  // Los niveles que ya no existen se van; con un texto, los demás quedan como estaban.
  for (const id of lista) if (antes[id] && !van.includes(id)) nuevos[id] = antes[id]; else if (van.includes(id)) nuevos[id] = { ...anotar(id, bots[id]), ...(antes[id] && antes[id].mano ? { mano: antes[id].mano } : {}) };
  console.log(`${'segundos: oro / plata / bronce'.padEnd(34)}${CANTIDADES.map((n) => `con ${n}`.padStart(20)).join('')}`);
  for (const id of van) console.log(id.padEnd(34) + CANTIDADES.map((n, i) => `${nuevos[id].bot[i]}: ${[...limites(nuevos[id], n)].reverse().join('/')}`.padStart(20)).join(''));
  for (const id of van) CANTIDADES.forEach((n, i) => {
    const a = antes[id] && antes[id].bot[i], b = nuevos[id].bot[i];
    if (a && Math.abs(b - a) > a * 0.1) console.log(`CAMBIÓ más de un 10 %: ${id} con ${n}, de ${a} a ${b} s`);
  });
  const faltan = lista.filter((id) => !nuevos[id]);
  if (faltan.length) console.log(`Sin tiempo: ${faltan.join(', ')}`);
  if (!ver) fs.writeFileSync(destino, `{\n${Object.entries(nuevos).map(([id, t]) => `  ${JSON.stringify(id)}: ${JSON.stringify(t)}`).join(',\n')}\n}\n`);
}
