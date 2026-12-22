// Teclas de cada jugador entre un paso y otro, en orden. Sin red ni reloj.

/** Cambios que esperan turno, por jugador. */
const LARGO = 6;

/** Dos mensajes que llegan juntos no pueden borrar un toque corto. */
export class ColaTeclas {
  /** Lo que vale en este paso. */
  readonly ahora = new Map<number, number>();
  private llegan = new Map<number, number[]>();

  poner(id: number, b: number): void {
    const cola = this.llegan.get(id) ?? [];
    if (cola.length >= LARGO) cola.shift();
    cola.push(b);
    this.llegan.set(id, cola);
  }

  /** Olvida a los que ya no están. */
  dejar(ids: number[]): void {
    for (const m of [this.ahora, this.llegan]) for (const id of m.keys()) if (!ids.includes(id)) m.delete(id);
  }

  /** En un paso cada tecla cambia una sola vez: si se apretó y se soltó, lo segundo queda para el que sigue. */
  avanzar(): Map<number, number> {
    for (const [id, cola] of this.llegan) {
      const era = this.ahora.get(id) ?? 0;
      let b = era;
      while (cola.length && !((cola[0] ^ b) & (b ^ era))) b = cola.shift()!;
      this.ahora.set(id, b);
    }
    return this.ahora;
  }
}
