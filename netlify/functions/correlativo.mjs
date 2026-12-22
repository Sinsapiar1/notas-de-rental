// Correlativo compartido de las notas de rental.
// GET: lista de números usados. POST {n}: reserva un número (409 si ya está usado). DELETE {n}: libera uno de las últimas 24 horas.
import { getStore } from '@netlify/blobs';

const ORIGINS = ['https://sinsapiar1.github.io'];
const SEED = [{ n: '01451', d: '2026-12-22', h: '', t: 0 }, { n: '01450', d: '2026-12-22', h: '', t: 0 }];
const DAY = 864e5, JUMP = 200, KEY = 'lista';

const stamp = t => {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(t).map(x => [x.type, x.value]));
  return { d: `${p.year}-${p.month}-${p.day}`, h: `${p.hour}:${p.minute}` };
};

export default async req => {
  const o = req.headers.get('origin');
  const headers = { 'cache-control': 'no-store', vary: 'Origin', ...(ORIGINS.includes(o) ? { 'access-control-allow-origin': o, 'access-control-allow-methods': 'GET,POST,DELETE', 'access-control-allow-headers': 'content-type' } : {}) };
  const send = (status, body) => new Response(JSON.stringify(body), { status, headers: { ...headers, 'content-type': 'application/json' } });
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (!['GET', 'POST', 'DELETE'].includes(req.method)) return send(405, { error: 'metodo' });

  const store = getStore({ name: 'correlativo', consistency: 'strong' });
  let n;
  if (req.method !== 'GET') {
    try { n = (await req.json()).n; } catch { /* se valida abajo */ }
    if (typeof n !== 'string' || !/^\d{5}$/.test(n)) return send(400, { error: 'numero' });
  }
  // Escribe solo si nadie cambió la lista entre la lectura y la escritura; si no, relee y reintenta.
  for (let i = 0; i < 8; i++) {
    const cur = await store.getWithMetadata(KEY, { type: 'json' });
    const list = cur?.data ?? SEED;
    if (req.method === 'GET') return send(200, { list, now: Date.now() });
    const old = list.find(x => x.n === n);
    let next;
    if (req.method === 'POST') {
      if (old) return send(409, { error: 'usado', list, now: Date.now() });
      if (list.length && Math.abs(+n - Math.max(...list.map(x => +x.n))) > JUMP) return send(422, { error: 'lejos', list, now: Date.now() });
      const t = Date.now();
      next = [...list, { n, ...stamp(t), t }];
    } else {
      if (!old) return send(200, { list, now: Date.now() });
      if (Date.now() - old.t > DAY) return send(403, { error: 'antiguo', list, now: Date.now() });
      next = list.filter(x => x.n !== n);
    }
    next.sort((a, b) => b.n.localeCompare(a.n));
    const r = await store.setJSON(KEY, next, cur ? { onlyIfMatch: cur.etag } : { onlyIfNew: true });
    if (r.modified) return send(req.method === 'POST' ? 201 : 200, { list: next, now: Date.now() });
  }
  return send(503, { error: 'ocupado' });
};

export const config = { path: '/api/correlativo' };
