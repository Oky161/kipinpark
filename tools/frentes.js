// Quién toca cada archivo cuando hay varios chats a la vez. Un frente es una copia: `.claude/worktrees/<frente>`.
// Cómo se usa: skill `orquestar`. La lista vive en `.git/frentes.json`, la misma para todas las copias. Sin frentes, no bloquea nada.
//   node tools/frentes.js ver
//   node tools/frentes.js tomar <frente> "qué hace" <archivos...>   todo o nada: si algo está ocupado, no reserva
//   node tools/frentes.js sumar <frente> <archivos...>
//   node tools/frentes.js revisar <frente>                          compara lo cambiado con lo reservado
//   node tools/frentes.js listo <frente>                            revisa y lo deja para juntar
//   node tools/frentes.js soltar <frente> [--igual]                 libera; --igual, si no estaba listo
// Archivos: uno (`game/src/sim/tipos.ts`) o todo lo que empieza así (`levels/clasico-9-*`, `game/src/red/*`).
// `motor` es la simulación entera con sus documentos, y la tiene un solo frente.
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const { repo, tomar: tomarLlave } = require('./turno');

const MAXIMO = 4, INTEGRADOR = 'integrador';
const MOTOR = ['game/src/sim/*', 'docs/mecanicas.md', 'docs/niveles.md'];
/** Los cambia solo el integrador, al juntar. */
const DEL_INTEGRADOR = ['game/package.json', 'game/package-lock.json', 'game/src/cliente/novedades.ts', 'docs/decisiones.md',
  'levels/tiempos.json', 'tests/huellas.json', 'CLAUDE.md', '.claude/settings.json', 'tools/frentes.js', 'tools/turno.js'];
/** Se rehacen al juntar: que un frente los tenga cambiados no molesta. */
const SE_REHACEN = ['levels/tiempos.json', 'tests/huellas.json'];
/** De todos: una línea por mundo, o el roadmap de la carpeta principal. */
const DE_TODOS = ['levels/orden.json', 'ROADMAP.md'];

const min = (s) => s.toLowerCase();
const empiezo = (p) => (p.endsWith('*') ? p.slice(0, -1) : null);
function cubre(patron, archivo) {
  const e = empiezo(min(patron));
  return e === null ? min(patron) === min(archivo) : min(archivo).startsWith(e);
}
function chocan(a, b) {
  const x = empiezo(min(a)), y = empiezo(min(b));
  if (x !== null && y !== null) return x.startsWith(y) || y.startsWith(x);
  return x !== null ? cubre(a, b) : cubre(b, a);
}
const alguno = (patrones, archivo) => patrones.some((p) => cubre(p, archivo));

