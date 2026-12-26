// Arma la foto: lo único que viaja por la red y lo único que mira el dibujo.
import { PARTES, PISO_AUSENTE, PISO_AVISO, T } from './constantes';
import { PISO_POZO } from './encastre';
import { cx } from './geometria';
import { Fino, fraccion, posado, quieta } from './sistemas/dibujo';
import { medidaFina } from './sistemas/medidas';
import { enJuego } from './sistemas/choques';
import { alcanceDe } from './sistemas/escudos';
import { campana } from './sistemas/farol';
import { quedan } from './sistemas/mecanismos';
import { asomo } from './sistemas/plantas';
import { topeEnergia } from './sistemas/ruido';
import { leToca, oculto, resta } from './sistemas/reglas';
import { firmeDe } from './sistemas/reaparecer';
import { fotoJefe } from './sistemas/jefe';
import { pisaCarro } from './sistemas/vehiculo';
import type { Mundo } from './mundo';
import type { Caja, Foto, Jugador, Vehiculo } from './tipos';

type Posado = ReturnType<typeof posado>;

export function sacarFoto(m: Mundo): Foto {
  const { duelo, tiempo = 0, energia } = m.reglas;
  const v = m.vehiculo, carro = v && posado(m, v);
  // Apoyado no hay fracción que valga: la que junta la gravedad lo haría temblar. Los de arriba van con la misma.
  const enCarro = v ? { x: v.restoX, y: pisaCarro(m, v) ? 0 : v.restoY } : quieta;
  // Con la fracción acumulada: la física va por píxeles enteros, el dibujo no.
  const finos = m.jugadores.map((j) => (j.dentro || j.muerto || j.en ? quieta : j.auto > 0 ? enCarro : fraccion(m, j)));
  const corre = (c: Caja) => m.corrido.get(c) ?? quieta;
  const luz = finos[m.jugadores.findIndex((j) => j.id === m.farol.de)] ?? quieta;
  return {
    tick: m.tick, fase: m.fase, abierto: m.abierto,
    farol: { ...m.farol, x: m.farol.x + luz.x, y: m.farol.y + luz.y, oculto: oculto(m), campana: campana(m) },
    vidrio: m.vidrio && !oculto(m) ? { x: m.vidrio.x + m.vidrio.w / 2, y: m.vidrio.y + m.vidrio.h } : null,
    js: m.jugadores.map((j, i) => fotoJugador(m, j, finos[i], carro)),
    bloques: m.bloques.map((b) => {
      const { x, y, w, h, pide, hay, de, empujan } = b, { baja, inclina } = posado(m, b), f = fraccion(m, b);
      return { x: x + f.x, y: y + baja + f.y, w, h, pide, hay, de, empujan, inclina };
    }),
    ascensores: m.ascensores.map((a) => {
      const { x, y, w, h, pide, hay, traba, trabado } = a;
      return { x, y: y + corre(a).y, w, h, pide, hay, traba, trabado };
    }),
    botones: m.botones.map(({ x, y, w, pide, hay, activo, fijo, queda, techo, suma }) =>
      ({ x, y, w, pide, hay, activo, fijo, techo, queda: Math.ceil(queda / 60), ...(suma ? { suma } : {}) })),
    compuertas: m.compuertas.map(({ x, y, w, h, abierta, canal }) => ({ x, y, w, h, abierta, queda: quedan(m, canal, PARTES) })),
    pisos: m.pisos.map(({ x, y, t }) => ({ x, y, e: t === 0 ? 0 : t < PISO_AVISO ? 1 : 2 + Math.min(1, (t - PISO_AVISO) / PISO_AUSENTE) })),
    puentes: m.puentes.map(({ x, y, w, h, firme, canal, huecos, sale, largo, prendido }) => ({ x, y, w, h, firme, queda: quedan(m, canal, PARTES), huecos: huecos.length ? [...huecos] : null, ...(sale ? { sale, largo } : {}), ...(prendido ? { solo: true } : {}) })),
    plataformas: m.plataformas.map((p) => ({ x: p.x + corre(p).x, y: p.y + corre(p).y, w: p.w, h: p.h })),
    canones: m.canones.map(({ x, y, dir, apagado }) => ({ x, y, dir, apagado })),
    tiros: m.tiros.map(({ id, x, y }) => ({ id, x, y })),
    bichos: m.bichos.map((b) => ({ id: b.id, x: b.x + corre(b).x, y: b.y, dir: b.dir, clase: b.clase })),
    brotes: m.reglas.mano ? m.brotes.map(({ de, dir, largo, trae }) => ({ de, dir, largo, trae })) : null,
    fantasmas: m.fantasmas.map(({ x, y, quieto }) => ({ x, y, quieto })),
    vientos: m.vientos.map(({ x, y, w, h, dir, activo, canal }) => ({ x, y, w, h, dir, activo, queda: quedan(m, canal, 8) || null })),
    gravedades: m.gravedades.map(({ x, y, w, h, fuerza, activo }) => ({ x, y, w, h, fuerza, activo })),
    impulsores: m.impulsores.map(({ x, y, w, h, vx, s }) => ({ x, y, w, h, dir: Math.sign(vx), techo: s < 0 })),
    giros: m.giros.map(({ x, y, w, h, arriba }) => ({ x, y, w, h, arriba })),
    poderes: m.poderes.map(({ x, y, da, de }) => ({ x, y, da, de })),
    grietas: m.grietas.map(({ x, y }) => ({ x, y })),
    vehiculo: v && fotoVehiculo(m, v, carro!, enCarro),
    rayos: m.rayos.map((r) => {
      const { x, y, w, h, e, desde } = r, alcance = alcanceDe(m, r);
      return { x, y, w, h, e, ...(alcance < Math.max(w, h) ? { alcance, desde: desde ?? 'der' } : {}) };
    }),
    tamanos: m.tamanos.map(({ x, y, w, h, a }) => ({ x, y, w, h, a })),
    escudos: m.escudos.filter((e) => !e.propio || enJuego(m.jugadores.find((j) => j.id === e.de)!)).map(({ x, y, de, arriba }) => ({ x, y, de, ...(arriba ? { arriba } : {}) })),
    ...(m.cronometros.length ? { cronometros: { lista: m.cronometros.map(({ x, y, w, de, t, frenado, mal }) => ({ x, y, w, de, t, frenado, mal })), estado: m.acertaron ? 2 : m.tachado ? 1 : 0 } } : {}),
    ...(m.medidas.length ? { medidas: m.medidas.map(({ x, y, w, s, de }) => ({ x, y, w, s, de })) } : {}),
    ...(m.dormido ? { dormido: { x: m.dormido.x, y: m.dormido.y, w: m.dormido.w, h: m.dormido.h, ruido: Math.round(m.dormido.ruido / m.dormido.aguanta * 100) / 100, e: m.dormido.despierto ? 2 : m.dormido.tarda ? 1 : 0 } } : {}),
    ...(m.plantas.length ? { plantas: m.plantas.map((p) => ({ x: p.x, y: p.y, w: p.w, h: p.h, sale: Math.round(asomo(p, m.tick) * 100) / 100 })) } : {}),
    pelotas: m.pelotas.map(({ x, y, de, toques }) => ({ x, y, de, toques })),
    dianas: m.dianas.map(({ x, y, w, h, activo, faltan }) => ({ x, y, w, h, activo, faltan })),
    ladrillos: m.ladrillos.map(({ x, y, golpes }) => ({ x, y, golpes })),
    pintadas: [...m.pintadas].map(([c, de]) => ({ c, de })),
    encastre: m.encastre && m.encastre.foto(m.ancho, m.reglas.encastre!.bocas ? PISO_POZO : m.alto - T, m.reglas.encastre!.meta ?? 0),
    jefe: m.jefe && fotoJefe(m, m.jefe),
    relojes: m.relojes.map(({ x, y }) => ({ x, y })),
    rocas: m.rocas.map(({ id, x, y, w, h }) => ({ id, x, y, w, h })),
    energia: energia ? Math.max(0, 1 - m.gasto / topeEnergia(m)) : -1,
    puntos: m.puntos, ganan: m.ganan,
    // En el duelo del reloj, lo que marcó cada uno se sabe al final.
    marcador: [...m.marcador].map(([id, p]) => ({ id, p: duelo === 'reloj' && m.fase !== 'fin' ? Math.min(p, 0) : p })),
    semillas: m.semillas.map(({ x, y, de }) => ({ x, y, de })),
    total: m.total,
    resta: !tiempo ? -1 : duelo === 'reloj' && m.tick > 180 && m.fase !== 'fin' ? -2 : Math.max(0, Math.ceil(resta(m))),
    senal: m.senal(), niebla: m.niebla(), camara: m.camara(), borde: m.borde || null,
    mandos: m.vehiculo ? m.jugadores.flatMap((j) => { const b = m.reparto.get(j.id)!; return j.auto > 0 ? [{ id: j.id, b, ya: m.teclas(j) & b }] : []; })
      : m.mandos.map((q) => ({ ...q })),
    ...(m.relevo ? { relevo: { de: m.mandos[m.relevo.de].id, quedan: m.relevo.quedan } } : {}),
  };
}

