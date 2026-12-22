import { NOVEDADES, TIPOS } from '../novedades';
import { $ } from './comun';
import { soltarTeclas } from './configuracion';

function pintar(): void {
  $('versiones').replaceChildren(...NOVEDADES.flatMap(({ v, cambios }) => {
    const titulo = document.createElement('h3'), lista = document.createElement('ul');
    titulo.textContent = v;
    lista.append(...cambios.map(([tipo, texto]) => {
      const li = document.createElement('li'), marca = document.createElement('span'), cuerpo = document.createElement('span');
      marca.dataset.tipo = tipo;
      marca.textContent = TIPOS[tipo];
      cuerpo.textContent = texto;
      li.append(marca, cuerpo);
      return li;
    }));
    return [titulo, lista];
  }));
}

export function prepararChangelog(): void {
  const panel = $<HTMLDialogElement>('novedades');
  $('ver-novedades').onclick = () => { soltarTeclas(); panel.showModal(); $('versiones').scrollTop = 0; };
  $('cerrar-novedades').onclick = () => panel.close();
  // Tocar afuera del panel también cierra; Escape ya lo hace el navegador.
  panel.onclick = (e) => { if (e.target === panel) panel.close(); };
  pintar();
}
