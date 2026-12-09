// /api/iscritti: numero degli iscritti alla lista Brevo del bollettino, PRIVATO (Gestionale).
//  GET  (header X-Chiave-Iscritti = secret CHIAVE_ISCRITTI): {ok, aggiornato, iscritti}. Mai email o nomi.
//  POST (stessa chiave, corpo {"iscritti": N}): lo manda il workflow "Notifica nuovi iscritti" su GitHub, che legge Brevo
//       (il sito non ha una chiave Brevo con accesso ai contatti). N deve essere un intero > 0: lo zero non si salva mai.
import { json, corpo } from '../_lib/util.js';

const uguali = (a, b) => { a = String(a || ''); b = String(b || ''); if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; };
const NO = { 'cache-control': 'no-store', 'x-robots-tag': 'noindex' };
const iso = s => new Date(s * 1000).toISOString().slice(0, 19) + 'Z';

function controlla({ request, env }) {
  if (!env.DB || !env.CHIAVE_ISCRITTI) return json({ ok: false }, 503, NO);
  if (!uguali(request.headers.get('x-chiave-iscritti'), env.CHIAVE_ISCRITTI)) return json({ ok: false }, 401, NO);
  return null;
}

export async function onRequestGet(ctx) {
  const no = controlla(ctx); if (no) return no;
  const r = await ctx.env.DB.prepare("SELECT valore, aggiornato FROM numeri WHERE chiave = 'iscritti'").first();
  if (!r) return json({ ok: false, msg: 'ancora nessun dato' }, 503, NO);
  return json({ ok: true, aggiornato: iso(r.aggiornato), iscritti: r.valore }, 200, NO);
}

export async function onRequestPost(ctx) {
  const no = controlla(ctx); if (no) return no;
  const c = await corpo(ctx.request);
  const n = c && c.iscritti;
  if (!Number.isInteger(n) || n < 1 || n > 1000000) return json({ ok: false, msg: 'numero non valido' }, 400, NO);
  await ctx.env.DB.prepare("INSERT INTO numeri (chiave, valore, aggiornato) VALUES ('iscritti', ?, ?) ON CONFLICT(chiave) DO UPDATE SET valore = excluded.valore, aggiornato = excluded.aggiornato")
    .bind(n, Math.floor(Date.now() / 1000)).run();
  return json({ ok: true }, 200, NO);
}
