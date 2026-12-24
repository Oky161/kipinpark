// Muestra los niveles de un mundo en poco lugar: mapa sin filas vacías, piezas y reglas.
// node tools/ver.js "Caminos"     o parte del id: node tools/ver.js 125
const fs = require('fs');
const path = require('path');
const en = (f) => JSON.parse(fs.readFileSync(path.join(__dirname, '../levels', f), 'utf8'));
const que = process.argv[2] || '', { mundos } = en('orden.json');
const tiempos = en('tiempos.json');

for (const m of mundos) for (const id of m.niveles) {
  if (m.nombre !== que && !id.includes(que)) continue;
  const n = en(`${id}.json`), filas = [];
  console.log(`\n== ${id} «${n.nombre}» ${n.pista}\nreglas ${JSON.stringify(n.reglas || {})} ${n.crece ? `crece ${JSON.stringify(n.crece)} ` : ''}· bots ${JSON.stringify((tiempos[id] || {}).bot)}`);
  for (const f of n.mapa.map((q) => q.replace(/\.+$/, ''))) {
    const u = filas[filas.length - 1];
    if (u && u.f === f) u.n++; else filas.push({ f, n: 1 });
  }
  for (const { f, n: c } of filas) if (f) console.log((c > 1 ? `${c}x ` : '') + f);
  console.log(Object.entries(n.objetos || {}).filter(([, o]) => o.tipo !== 'cartel').map(([k, o]) => `${k}: ${Object.entries(o).map(([q, v]) => (q === 'tipo' ? v : `${q}=${JSON.stringify(v)}`)).join(' ')}`).join(' | '));
}
