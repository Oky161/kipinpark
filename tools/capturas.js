// Compara lo que se ve y se oye entre dos copias del proyecto, píxel por píxel. No se publica: usa Chrome o Edge sin ventana.
// node tools/capturas.js --en=copia --guardar=carpeta      captura esa copia (si falta --en, esta)
// node tools/capturas.js --guardar=carpeta --contra=otra    captura y compara con otra carpeta ya guardada
// node tools/capturas.js --medir [--en=copia]               ms por cuadro de dibujo; con --perfil, las funciones que más pesan
// node tools/capturas.js --f3 [--en=copia]                  lo que marca F3 en la partida de verdad, con un host y siete invitados
// Opciones: --solo=texto, --con=6 (cuántos juegan; si falta, varía según el nivel), --tamano=1280x720 (si falta, también 1920x1080), --sin-menus, --sin-niveles
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { spawn } = require('child_process');
const raiz = path.join(__dirname, '..'), mods = path.join(raiz, 'game/node_modules');
const esbuild = require(path.join(mods, 'esbuild'));
const WebSocket = require(path.join(mods, 'ws'));

const hay = (n) => process.argv.includes(`--${n}`);
const opcion = (n, defecto) => { const a = process.argv.find((q) => q.startsWith(`--${n}=`)); return a ? a.slice(n.length + 3) : defecto; };
const en = path.resolve(opcion('en', raiz)), solo = opcion('solo', ''), salida = path.resolve(opcion('guardar', path.join(raiz, 'game/dist/capturas')));
const tamanos = opcion('tamano', '1280x720,1920x1080').split(',').map((t) => t.split('x').map(Number));
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- La página de prueba ----------

const EXPORTAN = ['Escena', 'limpiarHud', 'medidas', 'pintarHud', 'pintarMiniatura'];
/** Busca por nombre dónde se exporta cada cosa: así sirve antes y después de mover archivos. */
function reexportar() {
  const ver = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? ver(path.join(d, f.name)) : [path.join(d, f.name)]));
  const archivos = ver(path.join(en, 'game/src/cliente'));
  return EXPORTAN.map((n) => {
    const f = archivos.find((a) => new RegExp(`export (class|function|const) ${n}\\b`).test(fs.readFileSync(a, 'utf8')));
    if (!f) throw new Error(`Nadie exporta ${n}`);
    return `export { ${n} } from ${JSON.stringify(f.replace(/\\/g, '/'))};`;
  }).join('\n');
}
async function armarPagina() {
  const juego = { name: 'juego', setup(b) {
    b.onResolve({ filter: /^juego:/ }, ({ path: p }) => (/^juego:(cliente|niveles)$/.test(p) ? { path: p, namespace: 'juego' } : { path: path.join(en, `${p.slice(6)}.ts`) }));
    b.onResolve({ filter: /^phaser$/ }, () => ({ path: path.join(en, 'game/node_modules/phaser/dist/phaser.js') }));
    b.onLoad({ filter: /.*/, namespace: 'juego' }, ({ path: p }) => (p === 'juego:cliente' ? { contents: reexportar(), resolveDir: en }
      : { contents: JSON.stringify(require(path.join(en, 'game/niveles')).leerNiveles(path.join(en, 'levels'))), loader: 'json' }));
  } };
  const { outputFiles } = await esbuild.build({ entryPoints: [path.join(__dirname, 'capturas/pagina.ts')], bundle: true, write: false, target: 'es2020', plugins: [juego],
    define: { __VERSION__: '"x"', __PUBLICA__: '"x"', __CON__: String(Number(opcion('con', 0))) }, keepNames: hay('perfil'), logLevel: 'warning' });
  return outputFiles[0].text;
}

// ---------- El navegador ----------