function normalizar(pedidos) {
  const salen = [];
  for (const crudo of pedidos) {
    if (crudo === 'motor') { salen.push(...MOTOR); continue; }
    const p = crudo.replace(/\\/g, '/').replace(/^\.\//, '').replace(/\*+$/, '*').replace(/\/$/, '/*');
    if (!p || p === '*' || p.slice(0, -1).includes('*') || path.isAbsolute(p) || p.split('/').includes('..')) throw new Error(`No sirve "${crudo}": va la ruta desde la raíz, con * solo al final.`);
    // Una pieza del motor es el motor entero: sus archivos dependen unos de otros.
    if (MOTOR.some((m) => chocan(m, p))) salen.push(...MOTOR);
    if (!MOTOR.some((m) => cubre(m, p))) salen.push(p);
  }
  return [...new Set(salen)];
}

/** Por qué `frente` no puede tocar `archivo`, o nada si puede. `frente` es el nombre de la copia; vacío, la carpeta principal. */
function motivo(frentes, frente, archivo) {
  const nombres = Object.keys(frentes);
  if (!nombres.length || alguno(DE_TODOS, archivo)) return '';
  // Copias que arma un subagente para sí: lo suyo entra por el frente que lo llamó, y ahí se revisa.
  if (/^agent-/.test(frente)) return '';
  const duenio = nombres.find((n) => n !== frente && alguno(frentes[n].archivos, archivo));
  if (frente === INTEGRADOR) return duenio && !frentes[duenio].listo ? `${archivo} es del frente "${duenio}" (${frentes[duenio].que}), que sigue trabajando.` : '';
  if (alguno(DEL_INTEGRADOR, archivo)) return `${archivo} lo cambia solo el integrador, al juntar. Lo que iría ahí se anota en "Para publicar" o en el informe del frente.`;
  if (duenio) return `${archivo} es del frente "${duenio}" (${frentes[duenio].que}). Seguir con otra parte o avisar al chat director; no cambiarlo por otro camino.`;
  const yo = frentes[frente];
  if (!yo) return '';
  if (yo.listo) return `El frente "${frente}" ya está listo para juntar. Para seguir, el director lo vuelve a tomar.`;
  if (!alguno(yo.archivos, archivo)) return `${archivo} está libre, pero el frente "${frente}" no lo reservó. Primero: node tools/frentes.js sumar ${frente} ${archivo}`;
  return '';
}

/** De qué copia es un archivo y su ruta adentro. */
function ubicar(archivo, comun) {
  const principal = path.dirname(comun), rel = path.relative(principal, path.resolve(archivo)).replace(/\\/g, '/');
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) return null;
  const m = /^\.claude\/worktrees\/([^/]+)\/(.+)$/i.exec(rel);
  return m ? { frente: m[1], archivo: m[2] } : { frente: '', archivo: rel };
}

const lista = (comun) => path.join(comun, 'frentes.json');
function leerFrentes(comun) { return fs.existsSync(lista(comun)) ? JSON.parse(fs.readFileSync(lista(comun), 'utf8')) : {}; }
function cambiar(comun, hacer) {
  const soltar = tomarLlave(`${lista(comun)}.llave`, { cada: 100, vence: 60000 });
  try {
    const frentes = leerFrentes(comun), sale = hacer(frentes), nuevo = `${lista(comun)}.${process.pid}`;
    fs.writeFileSync(nuevo, JSON.stringify(frentes, null, 2));
    fs.renameSync(nuevo, lista(comun));
    return sale;
  } finally { soltar(); }
}

function reservar(frentes, frente, pedidos) {
  const quiere = normalizar(pedidos);
  for (const p of quiere) {
    const comun = [...DEL_INTEGRADOR, ...DE_TODOS].find((c) => chocan(c, p));
    if (comun) throw new Error(`${comun} no se reserva: ${DE_TODOS.includes(comun) ? 'es de todos' : 'es del integrador'}.`);
    for (const n of Object.keys(frentes)) {
      const choque = n !== frente && frentes[n].archivos.find((a) => chocan(a, p));
      if (choque) throw new Error(`OCUPADO: ${p} choca con ${choque}, del frente "${n}" (${frentes[n].que}). No se reservó nada.`);
    }
  }
  return quiere;
}

function cambiados(comun, frente) {
  const copias = path.join(path.dirname(comun), '.claude/worktrees'), copia = path.join(copias, frente);
  if (!fs.existsSync(copia)) throw new Error(`No existe la copia ${copia}`);
  const git = (cwd, ...a) => execFileSync('git', ['-c', 'core.quotepath=off', ...a], { cwd, encoding: 'utf8', maxBuffer: 1 << 26 }).split(/\r?\n/).filter(Boolean);
  // Contra lo último compartido con main o con el integrador: lo que ya se trajo de ahí no es de este frente.
  const bases = ['origin/main'], integra = path.join(copias, INTEGRADOR);
  if (fs.existsSync(integra)) bases.push(git(integra, 'rev-parse', 'HEAD')[0]);
  const base = git(copia, 'merge-base', 'HEAD', ...bases)[0];
  return [...new Set([...git(copia, 'diff', '--name-only', '--no-renames', base), ...git(copia, 'ls-files', '--others', '--exclude-standard')])];
}

