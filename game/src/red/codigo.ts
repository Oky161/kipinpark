// El código de la sala: con qué letras se arma y cómo se lee lo que se escribe o se pega.

export const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const LARGO_CODIGO = 6;
/** El código, aunque venga con espacios, en minúscula o adentro del link de la sala. */
export const limpiarCodigo = (s: string) => (/[?&]sala=([^&#\s]*)/i.exec(s)?.[1] ?? s).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, LARGO_CODIGO);
/** El código que trae un texto pegado, o nada si no es uno: ni una frase ni un código a medias. */
export function codigoPegado(s: string): string | null {
  const partes = (/[?&]sala=([^&#\s]*)/i.exec(s)?.[1] ?? s).trim().toUpperCase().split(/\s+/), c = partes.join('');
  // De corrido o letra por letra, como sale al copiarlo de algunos lados.
  const entero = partes.length === 1 || partes.length === LARGO_CODIGO;
  return entero && c.length === LARGO_CODIGO && [...c].every((l) => LETRAS.includes(l)) ? c : null;
}