const NAVEGADORES = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'];
async function abrirNavegador() {
  const perfil = fs.mkdtempSync(path.join(os.tmpdir(), 'tukipark-')), exe = process.env.CHROME || NAVEGADORES.find((f) => fs.existsSync(f));
  if (!exe) throw new Error('No hay Chrome ni Edge: poné su ruta en CHROME');
  // Por software y sin placa de video: los píxeles no dependen de la máquina.
  const p = spawn(exe, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${perfil}`, '--no-first-run', '--hide-scrollbars', '--force-color-profile=srgb',
    '--disable-extensions', ...(hay('medir') || hay('f3') ? [] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']), 'about:blank'], { stdio: 'ignore' });
  const puerto = path.join(perfil, 'DevToolsActivePort');
  for (let i = 0; i < 100 && !fs.existsSync(puerto); i++) await dormir(100);
  await dormir(200);
  const [n, ruta] = fs.readFileSync(puerto, 'utf8').split('\n');
  const ws = new WebSocket(`ws://127.0.0.1:${n}${ruta}`, { perMessageDeflate: false, maxPayload: 2 ** 30 }), esperan = new Map();
  await new Promise((si, no) => { ws.on('open', si); ws.on('error', no); });
  let van = 0;
  ws.on('message', (d) => {
    const m = JSON.parse(d);
    if (m.method === 'Runtime.exceptionThrown') console.log('ERROR en la página:', m.params.exceptionDetails.exception?.description);
    const e = esperan.get(m.id);
    if (!e) return;
    esperan.delete(m.id);
    if (m.error) e.no(new Error(m.error.message)); else e.si(m.result);
  });
  const mandar = (method, params = {}, sessionId) => new Promise((si, no) => { esperan.set(++van, { si, no }); ws.send(JSON.stringify({ id: van, method, params, sessionId })); });
  return {
    async pestana(url, [width, height], congelada = true) {
      // Cada una con su propio almacenamiento, como si fuera otra persona.
      const { browserContextId } = await mandar('Target.createBrowserContext');
      const { targetId } = await mandar('Target.createTarget', { url: 'about:blank', browserContextId });
      const { sessionId } = await mandar('Target.attachToTarget', { targetId, flatten: true });
      const cdp = (m, q) => mandar(m, q, sessionId);
      await cdp('Page.enable'); await cdp('Runtime.enable');
      await cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
      const congelar = fs.readFileSync(path.join(__dirname, 'capturas/congelar.js'), 'utf8');
      if (congelada) await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `window.real = performance.now.bind(performance);${congelar}` });
      await cdp('Page.navigate', { url });
      const t = {
        cdp,
        async correr(js) {
          const r = await cdp('Runtime.evaluate', { expression: js, returnByValue: true, awaitPromise: true });
          if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
          return r.result.value;
        },
        async esperar(js) {
          for (let i = 0; i < 150; i++) { if (await t.correr(`!!(${js})`)) return; await dormir(100); }
          throw new Error(`Nunca pasó: ${js}`);
        },
        async foto() {
          await t.correr('document.fonts.ready.then(() => { document.getAnimations().forEach((a) => a.cancel()); document.activeElement.blur(); })');
          // Hasta que dos seguidas salgan iguales: el navegador puede no haber terminado de pintar.
          for (let antes = '', i = 0; ; i++) {
            await dormir(80);
            const { data } = await cdp('Page.captureScreenshot', { format: 'png' });
            if (data === antes || i > 20) return Buffer.from(data, 'base64');
            antes = data;
          }
        },
        cerrar: () => mandar('Target.disposeBrowserContext', { browserContextId }),
      };
      return t;
    },
    async cerrar() {
      await mandar('Browser.close').catch(() => {});
      ws.terminate();
      await dormir(500);
      try { fs.rmSync(perfil, { recursive: true, force: true, maxRetries: 5 }); } catch { /* queda en la carpeta temporal */ }
    },
  };
}

// ---------- Capturar ----------

