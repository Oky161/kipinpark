// Huella exacta para no mezclar versiones; no se muestra. La pone build.js: cambia con cualquier cambio del código, la página o los niveles.
declare const __VERSION__: string;
export const VERSION = __VERSION__;
/** La que se muestra: 1.x.y, de package.json. */
declare const __PUBLICA__: string;
export const VERSION_PUBLICA = __PUBLICA__;
export const OTRA_VERSION = 'El host y vos tienen versiones distintas del juego. Recarguen los dos la página.';
