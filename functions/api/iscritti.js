// GET /api/iscritti (header X-Chiave-Iscritti = secret CHIAVE_ISCRITTI): restituisce SOLO il numero degli iscritti
// attivi alla lista Brevo del bollettino (esclusi i bloccati). Nessuna email, nessun nome. Serve al Gestionale.
// Brevo viene interrogato al massimo una volta all'ora (cache); se Brevo non risponde non si inventa mai un numero: errore 502.
import { json } from '../_lib/util.js';

const uguali = (a, b) => { a = String(a || ''); b = String(b || ''); if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; };
const NO = { 'cache-control': 'no-store', 'x-robots-tag': 'noindex' };

async function contaDaBrevo(env) {
  const chiave = env.BREVO_CONTATTI_LETTURA; // chiave Brevo separata, con il solo permesso di leggere i contatti (BREVO_API_KEY_2 e' solo per le email)
  const lista = String(env.BREVO_LIST_ID || '3').replace(/\D/g, '') || '3';
  let n = 0;
  for (let off = 0, pag = 0; pag < 40; off += 500, pag++) {
    const r = await fetch('https://api.brevo.com/v3/contacts/lists/' + lista + '/contacts?limit=500&offset=' + off, { headers: { 'api-key': chiave, accept: 'application/json' } });
    if (!r.ok) throw new Error('brevo ' + r.status + ' ' + (await r.text()).slice(0, 160));
    const c = (await r.json()).contacts;
    if (!Array.isArray(c)) throw new Error('brevo risposta');
    n += c.filter(x => !x.emailBlacklisted).length;
    if (c.length < 500) return n;
  }
  throw new Error('lista troppo lunga');
}

export async function onRequestGet(ctx) {
  try { return await gestisci(ctx); } catch (e) { return json({ ok: false, msg: 'errore interno', dbg: String(e && e.message || e).slice(0, 200) }, 503, NO); }
}

async function gestisci({ request, env }) {
  if (!env.CHIAVE_ISCRITTI || !env.BREVO_CONTATTI_LETTURA) return json({ ok: false }, 503, NO);
  if (!uguali(request.headers.get('x-chiave-iscritti'), env.CHIAVE_ISCRITTI)) return json({ ok: false }, 401, NO);
  const cache = caches.default, chiaveCache = new Request('https://cache.interna/iscritti');
  const salvato = await cache.match(chiaveCache);
  if (salvato) return new Response(salvato.body, { status: 200, headers: Object.assign({ 'content-type': 'application/json; charset=utf-8' }, NO) });
  let n;
  try { n = await contaDaBrevo(env); } catch (e) { return json({ ok: false, msg: 'Brevo non risponde', dbg: String(e && e.message || e).slice(0, 120) }, 503, NO); }
  if (!(n > 0)) return json({ ok: false, msg: 'conteggio non valido' }, 503, NO); // mai 0 inventato
  const corpo = JSON.stringify({ ok: true, aggiornato: new Date().toISOString().slice(0, 19) + 'Z', iscritti: n });
  await cache.put(chiaveCache, new Response(corpo, { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'max-age=3600' } }));
  return new Response(corpo, { status: 200, headers: Object.assign({ 'content-type': 'application/json; charset=utf-8' }, NO) });
}
