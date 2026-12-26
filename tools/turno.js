// Lo que comparten todas las copias de trabajo: dónde está git, y archivos que hacen de llave para que algo vaya de a uno.
const fs = require('fs'), path = require('path');

const dormir = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

/** Raíz de la copia donde está `desde` y carpeta `.git` común a todas. Sin llamar a git, porque corre en cada edición. */
function repo(desde) {
  for (let d = path.resolve(desde); ; d = path.dirname(d)) {
    const g = path.join(d, '.git');
    if (fs.existsSync(g)) {
      if (fs.statSync(g).isDirectory()) return { raiz: d, comun: g };
      const propia = path.resolve(d, fs.readFileSync(g, 'utf8').replace(/^gitdir:\s*/, '').trim());
      const c = path.join(propia, 'commondir');
      return { raiz: d, comun: fs.existsSync(c) ? path.resolve(propia, fs.readFileSync(c, 'utf8').trim()) : propia };
    }
    if (path.dirname(d) === d) return null;
  }
}

const vive = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
const leer = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };

/** Toma la llave o espera. La que dejó un proceso cerrado, o una más vieja que `vence`, no cuenta. Devuelve cómo soltarla. */
function tomar(archivo, { quien = '', cada = 2000, vence = 30 * 60000, avisar = () => {} } = {}) {
  const mia = { pid: process.pid, quien, desde: Date.now() };
  const soltar = () => { const l = leer(archivo); if (l && l.pid === mia.pid && l.desde === mia.desde) fs.unlinkSync(archivo); };
  for (let avisado = false; ;) {
    try {
      fs.writeFileSync(archivo, JSON.stringify(mia), { flag: 'wx' });
      // Otro pudo borrarla creyéndola vencida: se confirma que sigue siendo esta.
      dormir(60);
      const l = leer(archivo);
      if (l && l.pid === mia.pid && l.desde === mia.desde) { process.on('exit', soltar); return soltar; }
    } catch (e) { if (e.code !== 'EEXIST' && e.code !== 'EPERM') throw e; }
    const l = leer(archivo);
    let vencida = false;
    try { vencida = l ? !vive(l.pid) || Date.now() - l.desde > vence : Date.now() - fs.statSync(archivo).mtimeMs > 10000; } catch (e) { continue; }
    if (vencida) { try { fs.unlinkSync(archivo); } catch (e) { /* la sacó otro */ } continue; }
    if (!avisado) { avisar(l || mia); avisado = true; }
    dormir(cada);
  }
}

module.exports = { repo, tomar, leer };
