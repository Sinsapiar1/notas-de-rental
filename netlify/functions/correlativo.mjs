// Correlativo compartido de las notas de rental.
// GET: lista de números usados. POST {n}: reserva un número (409 si ya está usado). DELETE {n}: libera uno de las últimas 24 horas.
import { getStore } from '@netlify/blobs';

const ORIGINS = ['https://sinsapiar1.github.io'];
const SEED = [{ n: '01451', d: '2026-12-22', h: '', t: 0 }, { n: '01450', d: '2026-12-22', h: '', t: 0 }];
const DAY = 864e5, JUMP = 200, CACHE = 'fechas';

const stamp = t => {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(t).map(x => [x.type, x.value]));
  return { d: `${p.year}-${p.month}-${p.day}`, h: `${p.hour}:${p.minute}` };
};

const sort = l => l.sort((a, b) => b.n.localeCompare(a.n));

// Hay una entrada por número. Las fechas se copian a una sola entrada para no leerlas una por una cada vez.
async function read(store) {
  const { blobs } = await store.list({ prefix: 'n/' });
  const cache = blobs.length ? (await store.get(CACHE, { type: 'json' })) ?? {} : {};
  const miss = blobs.map(b => b.key.slice(2)).filter(n => !cache[n]);
  if (miss.length) {
    const v = await Promise.all(miss.map(n => store.get('n/' + n, { type: 'json' })));
    miss.forEach((n, i) => { if (v[i]) cache[n] = v[i]; });
    await store.setJSON(CACHE, cache);
  }
  return sort([...SEED, ...blobs.map(b => b.key.slice(2)).filter(n => cache[n]).map(n => ({ n, ...cache[n] }))]);
}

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
  const reply = async (status, extra = {}) => send(status, { ...extra, list: await read(store), now: Date.now() });
  if (req.method === 'GET') return reply(200);
  if (SEED.some(x => x.n === n)) return req.method === 'POST' ? reply(409, { error: 'usado' }) : reply(403, { error: 'antiguo' });

  if (req.method === 'POST') {
    const list = await read(store);
    if (Math.abs(+n - Math.max(...list.map(x => +x.n))) > JUMP) return reply(422, { error: 'lejos' });
    const t = Date.now(), v = { ...stamp(t), t };
    // onlyIfNew: si dos computadoras piden el mismo número a la vez, solo una lo consigue.
    const r = await store.setJSON('n/' + n, v, { onlyIfNew: true });
    if (!r.modified) return reply(409, { error: 'usado' });
    return send(201, { list: sort([{ n, ...v }, ...(await read(store)).filter(x => x.n !== n)]), now: Date.now() });
  }
  const old = await store.get('n/' + n, { type: 'json' });
  if (old && Date.now() - old.t > DAY) return reply(403, { error: 'antiguo' });
  const c = await store.get(CACHE, { type: 'json' });
  if (c?.[n]) { delete c[n]; await store.setJSON(CACHE, c); }
  await store.delete('n/' + n);
  return send(200, { list: (await read(store)).filter(x => x.n !== n), now: Date.now() });
};

export const config = { path: '/api/correlativo' };