function fotoJugador(m: Mundo, j: Jugador, fino: Fino, carro: Posado | null): Foto['js'][number] {
  const { id, x, y, s, resbala, dir, piso, andando, dentro, posta, w, h, en, planea } = j;
  const fina = m.medidas.length ? medidaFina(j) : null;
  // Los sentados se inclinan con el vehículo.
  const hundido = j.auto > 0 ? carro!.baja + Math.round((cx(j) - cx(m.vehiculo!)) * carro!.inclina)
    : s > 0 && !dentro && !j.muerto ? posado(m, j).baja : 0;
  return {
    id, x: x + fino.x + (fina?.x ?? 0), y: (piso ? y + fino.y : y + Math.round(j.restoY * 100) / 100 - (j.crece ?? 0)) + hundido, s, resbala, dir, piso, andando, dentro,
    muerto: j.muerto > 0 || (j.auto > 0 && m.vehiculo!.muerto > 0), posta, ...(j.muerto > 0 && m.reglas.reaparecer === 'piso' ? { vuelve: firmeDe(m, j) } : {}), w: fina?.w ?? w, h: fina?.h ?? h, en, activo: leToca(m, j), lanzado: j.envion !== 0,
    auto: j.auto > 0, planea, queda: m.reglas.relojes ? Math.max(0, Math.ceil(j.queda / 60)) : -1,
  };
}

function fotoVehiculo(m: Mundo, v: Vehiculo, carro: Posado, fino: Fino): Foto['vehiculo'] {
  const { x, y, w, h, vx, muerto, partes } = v;
  return { x: x + fino.x, y: y + fino.y + carro.baja, inclina: carro.inclina, w, h, vx, muerto: muerto > 0, partes,
    faltan: m.jugadores.filter((j) => j.auto <= 0).length };
}