async function abrirServidor(puerto) {
  const servidor = spawn(process.execPath, [path.join(en, 'game/dist/servidor.js'), '--tunel', '--sin-link'],
    { env: { ...process.env, PORT: String(puerto) }, stdio: 'ignore' });
  let murio = false;
  servidor.on('exit', () => { murio = true; });
  await dormir(1000);
  if (murio) throw new Error(`El servidor no abrió: ¿está ocupado el puerto ${puerto}?`);
  return servidor;
}
async function menus(nav, tam, guardar) {
  const puerto = (Number(process.env.PORT) || 8002) + tamanos.indexOf(tam) * 100, base = `http://localhost:${puerto}/`;
  const servidor = await abrirServidor(puerto);
  try {
    const nombre = (n) => `menu-${tam.join('x')}-${n}.png`;
    const abrir = async (consulta) => { const t = await nav.pestana(base + consulta, tam); await t.esperar("window.prueba && document.getElementById('modo')?.textContent"); return t; };
    const clic = (t, id) => t.correr(`document.querySelector('${id}').click()`);
    const host = await abrir('');
    guardar(nombre('inicio'), await host.foto());
    await clic(host, '[data-ir=codigo]'); guardar(nombre('codigo'), await host.foto());
    await clic(host, '[data-ir=principal]');
    await clic(host, '[data-ir=config]'); guardar(nombre('config'), await host.foto());
    await clic(host, '#silenciar'); await host.correr("document.querySelector('#teclas button').click()"); guardar(nombre('config-muda'), await host.foto());
    await clic(host, '#silenciar'); await clic(host, '.vista [data-ir=principal]:not([type])');
    await clic(host, '#ver-novedades'); guardar(nombre('changelog'), await host.foto()); await clic(host, '#cerrar-novedades');

    await host.correr("localStorage.setItem('tukipark.ganados', JSON.stringify(['03-subida-completa', '01-un-hombro-amigo'])); document.getElementById('nombre').value = 'Ana'");
    await clic(host, '#crear'); await host.esperar("document.body.dataset.pantalla === 'sala'");
    const sala = await host.correr("document.getElementById('codigo').textContent"), tapar = "document.getElementById('codigo').textContent = 'ABC234'";
    const otro = await abrir(`?sala=${sala.toLowerCase()}`);
    await otro.correr("document.getElementById('entrada').value = 'ABC234'"); guardar(nombre('codigo-link'), await otro.foto());
    await otro.correr(`document.getElementById('entrada').value = '${sala}'; document.getElementById('nombre').value = 'Beto'`);
    await clic(otro, '#entrar'); await otro.esperar("document.body.dataset.pantalla === 'sala'"); await host.esperar("document.querySelectorAll('#gente li:not(#lugar)').length === 2");
    await host.correr(tapar); guardar(nombre('sala-host'), await host.foto());
    await otro.esperar("document.querySelector('#vista h2').textContent.startsWith('1-3')"); await otro.correr(tapar); guardar(nombre('sala-invitado'), await otro.foto());
    await otro.correr("document.querySelectorAll('#colores button')[4].click()"); await host.esperar("document.querySelectorAll('#colores button')[4].disabled");
    await clic(host, '#despues'); await host.correr(tapar); guardar(nombre('sala-cerrado'), await host.foto());
    await clic(host, '#antes'); await host.correr("document.querySelectorAll('#niveles button')[1].click()");

    await host.correr("prueba.sembrar(); document.getElementById('empezar').click()");
    await otro.esperar("document.body.dataset.pantalla === 'juego'");
    // La derecha y un salto del host; el invitado va a la izquierda.
    await host.correr("dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyD' }))");
    await otro.correr("dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyA' }))"); await dormir(300);
    for (let i = 0; i < 40; i++) {
      if (i === 30) await host.correr("dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }))");
      await host.correr('prueba.avanzar(20)');
      await dormir(10);
    }
    guardar(nombre('nivel-host'), await host.foto());
    await dormir(300); await otro.correr('prueba.avanzar(600)'); guardar(nombre('nivel-invitado'), await otro.foto());
    await clic(otro, '#pausar'); await host.esperar("!document.getElementById('pausa').hidden"); guardar(nombre('pausa'), await host.foto());
    await clic(host, '#configurar'); guardar(nombre('pausa-config'), await host.foto());
    await host.correr("dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' }))"); await clic(host, '#seguir');
    if (!(await host.correr("document.getElementById('pausa').hidden"))) throw new Error('No se reanudó');
    await clic(host, '#volver'); await otro.esperar("document.body.dataset.pantalla === 'sala'"); await host.correr(tapar); guardar(nombre('sala-vuelta'), await host.foto());
    await clic(host, '#salir'); await otro.esperar("document.body.dataset.pantalla === 'inicio'"); await otro.correr("document.getElementById('entrada').value = 'ABC234'"); guardar(nombre('inicio-sin-host'), await otro.foto());
    guardar(`menu-${tam.join('x')}-sonido.txt`, Buffer.from(await host.correr('JSON.stringify(prueba.oido)')));
    await host.cerrar(); await otro.cerrar();
  } finally { servidor.kill(); }
}

