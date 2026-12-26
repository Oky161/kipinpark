// El nivel en chiquito, para elegirlo en la sala.
import { CINTAS, Mundo, Nivel, T, acostado, cuelga, jefeDe, rampasDe } from '../../../sim/mundo';
import { ladoDe } from '../../../sim/encastre';
import { conCuantos } from '../../../sim/fases';
import { oscuro, tono } from '../../tema';
import { SUELTOS, hex, pintarEn, tinte } from '../sprites';
import { G, Pintor, r } from './comun';
import { pintarCampana } from './campana';
import { pintarCelda, pintarPozo, pintarTablero } from './encastrar';
import { ARBOL, FONDO, HOJA, altoIslote, islotesDe, pintarIslote, pintarArbol, pintarBandera, pintarHoja, pintarLomas, pintarRampa, pintarTerreno } from './fondo';
import { TONO_GRAVEDAD, flechasGravedad, pintarGiro, pintarGravedad, pintarImpulsor, pintarVentilador } from './gravedad';
import { pintarAscensor, pintarBase, pintarSigno, pintarTapaDe, pintarTapaMedida, pintarVisor, pintarCajon, pintarCinta, pintarCompuerta, pintarHongo, pintarLosa, pintarMarco, PUNTO,
  pintarPasable, pintarPiso, pintarPlataforma, pintarPuente, pintarTapa, TAPA } from './mecanismos';
import { pintarBicho, pintarCano, pintarCanon, pintarDormido, pintarEmisor, pintarPlanta, pintarProhibido, zigzag } from './peligros';
import { pintarMuro, pintarOjo, pintarRodador } from './jefe';
import { pintarCara, pintarTragon } from './jefes-finales';
import { ladrilloDe, pintarGrieta, pintarLadrillo } from './pelotas';
import { RUEDAS, pintarCarro } from './vehiculo';

/** Las lomas, de día y de noche. */
const fondosMini = new Map<boolean, HTMLCanvasElement>();

