// La pantalla Logros, que se abre desde el inicio y desde la sala.
import type { Avance } from '../logros/evaluar';
import { ordenados } from '../logros/evaluar';
import { misLogros } from '../logros/guardado';
import { losNiveles } from '../partida';
import { $ } from './comun';
import { soltarTeclas } from './configuracion';
import { lienzoTilde } from './interfaz';

const poner = (etiqueta: string, clase: string, texto = '') => {
  const e = document.createElement(etiqueta);
  e.className = clase; e.textContent = texto;
  return e;
};
function renglon(a: Avance): HTMLLIElement {
  const li = document.createElement('li'), va = poner('span', 'va');
  li.classList.toggle('hecho', a.hecho);
  // Los que se cumplen de una sola vez no llevan número ni barra.
  if (a.meta !== 1) va.append(`${a.va}/${a.meta}`);
  if (a.hecho) { const t = lienzoTilde(); t.setAttribute('role', 'img'); t.setAttribute('aria-label', 'Conseguido'); va.append(t); }
  li.append(poner('h3', '', a.titulo), va, poner('p', '', a.texto));
  if (a.meta !== 1) {
    const barra = poner('div', 'avance');
    barra.style.setProperty('--v', String(a.meta ? a.va / a.meta : 0));
    li.append(barra);
  }
  return li;
}
function pintar(): void {
  const as = misLogros(losNiveles());
  $('logros-total').textContent = `${as.filter((a) => a.hecho).length} de ${as.length}`;
  $('lista-logros').replaceChildren(...ordenados(as).map(renglon));
}

export function prepararLogros(): void {
  const panel = $<HTMLDialogElement>('logros');
  document.querySelectorAll<HTMLElement>('.ver-logros').forEach((b) => {
    b.onclick = () => { b.blur(); soltarTeclas(); pintar(); panel.showModal(); $('rollo-logros').scrollTop = 0; };
  });
  $('cerrar-logros').onclick = () => panel.close();
  panel.onclick = (e) => { if (e.target === panel) panel.close(); };
}