async function abrirNiveles(nav, tam) {
  const js = await armarPagina();
  const servidor = http.createServer((q, r) => {
    if (q.url === '/juego.js') r.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8' }).end(js);
    else r.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end('<!DOCTYPE html><style>html,body,#lienzo{margin:0;width:100%;height:100%;overflow:hidden}</style><div id="lienzo"></div><script src="juego.js"></script>');
  });
  await new Promise((r) => servidor.listen(0, '127.0.0.1', r));
  const t = await nav.pestana(`http://127.0.0.1:${servidor.address().port}/`, tam);
  // Arrancar Phaser pide algunos cuadros.
  for (let i = 0; i < 50 && !(await t.correr('!!window.listo')); i++) { await t.correr('window.prueba && !window.listo && prueba.avanzar(20)'); await dormir(100); }
  await t.esperar('window.listo');
  return { t, cerrar: () => { servidor.close(); return t.cerrar(); } };
}
/** Los casos se reparten siempre en las mismas partes, para correrlas a la vez. */
const PARTES = Number(process.env.PARTES || 6), vistos = {};
async function capturarNiveles(nav, tam, guardar, parte) {
  const { t, cerrar } = await abrirNiveles(nav, tam), casos = await t.correr('casos');
  const sacar = async (js) => {
    for (const [n, d] of Object.entries(await t.correr(js))) {
      guardar(n.replace(/(\.\w+)$/, `-${tam[1]}$1`), n.endsWith('.png') ? Buffer.from(d.split(',')[1], 'base64') : Buffer.from(d));
    }
  };
  if (!solo && !parte) await sacar('miniaturas()');
  for (let k = 0; k < casos.length; k++) if (k % PARTES === parte && casos[k].includes(solo)) await sacar(`capturar(${k}, ${tam === tamanos[0] ? 1 : 3})`);
  for (const [n, c] of Object.entries(await t.correr('vistos'))) vistos[n] = (vistos[n] || 0) + c;
  await cerrar();
}

async function medir(nav) {
  const { t, cerrar } = await abrirNiveles(nav, tamanos[0]);
  const ids = solo ? [solo] : ['50-cuesta-arriba', '65-relevo-de-aire', '13-a-oscuras'];
  for (const id of ids) await t.correr(`medir('${id}', 600, real)`); // para que el motor ya haya compilado todo
  for (const id of ids) {
    const rs = [];
    for (let i = 0; i < 5; i++) rs.push(await t.correr(`medir('${id}', 1500, real)`));
    const r = rs.sort((a, b) => a.media - b.media)[2];
    console.log(`${id.padEnd(20)} media ${r.media.toFixed(3)} ms   p95 ${r.p95.toFixed(3)}   p99 ${r.p99.toFixed(3)}`);
    if (!hay('perfil')) continue;
    await t.cdp('Profiler.enable'); await t.cdp('Profiler.setSamplingInterval', { interval: 100 }); await t.cdp('Profiler.start');
    await t.correr(`medir('${id}', 3000, real)`);
    const { profile } = await t.cdp('Profiler.stop'), propio = new Map(), total = new Map(), nodos = new Map(profile.nodes.map((n) => [n.id, n]));
    const padre = new Map(profile.nodes.flatMap((n) => (n.children ?? []).map((c) => [c, n.id])));
    const dentro = (id0) => { const s = []; for (let q = id0; q; q = padre.get(q)) s.push(nodos.get(q).callFrame.functionName || '(sin nombre)'); return s; };
    let todo = 0;
    for (const s of profile.samples) {
      const pila = dentro(s);
      if (!pila.includes('update')) continue;
      todo++;
      propio.set(pila[0], (propio.get(pila[0]) ?? 0) + 1);
      for (const n of new Set(pila)) total.set(n, (total.get(n) ?? 0) + 1);
    }
    const tabla = (m) => [...m].sort((a, b) => b[1] - a[1]).slice(0, 16).map(([n, c]) => `${n} ${(c / todo * 100).toFixed(1)}%`).join(', ');
    console.log(`  propio: ${tabla(propio)}\n  con lo que llama: ${tabla(total)}`);
  }
  await cerrar();
}

