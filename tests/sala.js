// Suma invitados a una sala abierta y se va: node ../tests/sala.js CODIGO SEGUNDOS
const WebSocket = require('../game/node_modules/ws');
const [codigo, seg = '5'] = process.argv.slice(2);
let entraron = 0, fotos = 0, bytes = 0;
const errores = [];
const cs = Array.from({ length: 7 }, (_, i) => {
  const ws = new WebSocket('ws://localhost:8080');
  ws.on('open', () => ws.send(JSON.stringify({ t: 'entrar', codigo, nombre: `Bot ${i + 1}` })));
  let listo = false;
  ws.on('message', (d) => {
    const m = JSON.parse(d);
    if (m.t === 'error') errores.push(m.motivo);
    if (m.t === 'sala' && !listo) { listo = true; entraron++; setTimeout(() => ws.send(JSON.stringify({ t: 'teclas', b: 2 })), 1500); }
    if (m.t === 'host' && i === 0) { fotos++; bytes += d.length; }
  });
  return ws;
});
setTimeout(() => { console.log({ entraron, errores, fotosPorSegundo: fotos / seg, kBps: (bytes / 1024 / seg).toFixed(1) }); cs.forEach((c) => c.close()); }, seg * 1000);
