// Revisa los tipos y corre todas las pruebas en partes a la vez. Muestra solo lo que falló.
// npm run todo [-- texto] [--partes=14] [--anotar]     desde game/, o node tools/pruebas.js desde la raíz
// Reparte según lo que tardó cada prueba la última vez, que queda en `game/dist/tiempos-pruebas.json`. Sin ese archivo, van por turno.
// Compila en un archivo propio: dos chats en la misma carpeta no se pisan.
// La suite completa va de a una en toda la PC: si otra copia la está corriendo, espera. Con un texto no espera.
const fs = require('fs'), os = require('os'), path = require('path');
const { spawn } = require('child_process');
const turno = require('./turno');

const game = path.join(__dirname, '../game'), args = process.argv.slice(2);
const pedidas = Number((args.find((a) => a.startsWith('--partes=')) || '').slice(9));
const resto = args.filter((a) => !a.startsWith('--partes='));
// Con --anotar va en una sola: todas escribirían el mismo archivo de huellas.
const partes = resto.includes('--anotar') ? 1 : pedidas || Math.max(1, Math.min(14, os.cpus().length - 2));
const dist = (f) => path.join(game, 'dist', f), paquete = `pruebas-${process.pid}.js`;
const lista = dist(`lista-${process.pid}.json`), reparto = dist(`reparto-${process.pid}.json`), guardados = dist('tiempos-pruebas.json');
const leer = (f, si) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return si; } };

const correr = (...a) => new Promise((listo) => {
  const p = spawn(process.execPath, a, { cwd: game }), antes = Date.now();
  let texto = '';
  for (const s of [p.stdout, p.stderr]) { s.setEncoding('utf8'); s.on('data', (d) => { texto += d; }); }
  p.on('error', (e) => listo({ codigo: 1, texto: String(e), seg: 0 }));
  p.on('close', (codigo) => listo({ codigo, texto, seg: Math.round((Date.now() - antes) / 1000) }));
});

/** De la más larga a la más corta, cada una a la parte que menos lleva. La que no se midió cuenta como el promedio. */
function repartir(nombres, tiempos) {
  const medidos = nombres.map((n) => tiempos[n]).filter((t) => t !== undefined);
  const promedio = medidos.length ? medidos.reduce((a, b) => a + b, 0) / medidos.length : 1;
  // Uno más por prueba: las que tardan cero también se reparten.
  const cuanto = nombres.map((n) => (tiempos[n] === undefined ? promedio : tiempos[n]) + 1), lleva = Array(partes).fill(0), de = [];
  for (const i of nombres.map((_, k) => k).sort((a, b) => cuanto[b] - cuanto[a] || a - b)) {
    const p = lleva.indexOf(Math.min(...lleva));
    lleva[p] += cuanto[i]; de[i] = p + 1;
  }
  return de;
}

async function principal() {
  if (!resto.some((a) => !a.startsWith('--'))) {
    const { raiz, comun } = turno.repo(__dirname);
    turno.tomar(path.join(comun, 'turno-pruebas.json'), { quien: path.basename(raiz), avisar: (l) => console.log(`Esperando turno: está corriendo la suite de "${l.quien}".`) });
  }
  const inicio = Date.now(), tipos = correr('node_modules/typescript/bin/tsc', '--noEmit');
  const armado = await correr('build.js', '--test', `--salida=${paquete}`);
  let mal = armado.codigo !== 0, van = 0, segundos = '';
  const nota = (t) => { mal = true; console.log(t); };
  if (mal) console.log(`No compila:\n${armado.texto}`);
  else {
    const listado = await correr(`dist/${paquete}`, ...resto, `--listar=${lista}`), nombres = leer(lista, null);
    if (!nombres) nota(`No se pudo armar la lista de pruebas:\n${listado.texto}`);
    else if (!nombres.length) nota('Ninguna prueba con ese nombre.');
    else {
      const tiempos = leer(guardados, {}), de = repartir(nombres, tiempos), usadas = [...new Set(de)].sort((a, b) => a - b);
      fs.writeFileSync(reparto, JSON.stringify(de));
      const todas = await Promise.all(usadas.map((p) => correr(`dist/${paquete}`, ...resto, `--reparto=${reparto}`, `--parte=${p}/${partes}`)));
      const veces = nombres.map(() => 0), nuevos = {};
      todas.forEach(({ codigo, texto }, i) => {
        const lineas = texto.split(/\r?\n/), avisos = lineas.filter((l) => l && !l.startsWith('ok '));
        van += lineas.filter((l) => l.startsWith('ok ')).length;
        if (avisos.length) console.log(avisos.join('\n'));
        if (codigo) nota(`La parte ${usadas[i]} de ${partes} salió con ${codigo}.`);
        for (const [k, ms] of leer(`${reparto}.${usadas[i]}`, [])) { veces[k]++; nuevos[nombres[k]] = ms; }
      });
      // Que el reparto no se saltee ninguna.
      const sinCorrer = nombres.filter((_, k) => veces[k] !== 1);
      if (sinCorrer.length) nota(`${sinCorrer.length} pruebas no corrieron una vez justa: ${sinCorrer.slice(0, 5).join(' | ')}`);
      // Con todas se guardan solo las que hay; con un texto, se suman a las otras.
      const filtro = resto.some((a) => !a.startsWith('--'));
      fs.writeFileSync(`${guardados}.${process.pid}`, JSON.stringify(filtro ? { ...tiempos, ...nuevos } : nuevos));
      fs.renameSync(`${guardados}.${process.pid}`, guardados);
      const seg = todas.map((t) => t.seg);
      segundos = ` (de ${Math.min(...seg)} a ${Math.max(...seg)} s cada una)`;
    }
  }
  const t = await tipos;
  if (t.codigo) nota(`Tipos:\n${t.texto}`);
  console.log(`${mal ? 'CON FALLAS' : 'Todo bien'}: ${van} pruebas ok, tipos ${t.codigo ? 'mal' : 'ok'}, ${partes} partes${segundos}, ${Math.round((Date.now() - inicio) / 1000)} s`);
  process.exitCode = mal ? 1 : 0;
}
principal().finally(() => {
  for (const f of fs.readdirSync(dist(''))) if (f === paquete || f.startsWith(path.basename(lista)) || f.startsWith(path.basename(reparto))) fs.unlinkSync(dist(f));
});