async function f3(nav) {
  const puerto = Number(process.env.PORT) || 8002, base = `http://localhost:${puerto}/`, servidor = await abrirServidor(puerto);
  const ids = require(path.join(en, 'game/niveles')).leerNiveles(path.join(en, 'levels')).map((n) => n.id), gente = [];
  const enSala = "document.body.dataset.pantalla === 'sala'", tecla = (code) => `dispatchEvent(new KeyboardEvent('keydown', { code: '${code}', cancelable: true }))`;
  const abrir = async (consulta) => {
    const t = await nav.pestana(base + consulta, tamanos[0], false);
    gente.push(t);
    await t.esperar("document.getElementById('modo')?.textContent");
    return t;
  };
  try {
    const host = await abrir('');
    await host.correr("document.getElementById('crear').click()"); await host.esperar(enSala);
    const sala = await host.correr("document.getElementById('codigo').textContent");
    for (let i = 0; i < 7; i++) {
      const t = await abrir(`?sala=${sala}`);
      await t.correr("document.getElementById('entrar').click()");
      await t.esperar(enSala);
    }
    await host.correr(tecla('F3'));
    for (const id of solo ? [solo] : ['50-cuesta-arriba', '65-relevo-de-aire', '13-a-oscuras']) {
      // Con los anteriores ganados, este queda abierto.
      const previos = JSON.stringify(ids.slice(0, ids.indexOf(id)));
      await host.correr(`localStorage.setItem('tukipark.ganados', '${previos}')`);
      for (let i = 0; i < 30 && !(await host.correr("document.getElementById('antes').disabled")); i++) await host.correr("document.getElementById('antes').click()");
      const nombre = JSON.stringify(JSON.parse(fs.readFileSync(path.join(en, 'levels', `${id}.json`), 'utf8')).nombre);
      const boton = `[...document.querySelectorAll('#niveles button')].find((b) => b.title === ${nombre})`;
      for (let i = 0; i < 30 && !(await host.correr(`!!${boton}`)); i++) await host.correr("document.getElementById('despues').click()");
      await host.correr(`${boton}.click(); document.getElementById('empezar').click()`);
      for (const t of gente) await t.correr(tecla('KeyD'));
      await dormir(6000);
      console.log(`${id.padEnd(20)}${(await host.correr("document.getElementById('medidor').textContent")).replace(/\n/g, ', ')}`);
      await host.correr("document.getElementById('volver').click()"); await host.esperar(enSala);
    }
  } finally { servidor.kill(); }
}

(async () => {
  if (hay('f3')) { const nav = await abrirNavegador(); try { await f3(nav); } finally { await nav.cerrar(); } return; }
  if (hay('medir')) { const nav = await abrirNavegador(); try { await medir(nav); } finally { await nav.cerrar(); } return; }
  const contra = opcion('contra', '');
  let igual = 0;
  const distintas = [], hechas = new Set();
  const guardar = (n, d) => {
    fs.writeFileSync(path.join(salida, n), d);
    hechas.add(n);
    // Suelto, un caso puede sonar distinto: el oído recuerda lo anterior.
    if (!contra || (solo && n.endsWith('.txt'))) return;
    const otra = path.join(contra, n);
    if (fs.existsSync(otra) && fs.readFileSync(otra).equals(d)) igual++; else distintas.push(n);
  };
  fs.mkdirSync(salida, { recursive: true });
  const tareas = [];
  for (const tam of tamanos) {
    if (!hay('sin-menus')) tareas.push((nav) => menus(nav, tam, guardar));
    if (!hay('sin-niveles')) for (let p = 0; p < PARTES; p++) tareas.push((nav) => capturarNiveles(nav, tam, guardar, p));
  }
  // Cada tarea en su navegador, sin ocupar toda la máquina.
  await Promise.all(Array.from({ length: Math.max(1, Math.min(8, os.cpus().length >> 1)) }, async () => {
    for (let tarea; (tarea = tareas.shift());) { const nav = await abrirNavegador(); try { await tarea(nav); } finally { await nav.cerrar(); } }
  }));
  console.log(`Se vio: ${JSON.stringify(vistos)}\n${hechas.size} capturas en ${salida}`);
  if (!contra) return;
  if (!solo && !hay('sin-menus') && !hay('sin-niveles') && tamanos.length > 1) for (const n of fs.readdirSync(contra)) if (!hechas.has(n)) distintas.push(`${n} (falta)`);
  console.log(`${igual} iguales, ${distintas.length} distintas${distintas.length ? `:\n${distintas.join('\n')}` : ''}`);
  process.exitCode = distintas.length ? 1 : 0;
})().catch((e) => { console.error(e); process.exitCode = 1; });
