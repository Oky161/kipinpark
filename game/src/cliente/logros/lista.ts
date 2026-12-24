// Los logros, como datos. Los ids quedan guardados en cada navegador: no cambiarlos. Cómo agregar uno: docs/logros.md.
import type { Contador, Lista } from './datos';

/** De dónde sale lo que va de un logro. */
export type Fuente =
  /** Niveles ganados de un mundo, o de toda la campaña si no se dice cuál. */
  | { de: 'ganados'; mundo?: string }
  | { de: 'nivel'; id: string }
  | { de: 'record'; id: string }
  /** Niveles ganados sin que el equipo falle: todos, los de un mundo o los que tienen jefe. */
  | { de: 'limpios'; mundo?: string; jefe?: boolean }
  /** Medallas de esa clase o mejor: 1 bronce, 2 plata, 3 oro. */
  | { de: 'medallas'; desde: 1 | 2 | 3 }
  /** Un número que se va sumando. */
  | { de: 'cuenta'; cual: Contador }
  /** Cuántas cosas distintas se anotaron. */
  | { de: 'distintos'; cual: Lista };

export interface Logro { id: string; titulo: string;
  /** `#` es la meta. */
  texto: string;
  /** Sin meta, son todos los niveles que haya. */
  meta?: number;
  fuente: Fuente }

const mundo = (id: string, nombre: string): Logro =>
  ({ id: `mundo-${id}`, titulo: nombre, texto: `Completá los # niveles de "${nombre}".`, fuente: { de: 'ganados', mundo: nombre } });
const jefe = (id: string, titulo: string, nombre: string, nivel: string): Logro =>
  ({ id: `jefe-${id}`, titulo, texto: `Vencé a ${nombre}.`, meta: 1, fuente: { de: 'nivel', id: nivel } });

export const LOGROS: Logro[] = [
  mundo('primeros-pasos', 'Primeros pasos'),
  mundo('cajas-y-botones', 'Cajas y botones'),
  mundo('caminos', 'Caminos'),
  mundo('peligros', 'Peligros'),
  mundo('en-equipo', 'En equipo'),
  mundo('poderes', 'Poderes'),
  mundo('pelotas-y-piezas', 'Pelotas y piezas'),
  mundo('a-saltos', 'A saltos'),
  mundo('cada-uno-lo-suyo', 'Cada uno lo suyo'),
  mundo('patas-para-arriba', 'Patas para arriba'),
  mundo('sin-ayuda', 'Sin ayuda'),
  mundo('bajo-presion', 'Bajo presión'),
  mundo('doce', 'Mezclas'),
  mundo('trece', 'El último tramo'),
  jefe('peligros', 'Frenen la bola', 'El Rodador', '70-el-rodador'),
  jefe('pelotas', 'Muro abajo', 'El Muro', '83-el-muro'),
  jefe('patas', 'De los dos lados', 'Doble Cara', '93-doble-cara'),
  jefe('final', 'Se atragantó', 'El Tragón', '117-el-tragon'),
  { id: 'campana-diez', titulo: 'En marcha', texto: 'Completá # niveles de la campaña.', meta: 10, fuente: { de: 'ganados' } },
  { id: 'campana-mitad', titulo: 'Más de la mitad', texto: 'Completá # niveles de la campaña.', meta: 60, fuente: { de: 'ganados' } },
  { id: 'campana-completa', titulo: 'Campaña completa', texto: 'Completá los # niveles.', fuente: { de: 'ganados' } },
  { id: 'sin-fallar-diez', titulo: 'A la primera', texto: 'Completá # niveles distintos sin que el equipo falle.', meta: 10, fuente: { de: 'limpios' } },
  { id: 'sin-fallar-cuarenta', titulo: 'Pulso firme', texto: 'Completá # niveles distintos sin que el equipo falle.', meta: 40, fuente: { de: 'limpios' } },
  { id: 'sin-fallar-jefe', titulo: 'Ni un golpe', texto: 'Vencé a un jefe sin que nadie caiga.', meta: 1, fuente: { de: 'limpios', jefe: true } },
  { id: 'sin-fallar-sola', titulo: 'Nadie falló', texto: 'Completá un nivel de "Sin ayuda" sin que nadie falle.', meta: 1, fuente: { de: 'limpios', mundo: 'Sin ayuda' } },
  { id: 'record-columnas', titulo: 'Entre columnas', texto: 'Hacé # puntos en "Entre columnas".', meta: 25, fuente: { de: 'record', id: 'sinfin-1-columnas' } },
  { id: 'record-rodillos', titulo: 'Rodillos', texto: 'Hacé # puntos en "Rodillos".', meta: 30, fuente: { de: 'record', id: 'sinfin-2-rodillos' } },
  { id: 'record-encastrar', titulo: 'Todo encaja', texto: 'Completá # filas en "Encastrar".', meta: 15, fuente: { de: 'record', id: 'sinfin-3-encastrar' } },
  { id: 'record-volar-atados', titulo: 'Bien atados', texto: 'Hacé # puntos en "Volar atados".', meta: 15, fuente: { de: 'record', id: 'sinfin-4-volar-atados' } },
  { id: 'duelo-probar', titulo: 'Uno de cada uno', texto: 'Jugá los # duelos hasta el final.', meta: 5, fuente: { de: 'distintos', cual: 'jugados' } },
  { id: 'duelo-ganar', titulo: 'Buen rival', texto: 'Ganá # duelos.', meta: 10, fuente: { de: 'cuenta', cual: 'duelos' } },
  { id: 'duelo-ganar-todos', titulo: 'Gana en todo', texto: 'Ganá al menos una vez cada duelo.', meta: 5, fuente: { de: 'distintos', cual: 'rivales' } },
  { id: 'medallas-bronce', titulo: 'Buen ritmo', texto: 'Conseguí # medallas, de cualquier tipo.', meta: 30, fuente: { de: 'medallas', desde: 1 } },
  { id: 'medallas-plata', titulo: 'Rápidos', texto: 'Conseguí # medallas de plata o de oro.', meta: 40, fuente: { de: 'medallas', desde: 2 } },
  { id: 'medallas-oro', titulo: 'Rapidísimos', texto: 'Conseguí # medallas de oro.', meta: 30, fuente: { de: 'medallas', desde: 3 } },
  { id: 'equipo-torre', titulo: 'Torre de tukis', texto: 'Armen una torre con todo el equipo y aguanten # segundos.', meta: 3, fuente: { de: 'cuenta', cual: 'torre' } },
  { id: 'equipo-llevar', titulo: 'Yo te llevo', texto: 'Llevá a alguien encima durante # casillas.', meta: 300, fuente: { de: 'cuenta', cual: 'llevar' } },
  { id: 'equipo-portal', titulo: 'Todos adentro', texto: 'En # niveles distintos, entren todos al portal en menos de 2 segundos.', meta: 10, fuente: { de: 'distintos', cual: 'juntos' } },
  { id: 'equipo-cantidades', titulo: 'Siempre hay lugar', texto: 'Completá niveles con # cantidades distintas de jugadores.', meta: 3, fuente: { de: 'distintos', cual: 'cantidades' } },
  { id: 'techo-caminar', titulo: 'Cabeza abajo', texto: 'Caminá # casillas por el techo.', meta: 500, fuente: { de: 'cuenta', cual: 'techo' } },
  { id: 'semillas-juntar', titulo: 'Buena cosecha', texto: 'Junten # semillas en la campaña.', meta: 300, fuente: { de: 'cuenta', cual: 'semillas' } },
];
