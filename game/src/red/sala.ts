// Reglas de la sala, sin saber cómo viajan los mensajes. Cada parte está en su archivo; acá se juntan para los demás.
export { LARGO_CODIGO, LETRAS, codigoPegado, limpiarCodigo } from './codigo';
export { MAX, MAX_NOMBRE, NOMBRE_BOT, hayBots, leerPaquete, leerSala, rechazo } from './validacion';
export type { Persona, Sala } from './validacion';
export { Anfitrion } from './anfitrion';
export type { Canal, CanalRapido } from './anfitrion';
export { Lector } from './lector';