function revisar(comun, frentes, frente) {
  if (!frentes[frente]) throw new Error(`No hay un frente "${frente}".`);
  const todos = cambiados(comun, frente), como = { ...frentes, [frente]: { ...frentes[frente], listo: false } };
  const mal = todos.filter((a) => !SE_REHACEN.includes(a)).map((a) => motivo(como, frente, a)).filter(Boolean);
  if (mal.length) throw new Error(`Fuera de lo reservado:\n- ${mal.join('\n- ')}`);
  return `${todos.length} archivos cambiados, todos de "${frente}".`;
}

function ver(frentes) {
  const n = Object.keys(frentes);
  if (!n.length) return 'Sin frentes: no se bloquea nada.';
  return n.map((f) => `${f} [${frentes[f].listo ? 'listo para juntar' : 'trabajando'}] ${frentes[f].que}\n  ${frentes[f].archivos.join('\n  ')}`).join('\n') + `\n${n.length} de ${MAXIMO} frentes.`;
}

/** Antes de cada edición: Claude Code manda por la entrada qué se va a tocar. Con 2 la edición no se hace. */
function gancho() {
  const pedido = JSON.parse(fs.readFileSync(0, 'utf8')), t = pedido.tool_input || {}, archivo = t.file_path || t.notebook_path;
  if (!archivo) return 0;
  const { comun } = repo(__dirname), donde = ubicar(path.resolve(pedido.cwd || '.', archivo), comun);
  const no = donde && motivo(leerFrentes(comun), donde.frente, donde.archivo);
  if (!no) return 0;
  console.error(`Bloqueado: ${no}`);
  return 2;
}

function principal([orden = 'ver', frente, ...resto]) {
  if (orden === 'gancho') return gancho();
  const { comun } = repo(__dirname);
  if (orden === 'ver') { console.log(ver(leerFrentes(comun))); return 0; }
  if (!/^[a-z0-9][a-z0-9-]*$/.test(frente || '') || frente === INTEGRADOR || frente.startsWith('agent-')) throw new Error('Falta el frente, o el nombre no sirve: minúsculas, números y guiones, el mismo de su copia.');
  if (orden === 'revisar') { console.log(revisar(comun, leerFrentes(comun), frente)); return 0; }
  console.log(cambiar(comun, (frentes) => {
    const hay = frentes[frente];
    if (orden === 'tomar') {
      const [que, ...pedidos] = resto;
      if (!que || !pedidos.length) throw new Error('Va así: tomar <frente> "qué hace" <archivos...>');
      if (!hay && Object.keys(frentes).length >= MAXIMO) throw new Error(`Ya hay ${MAXIMO} frentes. Primero juntar o soltar uno.`);
      frentes[frente] = { que, archivos: reservar(frentes, frente, pedidos), listo: false };
      return `VÍA LIBRE para "${frente}":\n  ${frentes[frente].archivos.join('\n  ')}`;
    }
    if (!hay) throw new Error(`No hay un frente "${frente}".`);
    if (orden === 'sumar') {
      if (hay.listo) throw new Error(`"${frente}" ya está listo para juntar.`);
      if (!resto.length) throw new Error('Faltan los archivos.');
      hay.archivos = [...new Set([...hay.archivos, ...reservar(frentes, frente, resto)])];
      return `VÍA LIBRE, sumado a "${frente}".`;
    }
    if (orden === 'listo') { const r = revisar(comun, frentes, frente); hay.listo = true; return `${r} Listo para juntar.`; }
    if (orden === 'soltar') {
      if (!hay.listo && !resto.includes('--igual')) throw new Error(`"${frente}" no está listo. Para liberarlo sin juntar: --igual`);
      delete frentes[frente];
      return `"${frente}" liberado. Su copia y su rama siguen ahí.`;
    }
    throw new Error(`No existe la orden "${orden}".`);
  }));
  return 0;
}

try { process.exitCode = principal(process.argv.slice(2)); } catch (e) { console.error(e.message); process.exitCode = 1; }
