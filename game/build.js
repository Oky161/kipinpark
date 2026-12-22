const esbuild = require('esbuild');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const raiz = __dirname;
const en = (...p) => path.join(raiz, ...p);

fs.mkdirSync(en('dist/publico'), { recursive: true });
// Todo .json de levels/ entra solo, ordenado por nombre de archivo.
const dir = en('..', 'levels');
const niveles = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort()
  .map((f) => ({ id: f.replace('.json', ''), ...JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) }));
fs.writeFileSync(en('dist/publico/niveles.json'), JSON.stringify(niveles));

// Identifica esta versión: el navegador la usa para no quedarse con archivos viejos.
const archivos = (d) => fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))
  .flatMap((f) => (f.isDirectory() ? archivos(path.join(d, f.name)) : [path.join(d, f.name)]));
const huella = crypto.createHash('sha1').update(JSON.stringify(niveles));
for (const f of [...archivos(en('src')), ...archivos(en('publico'))]) huella.update(fs.readFileSync(f));
const version = huella.digest('hex').slice(0, 8);
const define = { __VERSION__: JSON.stringify(version) };

const nodo = { define, bundle: true, platform: 'node', target: 'node14', logLevel: 'warning' };
if (process.argv.includes('--test')) {
  esbuild.buildSync({ ...nodo, entryPoints: [en('../tests/pruebas.ts')], outfile: en('dist/pruebas.js') });
} else {
  for (const f of fs.readdirSync(en('publico'))) fs.copyFileSync(en('publico', f), en('dist/publico', f));
  const pagina = fs.readFileSync(en('publico/index.html'), 'utf8').replace(/(estilo\.css|juego\.js)"/g, `$1?v=${version}"`);
  fs.writeFileSync(en('dist/publico/index.html'), pagina);
  fs.writeFileSync(en('dist/publico/version.json'), JSON.stringify({ v: version }));
  esbuild.buildSync({ define, bundle: true, minify: true, target: 'es2020', logLevel: 'warning',
    entryPoints: [en('src/cliente/main.ts')], outfile: en('dist/publico/juego.js') });
  esbuild.buildSync({ ...nodo, entryPoints: [en('servidor/index.ts')], outfile: en('dist/servidor.js') });
  console.log(`KipinPark ${version} compilado (${niveles.length} niveles).`);
}
