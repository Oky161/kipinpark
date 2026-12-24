// La campana de vidrio que tapa la lámpara.
/** Desde el medio de su base: un vidrio con brillo, su borde y la perilla. */
export function pintarCampana(r: (x: number, y: number, w: number, h: number, color: number, alfa: number) => void): void {
  for (const [x, y, w, h] of [[-7, -19, 14, 1], [-9, -18, 18, 1], [-10, -17, 20, 16]]) r(x, y, w, h, 0xcdeef5, 0.42);
  r(-7, -15, 2, 9, 0xffffff, 0.8); r(-7, -4, 2, 2, 0xffffff, 0.8);
  r(-11, -2, 22, 2, 0x8d9db8, 1); r(-2, -22, 4, 3, 0x8d9db8, 1);
}