/** Una parte del nivel, quieta, para elegirlo en la sala. */
export function pintarMiniatura(g: G, entero: Nivel, w: number, h: number): void {
  // En las colecciones, como queda con dos: si no, las letras que cambian según cuántos juegan cuentan como piezas.
  const n = entero.coleccion ? conCuantos(entero, 2) : entero;
  const { mapa } = n, cols = Math.ceil(w / T);
  // Desde abajo; si ahí hay solo tierra, un par de casillas por debajo de la última pieza.
  const ultima = mapa.reduce((t, f, y) => (/[^.#]/.test(f) ? y : t), 0), abajo = Math.min(mapa.length * T - h, ultima * T < mapa.length * T - h + T ? (ultima + 3) * T - h : Infinity);
  // El tramo con más piezas distintas y, a igualdad, el que las tiene más al medio.
  let mejor = 0, puntos = -99;
  for (let c = 0; c + cols <= mapa[0].length; c++) {
    const cosas = mapa.flatMap((f) => [...f.slice(c, c + cols)].flatMap((q, i) => ('.#'.includes(q) ? [] : [{ q, i }])));
    const medio = cosas.reduce((t, q) => t + q.i, 0) / (cosas.length || 1);
    const s = new Set(cosas.map((q) => q.q)).size * 10 - Math.abs(medio - cols / 2);
    if (s > puntos) { puntos = s; mejor = c; }
  }
  if (n.reglas?.encastre) mejor = (mapa[0].length - w / T) / 2;
  // El Tragón está contra un borde, lejos de sus piezas, y sin él no se entiende.
  if (jefeDe(n)?.aspecto === 'tragon') mejor = 0;
  // Si no se ve ni la mitad de las piezas de ese tramo, se sube hasta donde se ven más. El selector muestra los dos tercios de abajo.
  const ve = (y0: number) => new Set(mapa.flatMap((f, y) => (y * T >= y0 + h * 0.32 && (y + 1) * T <= y0 + h ? [...f.slice(mejor, mejor + cols)].filter((q) => !'.#'.includes(q)) : []))).size;
  let f0 = abajo;
  if (n.coleccion && ve(abajo) * 2 <= new Set(mapa.flatMap((f) => [...f.slice(mejor, mejor + cols)].filter((q) => !'.#'.includes(q)))).size) {
    for (let y = abajo - T; y >= 0; y -= T) if (ve(y) > ve(f0)) f0 = y;
  }
  let fondoMini = fondosMini.get(oscuro());
  if (!fondoMini) {
    fondosMini.set(oscuro(), fondoMini = document.createElement('canvas'));
    fondoMini.width = FONDO.w; fondoMini.height = FONDO.h;
    const l = fondoMini.getContext('2d')!;
    pintarLomas(l, false); pintarLomas(l, true);
  }
  r(g, tono().cielo, 0, 0, w, h);
  g.drawImage(fondoMini, -((mejor * 40) % 200), h - FONDO.h + 16);
  g.save(); g.translate(-mejor * T, -f0);
  const en = (p: Pintor, x: number, y: number, a: number, b: number, espejo = false, techo = false) => {
    g.save();
    g.translate(x + (espejo ? a : 0), y + (techo ? b : 0)); g.scale(espejo ? -1 : 1, techo ? -1 : 1);
    p(g, a, b);
    g.restore();
  };
  const suelto = (clave: string, x: number, y: number) => pintarEn(g, SUELTOS[clave], x, y);
  const mundo = new Mundo(n, [1, 2]);
  // Un tablero vacío no dice nada: se dejan caer unas piezas.
  if (n.reglas?.encastre) for (let i = 0; i < 1500; i++) mundo.paso(new Map([[1, i % 90 < 45 ? 0 : 1], [2, i % 70 < 40 ? 0 : 2]]));
  const f = mundo.foto();
  for (const q of islotesDe(n)) en(pintarIslote, q.c * T, q.f * T, q.w * T, altoIslote(q.w * T));
  mapa.forEach((fila, a) => { const b = fila.indexOf('G'); if (b >= 0) en(pintarArbol(false), b * T + ARBOL.x, (a - 1) * T + ARBOL.y, ARBOL.w, ARBOL.h);
    if (b >= 0 && f.total) for (const der of [false, true]) en(pintarHoja, b * T + ARBOL.x + HOJA.x + (der ? HOJA.w : 0), (a - 1) * T + ARBOL.y + HOJA.y, HOJA.w, HOJA.h, der);
  });
  for (const q of f.gravedades) {
    en(pintarGravedad(q.fuerza, true), q.x, q.y, q.w, q.h);
    g.globalAlpha = 0.6; flechasGravedad(q.w, q.h, q.fuerza, 12, (x, y) => r(g, hex(TONO_GRAVEDAD(q.fuerza)), q.x + x, q.y + y)); g.globalAlpha = 1;
  }
  pintarTerreno(g, mapa, 0, n.objetos);
  for (const q of rampasDe(n)) en(pintarRampa(q), q.x, q.y, q.w, q.h);
  for (const q of f.giros) en(pintarGiro(q.arriba), q.x, q.y, q.w, q.h);
  mapa.forEach((fila, a) => [...fila].forEach((c, b) => {
    const x = b * T, y = a * T, techo = (c in CINTAS || '^S_'.includes(c) || n.objetos[c]?.tipo === 'resorte') && cuelga(n, a, b);
    if (c in CINTAS) { en(pintarCinta, x, techo ? y + T - 7 : y, T, 7, false, techo); for (const k of [0, PUNTO.cada]) r(g, hex(PUNTO.color), x + k, techo ? y + T - 2 - PUNTO.lado : y + 2, PUNTO.lado, PUNTO.lado); }
    else if (c === '^') en((h) => pintarEn(h, SUELTOS.espina, 0, 0), x, techo ? y : y + 8, T, 8, false, techo);
    else if (c === 'S' || n.objetos[c]?.tipo === 'resorte') en(pintarHongo, x, techo ? y : y + 6, T, 10, false, techo);
    else if (c === '_') { en(pintarProhibido(), x, techo ? y : y + 10, T, 6, false, techo); suelto('calavera', x + 3, techo ? y + 8 : y); }
    else if (c === '=') en(pintarLosa, x, y, T, 8);
    else if (c === '-') en(pintarPasable, x, y, T, 8);
    else if (c === '!' && mapa[a + 1]?.[b] !== '!') en(pintarBandera(-1, 0), x, y - 6, T, 22);
  }));
  for (const v of f.vientos) if (v.dir === 'arriba') en(pintarVentilador(true, 0), v.x, v.y + v.h - 8, v.w, 8);
  for (const q of f.rayos) {
    const ac = acostado(q), largo = ac ? q.w : q.h;
    // Se dibuja parado; el acostado es el mismo, girado.
    g.save();
    if (ac) { g.translate(q.x, q.y + T); g.rotate(-Math.PI / 2); } else g.translate(q.x, q.y);
    zigzag(largo, 0, (i, d) => r(g, '#ff4d6d', 6 + d, i, 3, 2));
    en(pintarEmisor(true), 0, 0, 16, 7);
    g.translate(0, largo); g.scale(1, -1); en(pintarEmisor(true), 0, 0, 16, 7);
    g.restore();
  }
  for (const q of f.tamanos) en(pintarMarco(q.a), q.x, q.y, q.w, q.h);
  for (const q of f.puentes) {
    if (!q.sale) { en(pintarPuente(true), q.x, q.y, q.w, q.h); continue; }
    const largo = q.largo ?? 0;
    if (largo < q.w) en(pintarPuente(false), q.sale > 0 ? q.x + largo : q.x, q.y, q.w - largo, q.h);
    if (largo) en(pintarPlataforma, q.sale > 0 ? q.x : q.x + q.w - largo, q.y, largo, q.h);
  }
  for (const q of f.plataformas) en(pintarPlataforma, q.x, q.y, q.w, q.h);
  for (const q of f.ascensores) en(pintarAscensor(q.traba, false), q.x, q.y, q.w, q.h);
  for (const q of f.compuertas) en(pintarCompuerta, q.x, q.y, q.w, q.h);
  for (const q of f.bloques) en(pintarCajon(q.de ? q.de - 1 : -1, !q.de && q.pide > 1), q.x, q.y, q.w, q.h);
  for (const q of f.pisos) en(pintarPiso(false, !n.reglas?.sinVuelta), q.x, q.y, T, 6);
  for (const q of f.canones) en(pintarCanon(false), q.x, q.y, T, T, q.dir < 0);
  for (const q of f.botones) {
    en(pintarTapa(false, !!q.suma), q.x + 2, q.techo ? q.y : q.y - 2, q.w - 4, TAPA, false, q.techo);
    en(pintarBase(false, q.fijo && !q.suma), q.x - 1, q.techo ? q.y : q.y - 4, q.w + 2, 8, false, q.techo);
  }
  if (f.jefe) {
    const q = f.jefe, { aspecto, fases } = jefeDe(n)!, { boca } = fases[0];
    if (aspecto === 'doble') for (const i of [0, 1]) en(pintarCara('calmo', !i, false), q.x, q.y + i * q.h / 2, q.w, q.h / 2);
    else if (aspecto === 'tragon') en(pintarTragon('bravo', q.h - (boca!.alto + boca!.mide) * T, boca!.mide * T, 0.75), q.x, q.y, q.w, q.h, q.dir < 0);
    else en(aspecto === 'muro' ? pintarMuro('calmo') : pintarRodador('calmo'), q.x, q.y, q.w, q.h, q.dir > 0);
    if (aspecto === 'muro') for (const o of q.ojos) en(pintarOjo(false), q.x + 1, o.y, 22, o.h);
  }
  for (const q of f.bichos) if (q.clase) en((h) => pintarEn(h, SUELTOS[q.clase === 1 ? 'gomoso' : 'erizo'], 0, 0), q.x, q.y, 12, 10, q.dir < 0); else en(pintarBicho(0), q.x, q.y, 12, 10, q.dir < 0);
  for (const q of f.ladrillos) { const { color, apura } = ladrilloDe(n, q.x, q.y); en(pintarLadrillo(q.golpes, color, apura), q.x, q.y, T, T); }
  for (const q of f.grietas) en(pintarGrieta, q.x, q.y, T, T);
  for (const q of f.poderes) suelto(`poder-${q.da}`, q.x, q.y);
  if (f.vehiculo) {
    const v = f.vehiculo;
    en(pintarCarro, v.x, v.y, v.w, v.h);
    for (const [x, y] of RUEDAS) suelto('rueda', v.x + x, v.y + y);
  }
  if (f.encastre) {
    const e = f.encastre, LADO = ladoDe(e);
    if (e.bocas) en(pintarPozo, e.x, e.y, e.w * LADO, e.h * LADO); else en(pintarTablero, e.x - 4, e.y, e.w * LADO + 8, e.h * LADO + 4);
    [...e.fijas].forEach((c, i) => { if (c !== '0') en(pintarCelda(Number(c) - 1), e.x + (i % e.w) * LADO, e.y + Math.floor(i / e.w) * LADO, LADO, LADO); });
  }
  for (const q of f.dianas) { g.save(); g.translate(q.x, q.y); g.scale(q.w / 10, q.h / 10); suelto('diana', 0, 0); g.restore(); }
  for (const q of f.impulsores) en(pintarImpulsor, q.x, q.techo ? q.y : q.y - 5, q.w, 10, q.dir < 0, q.techo);
  for (const q of f.semillas) if (q.de) pintarEn(g, SUELTOS['semilla-propia'], q.x, q.y, tinte(q.de - 1)); else suelto('semilla', q.x, q.y);
  for (const q of f.relojes) suelto('reloj', q.x, q.y);
  for (const q of f.plantas ?? []) { en(pintarPlanta, q.x + q.w / 2 - 8, q.y, 16, q.h); en(pintarCano, q.x, q.y + q.h, q.w, T); }
  if (f.dormido) en(pintarDormido(0), f.dormido.x, f.dormido.y, f.dormido.w, f.dormido.h);
  for (const q of f.fantasmas) suelto('fantasma', q.x, q.y);
  for (const q of f.pelotas) suelto('pelota', q.x, q.y);
  for (const q of f.escudos) if (!q.de) suelto('escudo', q.x, q.y);
  for (const q of f.cronometros?.lista ?? []) { en(pintarTapaDe(q.de - 1), q.x + 2, q.y - 2, q.w - 4, TAPA); en(pintarBase(false, false), q.x - 1, q.y - 4, q.w + 2, 8); en(pintarVisor('#8496b5'), q.x + q.w / 2 - 19, q.y - 65, 38, 15); }
  for (const q of f.medidas ?? []) { en(pintarTapaMedida(q.s), q.x + 2, q.y - 2, q.w - 4, TAPA); en(pintarBase(false, false), q.x - 1, q.y - 4, q.w + 2, 8); en(pintarSigno(q.s), q.x + q.w / 2 - 5, q.y - 24, 10, 10); }
  if (!f.farol.oculto) suelto('farol', f.farol.x, f.farol.y);
  if (f.farol.campana) pintarCampana((x, y, w, h, color, alfa) => { g.globalAlpha = alfa; g.fillStyle = `#${color.toString(16).padStart(6, '0')}`; g.fillRect(f.farol.x + 5 + x, f.farol.y + 13 + y, w, h); g.globalAlpha = 1; });
  g.restore();
}
