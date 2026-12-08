/**
 * Bruma's trip totals inbox (D-116, T-358).
 *
 * POST /report  takes one TripTotals object (app/src/souvenir/tripTotals.ts),
 *               checks it has exactly the promised keys, and stores it with the
 *               day it arrived. It never stores the sender's address or headers.
 * GET  /        the lead's page of averages, behind a password (STATS_KEY).
 *
 * ⚠ The key list below is the privacy policy's promise, a second time. A body
 * with any other key is refused, so a later app cannot send more by accident.
 */

const KEYS = ['app', 'byCategory', 'days', 'litKm', 'month', 'stamps', 'v'];
const CATEGORIES = ['beach', 'landmark', 'levada', 'viewpoint', 'village'];
const MAX_BODY = 1024;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/report' && request.method === 'POST') return report(request, env);
    if (url.pathname === '/' && request.method === 'GET') return stats(request, env);
    return new Response('Not found', { status: 404 });
  },
};

function isCount(value, max) {
  return Number.isInteger(value) && value >= 0 && value <= max;
}

/** The body, or null if it is anything but the promised shape. */
export function validate(body) {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) return null;
  if (JSON.stringify(Object.keys(body).sort()) !== JSON.stringify(KEYS)) return null;
  const c = body.byCategory;
  if (c === null || typeof c !== 'object' || JSON.stringify(Object.keys(c).sort()) !== JSON.stringify(CATEGORIES)) return null;
  if (!CATEGORIES.every((k) => isCount(c[k], 500))) return null;
  if (!isCount(body.v, 100) || !isCount(body.days, 400) || !isCount(body.stamps, 500)) return null;
  if (typeof body.litKm !== 'number' || !(body.litKm >= 0 && body.litKm <= 20000)) return null;
  if (typeof body.month !== 'string' || !/^20\d\d-(0[1-9]|1[0-2])$/.test(body.month)) return null;
  if (typeof body.app !== 'string' || !/^[0-9A-Za-z.\-]{1,20}$/.test(body.app)) return null;
  if (CATEGORIES.reduce((sum, k) => sum + c[k], 0) !== body.stamps) return null;
  return {
    v: body.v, app: body.app, month: body.month, days: body.days,
    litKm: body.litKm, stamps: body.stamps,
    byCategory: Object.fromEntries(CATEGORIES.map((k) => [k, c[k]])),
  };
}

async function report(request, env) {
  const text = await request.text();
  if (text.length > MAX_BODY) return new Response(null, { status: 413 });
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    return new Response(null, { status: 400 });
  }
  const totals = validate(parsed);
  if (totals === null) return new Response(null, { status: 400 });
  const day = new Date().toISOString().slice(0, 10);
  await env.DB.prepare('INSERT INTO report (received_day, body) VALUES (?, ?)').bind(day, JSON.stringify(totals)).run();
  return new Response(null, { status: 204 });
}

function authorised(request, env) {
  if (!env.STATS_KEY) return false;
  const header = request.headers.get('Authorization') ?? '';
  if (!header.startsWith('Basic ')) return false;
  let decoded = '';
  try {
    decoded = atob(header.slice(6));
  } catch {
    return false;
  }
  const password = decoded.slice(decoded.indexOf(':') + 1);
  return password === env.STATS_KEY;
}

const average = (rows, pick) => (rows.length === 0 ? 0 : rows.reduce((s, r) => s + pick(r), 0) / rows.length);
const median = (values) => {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};
const fmt = (n) => n.toLocaleString('pt-PT', { maximumFractionDigits: 1 });
const escape = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);

async function stats(request, env) {
  if (!authorised(request, env)) {
    return new Response('Password needed', { status: 401, headers: { 'WWW-Authenticate': 'Basic realm="Bruma stats"' } });
  }
  const { results } = await env.DB.prepare('SELECT received_day, body FROM report').all();
  const rows = results.map((r) => JSON.parse(r.body));
  const n = rows.length;
  const tally = (pick) => {
    const counts = new Map();
    for (const r of rows) counts.set(pick(r), (counts.get(pick(r)) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => String(b[0]).localeCompare(String(a[0])));
  };
  const line = (label, value) => `<tr><th>${escape(label)}</th><td>${value}</td></tr>`;
  const html = `<!doctype html><html lang="pt"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Bruma: números</title>
<style>body{font:16px/1.5 system-ui,sans-serif;margin:24px auto;max-width:640px;padding:0 16px;color:#222;background:#faf7f0}
h1{font-size:22px}h2{font-size:17px;margin-top:28px}table{border-collapse:collapse;width:100%}
th,td{text-align:left;padding:6px 8px;border-bottom:1px solid #e4dccb}td{text-align:right}.note{color:#666;font-size:14px}</style></head><body>
<h1>Números partilhados</h1>
<p class="note">Só conta quem tocou em Partilhar, por isso as médias puxam para cima. Viagens: <b>${n}</b>.</p>
<h2>Por viagem</h2><table>
${line('Viagens partilhadas', n)}
${line('Estrada acesa, média', `${fmt(average(rows, (r) => r.litKm))} km`)}
${line('Estrada acesa, mediana', `${fmt(median(rows.map((r) => r.litKm)))} km`)}
${line('Carimbos, média', fmt(average(rows, (r) => r.stamps)))}
${line('Carimbos, mediana', fmt(median(rows.map((r) => r.stamps))))}
${line('Dias registados, média', fmt(average(rows, (r) => r.days)))}
${line('Viagens com pelo menos um carimbo', `${fmt(n === 0 ? 0 : (100 * rows.filter((r) => r.stamps > 0).length) / n)}%`)}
</table>
<h2>Carimbos por tipo, média por viagem</h2><table>
${CATEGORIES.map((k) => line(k, fmt(average(rows, (r) => r.byCategory[k])))).join('\n')}
</table>
<h2>Por mês em que a viagem acabou</h2><table>
${tally((r) => r.month).map(([k, v]) => line(k, v)).join('\n')}
</table>
<h2>Versão da aplicação</h2><table>
${tally((r) => r.app).map(([k, v]) => line(k, v)).join('\n')}
</table></body></html>`;
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
}
