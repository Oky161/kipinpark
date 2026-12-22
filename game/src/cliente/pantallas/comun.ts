// Lo que usan todas las pantallas.
export const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E;

export function mostrar(p: 'inicio' | 'sala' | 'juego'): void {
  document.body.dataset.pantalla = p;
  if (p !== 'inicio') $<HTMLDialogElement>('novedades').close();
  if (p === 'juego') $<HTMLDialogElement>('logros').close();
}
/** El renglón de avisos del inicio. */
export const avisar = (s: string) => { $('aviso').textContent = s; };
/** Un botón que no se queda con el foco: si no, la barra espaciadora lo volvería a apretar. */
export const alTocar = (id: string, f: () => void) => { $(id).onclick = () => { $(id).blur(); f(); }; };
