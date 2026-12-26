// Lista de niveles, progreso y novedades.
import assert from 'assert';
import { NOVEDADES } from '../../game/src/cliente/novedades';
import { asignar } from '../../game/src/cliente/asignacion';
import { abierto, siguiente } from '../../game/src/cliente/progreso';
import { VERSION_PUBLICA } from '../../game/src/red/version';
import { escalar, Muestra, MUESTRAS, Mundo, Nivel, T } from '../../game/src/sim/mundo';
import { mini } from '../escenas';
import { enOrden, niveles, prueba } from '../marco';

prueba('cantidades relativas', () => {
  assert.deepStrictEqual([escalar('todos', 5), escalar('mitad', 5), escalar(4, 2)], [5, 3, 2]);
});
prueba('los mundos tienen cada nivel una sola vez y los modos van al final', () => {
  const lista: Nivel[] = enOrden();
  assert.deepStrictEqual(lista.map((n) => `${n.id}.json`).sort(), niveles.map((n) => n.id).sort());
  assert(lista.every((n) => n.mundo));
  assert(!lista.slice(lista.findIndex((n) => n.modo)).some((n) => !n.modo));
});
prueba('el primero de cada mundo está abierto y los demás se abren de a uno', () => {
  const lista = [{ id: 'a', mundo: '1' }, { id: 'b', mundo: '1' }, { id: 'c', mundo: '2' }, { id: 'd', mundo: '2' }, { id: 'e', mundo: '2' },
    { id: 'x', mundo: 'Duelos', modo: 'duelo' as const }, { id: 'y', mundo: 'Duelos', modo: 'duelo' as const }];
  const abiertos = (...g: string[]) => lista.filter((_, i) => abierto(lista, i, new Set(g))).map((n) => n.id).join('');
  assert.strictEqual(abiertos(), 'acxy');
  assert.strictEqual(abiertos('a'), 'abcxy');
  assert.strictEqual(abiertos('b'), 'abcxy', 'terminar un mundo no abre nada más en el otro');
  // Ganado como invitado en la sala de otro: se abre ese y el que sigue.
  assert.strictEqual(abiertos('d'), 'acdexy');
  assert.strictEqual(siguiente(lista, new Set()), 0);
  assert.strictEqual(siguiente(lista, new Set(['a'])), 1);
  assert.strictEqual(siguiente(lista, new Set(['a', 'b'])), 2);
  assert.strictEqual(siguiente(lista, new Set(['a', 'b', 'c', 'd', 'e'])), 0);
  // Después de ganar en otro mundo se sigue desde ahí; si no queda nada adelante, vuelve al primero que falta.
  assert.strictEqual(siguiente(lista, new Set(['c']), 2), 3);
  assert.strictEqual(siguiente(lista, new Set(['e']), 4), 0);
});
prueba('con el orden de verdad hay un nivel abierto por mundo y se llega a todos', () => {
  const lista = enOrden(), campana = lista.filter((n) => !n.modo && !n.piloto), g = new Set<string>();
  assert.deepStrictEqual(campana.filter((_, i) => abierto(lista, i, g)).map((n) => n.mundo), [...new Set(campana.map((n) => n.mundo))]);
  for (let i = 0; i < campana.length; i++) { assert.strictEqual(siguiente(lista, g), i); g.add(lista[i].id); }
});
prueba('los pilotos están siempre abiertos y no cuentan para la campaña', () => {
  const lista = enOrden(), pilotos = lista.filter((n) => n.piloto);
  assert(pilotos.every((n) => !n.modo && abierto(lista, lista.indexOf(n), new Set())));
  // Con toda la campaña ganada no manda a un piloto.
  assert.strictEqual(siguiente(lista, new Set(lista.filter((n) => !n.modo && !n.piloto).map((n) => n.id))), 0);
  return `(${pilotos.length})`;
});
prueba('las teclas guardadas de antes se conservan y Acción toma una libre', () => {
  const viejas = { izquierda: 'ArrowLeft', derecha: 'ArrowRight', saltar: 'ArrowUp' };
  assert.deepStrictEqual(asignar({}), { izquierda: 'KeyA', derecha: 'KeyD', saltar: 'KeyW', accion: 'KeyE', bajar: 'KeyS', rueda: 'Tab' });
  assert.deepStrictEqual(asignar(viejas), { ...viejas, accion: 'KeyE', bajar: 'KeyS', rueda: 'Tab' });
  assert.deepStrictEqual(asignar({ ...viejas, saltar: 'KeyE' }), { ...viejas, saltar: 'KeyE', accion: 'KeyQ', bajar: 'KeyS', rueda: 'Tab' });
  assert.deepStrictEqual(asignar({ ...viejas, saltar: 'KeyE', izquierda: 'KeyQ' }), { ...viejas, saltar: 'KeyE', izquierda: 'KeyQ', accion: 'KeyF', bajar: 'KeyS', rueda: 'Tab' });
  // La que se unió con saltar ya no se guarda.
  assert.deepStrictEqual(asignar({ ...viejas, entrar: 'KeyW' }), { ...viejas, accion: 'KeyE', bajar: 'KeyS', rueda: 'Tab' });
  assert.strictEqual(asignar({ ...viejas, accion: 'KeyP' }).accion, 'KeyP');
  for (const mal of [null, 'x', 3, [], { saltar: 5 }]) assert.deepStrictEqual(asignar(mal), asignar({}));
});
prueba('novedades sin saltear versiones', () => {
  const partes = NOVEDADES.map(({ v }) => v.split('.').map(Number));
  assert.deepStrictEqual(partes[partes.length - 1], [1, 0, 0]);
  partes.slice(0, -1).forEach(([a, x, y], i) => {
    const [pa, px, py] = partes[i + 1];
    assert(a === pa && (y ? x === px && y === py + 1 : x === px + 1), `${NOVEDADES[i + 1].v} -> ${NOVEDADES[i].v}`);
  });
  // Mientras se trabaja, la de arriba puede ser la que todavía no se publicó.
  assert(NOVEDADES.slice(0, 2).some(({ v }) => v === VERSION_PUBLICA), `falta la ${VERSION_PUBLICA}`);
  assert(NOVEDADES.every(({ cambios }) => cambios.length));
});
/** Dónde se reconoce cada mecánica en un nivel: un símbolo del mapa, una pieza o una regla. */
const SE_VE: Partial<Record<Muestra, (n: any, piezas: any[]) => boolean>> = {
  resorte: (n) => /S/.test(n.mapa.join('')), 'piso-fragil': (n) => /~/.test(n.mapa.join('')), espinas: (n) => /\^/.test(n.mapa.join('')),
  gomoso: (n) => /\$/.test(n.mapa.join('')), erizo: (n) => /&/.test(n.mapa.join('')), fantasma: (n) => /\?/.test(n.mapa.join('')),
  escudo: (n) => /\)/.test(n.mapa.join('')), pelota: (n) => /\(/.test(n.mapa.join('')), prohibido: (n) => /_/.test(n.mapa.join('')),
  bicho: (n) => /%/.test(n.mapa.join('')), semillas: (n) => /\*/.test(n.mapa.join('')),
  boton: (_n, p) => p.some((o) => o.tipo === 'boton'), caja: (_n, p) => p.some((o) => o.tipo === 'bloque'),
  ascensor: (_n, p) => p.some((o) => o.tipo === 'ascensor'), puente: (_n, p) => p.some((o) => o.tipo === 'puente'),
  'puente-tiempo': (_n, p) => p.some((o) => o.tipo === 'puente' && p.some((b) => b.tipo === 'boton' && b.modo === 'tiempo' && b.canal === o.canal)), banderin: (n) => /!/.test(n.mapa.join('')),
  plataforma: (_n, p) => p.some((o) => o.tipo === 'plataforma'), viento: (_n, p) => p.some((o) => o.tipo === 'viento'),
  tamanos: (_n, p) => p.some((o) => o.tipo === 'tamano'), impulsor: (_n, p) => p.some((o) => o.tipo === 'impulsor'),
  'caja-color': (_n, p) => p.some((o) => o.tipo === 'bloque' && o.dueno), carro: (_n, p) => p.some((o) => o.tipo === 'vehiculo'),
  iman: (_n, p) => p.some((o) => o.tipo === 'poder' && o.da === 'techo'), giro: (_n, p) => p.some((o) => o.tipo === 'giro'),
  botas: (_n, p) => p.some((o) => o.tipo === 'poder' && o.da === 'salto'), liviana: (n) => n.reglas?.gravedad > 0 && n.reglas.gravedad < 1,
  cuerda: (n) => !!n.reglas?.cuerda, energia: (n) => !!n.reglas?.energia, turnos: (n) => !!n.reglas?.turnos, semaforo: (n) => !!n.reglas?.semaforo,
};
prueba('cada mecánica se explica con un dibujo en el primer nivel que la usa', () => {
  const campana = enOrden().filter((n) => !n.modo), faltan: string[] = [];
  const muestra = (n: Nivel, q: string) => Object.values(n.objetos ?? {}).some((o: any) => o.tipo === 'cartel' && o.muestra === q);
  for (const q of MUESTRAS) if (!campana.some((n) => muestra(n, q))) faltan.push(`${q}: en ninguno`);
  for (const [q, usa] of Object.entries(SE_VE)) {
    const n = campana.find((x) => usa!(x, Object.values(x.objetos ?? {})));
    if (!n || !muestra(n, q)) faltan.push(`${q}: ${n?.id}`);
  }
  assert.deepStrictEqual(faltan, []);
});
prueba('ningún cartel enseña algo que su nivel no usa', () => {
  const sobran = enOrden().flatMap((n) => Object.values(n.objetos ?? {}).filter((o: any) => o.tipo === 'cartel' && o.muestra && SE_VE[o.muestra as Muestra]?.(n, Object.values(n.objetos)) === false).map((o: any) => `${n.id}: ${o.muestra}`));
  assert.deepStrictEqual(sobran, []);
});
/** Más corto que esto, volver a empezar no cuesta nada. */
const LARGO = 90;
prueba('los banderines están solo en niveles largos, y ni antes del primer obstáculo ni después del último', () => {
  const mal: string[] = [];
  for (const n of enOrden().filter((q) => !q.modo && q.mapa.some((f) => f.includes('!')))) {
    const ancho = n.mapa[0].length, alto = n.mapa.length, liso = (a: number, b: number) => {
      // Todo piso parejo, sin nada en el medio.
      for (let c = a; c < b; c++) if (!n.mapa.some((f, y) => y + 1 < alto && n.mapa[y + 1][c] === '#' && '.!PLG'.includes(f[c])) || n.mapa.some((f) => /[\^%?~<>_A-Za-z]/.test(f[c].replace(/[PLG]/, '')))) return false;
      return true;
    };
    // En uno de varios pisos se recorre más que el ancho. Los de "Clásicos" llevan los del original.
    if (!n.id.startsWith('clasico-') && ancho * (alto > 20 ? 2 : 1) < LARGO) mal.push(`${n.id}: mide ${ancho}`);
    n.mapa.forEach((f) => [...f].forEach((c, k) => { if (c === '!' && (liso(0, k) || liso(k, ancho))) mal.push(`${n.id}: no hace falta el de la columna ${k}`); }));
  }
  assert.deepStrictEqual(mal, []);
});
/** Lo que enseña un cartel: con la misma tecla, agarrar no es lo mismo que darse vuelta. */
const ensena = ({ objetos, mapa, reglas: r }: Nivel, o: any): string[] => {
  if (o.muestra) return [o.muestra];
  if (o.tecla === 'saltar') return [r?.vuelo ? 'aletear' : 'saltar'];
  if (o.tecla === 'bajar') return [Object.values(objetos).some((q) => q.tipo === 'poder') && !mapa.some((f) => f.includes('-')) ? 'soltar' : 'bajar'];
  return o.tecla === 'accion' ? [...(r?.mano || !r?.girar ? ['agarrar'] : []), ...(r?.girar ? [`girar ${r.girar}`] : [])] : [o.tecla];
};
prueba('cada cosa se explica una sola vez en toda la campaña', () => {
  const vistas = new Set<string>(), repetidas: string[] = [];
  for (const n of enOrden().filter((q) => !q.modo)) for (const o of Object.values(n.objetos)) {
    if (o.tipo !== 'cartel') continue;
    const que = ensena(n, o);
    if (que.every((q) => vistas.has(q))) repetidas.push(`${n.id}: ${que}`);
    que.forEach((q) => vistas.add(q));
  }
  assert.deepStrictEqual(repetidas, []);
});
prueba('la lámpara va al medio de una plataforma chica, también si mide una cantidad par', () => {
  const medio = (mapa: string[]) => new Mundo(mini(mapa), [1]).farol.x + 5;
  assert.strictEqual(medio(['..........G.', '....L.......', '............', 'P..----.....', '############']), 5 * T);
  assert.strictEqual(medio(['..........G.', '....L.......', '............', 'P..---......', '############']), 4.5 * T);
  assert.strictEqual(medio(['..........G.', 'P...L.......', '############']), 4.5 * T);
});
