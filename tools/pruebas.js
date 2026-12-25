// Revisa los tipos y corre todas las pruebas en partes a la vez. Muestra solo lo que falló.
// npm run todo [-- texto] [--partes=8] [--anotar]     desde game/, o node tools/pruebas.js desde la raíz
// Compila en un archivo propio: dos chats en la misma carpeta no se pisan.
const fs = require('fs'), os = require('os'), path = require('path');
const { spawn } = require('child_process');

const game = path.join(__dirname, '../game'), args = process.argv.slice(2);
const pedidas = Number((args.find((a) => a.startsWith('--partes=')) || '').slice(9));
const resto = args.filter((a) => !a.startsWith('--partes='));
// Con --anotar va en una sola: todas escribirían el mismo archivo de huellas.
const partes = resto.includes('--anotar') ? 1 : pedidas || Math.max(1, Math.min(8, os.cpus().length - 2));
const paquete = `pruebas-${process.pid}.js`, salida = path.join(game, 'dist', paquete);

const correr = (...a) => new Promise((listo) => {
  const p = spawn(process.execPath, a, { cwd: game });
  let texto = '';
  for (const s of [p.stdout, p.stderr]) { s.setEncoding('utf8'); s.on('data', (d) => { texto += d; }); }
  p.on('error', (e) => listo({ codigo: 1, texto: String(e) }));
  p.on('close', (codigo) => listo({ codigo, texto }));
});

async function principal() {
  const inicio = Date.now(), tipos = correr('node_modules/typescript/bin/tsc', '--noEmit');
  const armado = await correr('build.js', '--test', `--salida=${paquete}`);
  let mal = armado.codigo !== 0, van = 0;
  if (mal) console.log(`No compila:\n${armado.texto}`);
  else {
    const todas = await Promise.all(Array.from({ length: partes }, (_, i) => correr(`dist/${paquete}`, ...resto, `--parte=${i + 1}/${partes}`)));
    todas.forEach(({ codigo, texto }, i) => {
      const lineas = texto.split(/\r?\n/), ok = lineas.filter((l) => l.startsWith('ok ')).length;
      van += ok;
      // Con un texto que da pocas pruebas, alguna parte puede quedar vacía: no es una falla.
      if (partes > 1 && !ok && !texto.includes('FALLA') && texto.includes('Ninguna prueba con ese nombre.')) return;
      const avisos = lineas.filter((l) => l && !l.startsWith('ok '));
      if (avisos.length) console.log(avisos.join('\n'));
      if (codigo) { mal = true; console.log(`La parte ${i + 1} de ${partes} salió con ${codigo}.`); }
    });
    if (!van && !mal) { mal = true; console.log('Ninguna prueba con ese nombre.'); }
  }
  const t = await tipos;
  if (t.codigo) { mal = true; console.log(`Tipos:\n${t.texto}`); }
  console.log(`${mal ? 'CON FALLAS' : 'Todo bien'}: ${van} pruebas ok, tipos ${t.codigo ? 'mal' : 'ok'}, ${partes} partes, ${Math.round((Date.now() - inicio) / 1000)} s`);
  process.exitCode = mal ? 1 : 0;
}
principal().finally(() => { if (fs.existsSync(salida)) fs.unlinkSync(salida); });
