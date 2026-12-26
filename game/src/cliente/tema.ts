// Modo oscuro: de día o de noche. Cambia el cielo y los menús, nunca las piezas del nivel, para que se lean igual.
export interface Tono { cielo: string; lejos: string; cerca: string; nube: string; tinta: string; suave: string; panel: string; borde: string; boton: string; campo: string; hundido: string; bien: string; tecla: string; piso: string }

const DIA: Tono = { cielo: '#dff3ea', lejos: '#d1ecdf', cerca: '#c3e6d5', nube: '#f0f9f5', tinta: '#21484c', suave: '#5d827f', panel: '#f4fbf7', borde: '#b9dccb', boton: '#ffffff', campo: '#ffffff', hundido: '#b9dccb', bien: '#3d8f6d', tecla: '#5d827f', piso: '#9fd6b9' };
const NOCHE: Tono = { cielo: '#30446a', lejos: '#2a3c5f', cerca: '#243453', nube: '#3d5480', tinta: '#e6f1f5', suave: '#a9bdd4', panel: '#273858', borde: '#18243e', boton: '#435a87', campo: '#1c2a47', hundido: '#131e35', bien: '#7ddb8f', tecla: '#a9c4dc', piso: '#6f94a8' };

const CLAVE = 'tukipark.oscuro';
let noche = false;
try { noche = localStorage.getItem(CLAVE) === '1'; } catch { /* sin almacenamiento, de día */ }

export const oscuro = () => noche;
export const tono = (): Tono => (noche ? NOCHE : DIA);

const oyentes: (() => void)[] = [];
/** Avisa después de cada cambio: quien pinta algo una sola vez lo tiene que volver a pintar. */
export const alCambiarTema = (f: () => void) => { oyentes.push(f); };
/** Los colores de la hoja de estilos cuelgan de esta clase. */
export const marcarTema = () => { document.documentElement.classList.toggle('noche', noche); };
export function ponerOscuro(si: boolean): void {
  if (si === noche) return;
  noche = si;
  try { localStorage.setItem(CLAVE, si ? '1' : '0'); } catch { /* vale hasta cerrar */ }
  marcarTema();
  oyentes.forEach((f) => f());
}
