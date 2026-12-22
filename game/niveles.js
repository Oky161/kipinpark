// Junta los niveles de levels/ en el orden del juego: los mundos de orden.json y después los modos aparte.
const fs = require('fs');
const path = require('path');

exports.leerNiveles = (dir) => {
  const leer = (f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  const sueltos = new Map(fs.readdirSync(dir).filter((f) => f.endsWith('.json') && f !== 'orden.json').sort()
    .map((f) => [f.replace('.json', ''), leer(f)]));
  const lista = [];
  for (const { nombre, niveles } of leer('orden.json').mundos) for (const id of niveles) {
    const n = sueltos.get(id);
    if (!n || n.modo) throw new Error(`orden.json: "${id}" no existe, está repetido o no es de campaña`);
    sueltos.delete(id);
    lista.push({ id, mundo: nombre, ...n });
  }
  for (const [id, n] of sueltos) if (!n.modo) throw new Error(`Falta "${id}" en levels/orden.json`);
  for (const [modo, mundo] of [['sinfin', 'Sin fin'], ['duelo', 'Duelos']]) for (const [id, n] of sueltos) if (n.modo === modo) lista.push({ id, mundo, ...n });
  return lista;
};
