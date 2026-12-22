const esbuild = require('esbuild');
const fs = require('fs');
const path = require('path');
const raiz = __dirname;
const en = (...p) => path.join(raiz, ...p);

fs.mkdirSync(en('dist/publico'), { recursive: true });
// Todo .json de levels/ entra solo, ordenado por nombre de archivo.
const dir = en('..', 'levels');
const niveles = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort()
  .map((f) => ({ id: f.replace('.json', ''), ...JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) }));
fs.writeFileSync(en('dist/publico/niveles.json'), JSON.stringify(niveles));

const nodo = { bundle: true, platform: 'node', target: 'node14', logLevel: 'warning' };
if (process.argv.includes('--test')) {
  esbuild.buildSync({ ...nodo, entryPoints: [en('../tests/pruebas.ts')], outfile: en('dist/pruebas.js') });
} else {
  for (const f of fs.readdirSync(en('publico'))) fs.copyFileSync(en('publico', f), en('dist/publico', f));
  esbuild.buildSync({ bundle: true, minify: true, target: 'es2020', logLevel: 'warning',
    entryPoints: [en('src/cliente/main.ts')], outfile: en('dist/publico/juego.js') });
  esbuild.buildSync({ ...nodo, entryPoints: [en('servidor/index.ts')], outfile: en('dist/servidor.js') });
  console.log(`KipinPark compilado (${niveles.length} niveles).`);
}
