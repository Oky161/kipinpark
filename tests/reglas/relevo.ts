// El relevo del modo túnel, con conexiones de verdad.
import assert from 'assert';
import http from 'http';
import { LIMITES, montarRelevo, WebSocket } from '../../game/servidor/relevo';

export async function probarRelevo(): Promise<void> {
  const s = http.createServer();
  const wss = montarRelevo(s);
  await new Promise<void>((r) => s.listen(0, '127.0.0.1', r));
  const puerto = (s.address() as any).port;
  const abrir = (q: string, origin = `http://127.0.0.1:${puerto}`) => {
    const ws = new WebSocket(`ws://127.0.0.1:${puerto}/sala?${q}`, { origin });
    const cola: any[] = [], esperan: ((m: any) => void)[] = [];
    ws.on('message', (d) => { const m = JSON.parse(d.toString()); const f = esperan.shift(); if (f) f(m); else cola.push(m); });
    ws.on('error', () => {});
    const fin = new Promise<string>((r) => ws.on('close', (_c, motivo) => r(motivo.toString())));
    const proximo = () => new Promise<any>((r) => { if (cola.length) r(cola.shift()); else esperan.push(r); });
    return { ws, proximo, fin, mandar: (o: unknown) => ws.send(JSON.stringify(o)) };
  };
  try {
    const host = abrir('crear=1');
    const { codigo } = await host.proximo();
    assert(/^[A-Z2-9]{6}$/.test(codigo));
    const g = abrir(`entrar=${codigo}`);
    assert.deepStrictEqual(await host.proximo(), { n: 1, abre: true });
    g.mandar({ t: 'hola' });
    assert.deepStrictEqual(await host.proximo(), { n: 1, m: { t: 'hola' } });
    host.mandar({ n: 1, m: { t: 'vivo' } });
    assert.deepStrictEqual(await g.proximo(), { t: 'vivo' });
    for (let i = 0; i <= LIMITES.mensajesInvitado; i++) g.mandar({ t: 'vivo' });
    assert.strictEqual(await g.fin, 'Demasiados mensajes.');
    assert.strictEqual(await abrir('crear=1', 'http://otra.pagina').fin, '');
    for (let i = 0; i < LIMITES.fallosPorMinuto; i++) assert.strictEqual(await abrir('entrar=AAAAAA').fin, 'No existe una sala con ese código.');
    assert.strictEqual(await abrir(`entrar=${codigo}`).fin, 'Demasiados intentos. Esperá un minuto.');
  } finally {
    wss.clients.forEach((c) => c.terminate());
    wss.close(); s.close();
  }
}
