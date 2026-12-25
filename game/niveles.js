// Junta los niveles de levels/ en el orden del juego: los mundos de orden.json y después los modos aparte.
const fs = require('fs');
const path = require('path');

/** Archivos de levels/ que no son niveles. */
const APARTE = exports.APARTE = ['orden.json', 'tiempos.json'];

exports.leerNiveles = (dir) => {
  const leer = (f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  const sueltos = new Map(fs.readdirSync(dir).filter((f) => f.endsWith('.json') && !APARTE.includes(f)).sort()
    .map((f) => [f.replace('.json', ''), leer(f)]));
  // Un nivel sin tiempo se juega igual, pero no da medalla.
  const tiempos = fs.existsSync(path.join(dir, 'tiempos.json')) ? leer('tiempos.json') : {};
  const lista = [];
  for (const { nombre, niveles, piloto, coleccion } of leer('orden.json').mundos) for (const id of niveles) {
    const n = sueltos.get(id);
    if (!n || n.modo) throw new Error(`orden.json: "${id}" no existe, está repetido o no es de campaña`);
    sueltos.delete(id);
    lista.push({ id, mundo: nombre, ...n, ...(piloto ? { piloto } : {}), ...(coleccion ? { coleccion, piloto: true } : {}), ...(tiempos[id] ? { tiempos: tiempos[id] } : {}) });
  }
  for (const [id, n] of sueltos) if (!n.modo) throw new Error(`Falta "${id}" en levels/orden.json`);
  for (const [modo, mundo] of [['sinfin', 'Sin fin'], ['duelo', 'Duelos']]) for (const [id, n] of sueltos) if (n.modo === modo) lista.push({ id, mundo, ...n });
  return lista;
};
