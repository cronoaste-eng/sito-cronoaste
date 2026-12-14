// /sitemap-beni.xml: l'elenco delle pagine dei beni aperti, per Google.
import { pagineVive } from './aste/[[percorso]].js';

const DATI = 'https://raw.githubusercontent.com/cronoaste-eng/crono-aste-lotti/main/data/beni/';

export async function onRequestGet(context) {
  const base = context.env.DATI_BENI || DATI;
  const r = base.startsWith('/')
    ? await context.env.ASSETS.fetch(new URL(base + 'indice.json', context.request.url))
    : await fetch(base + 'indice.json', { cf: { cacheTtl: 900, cacheEverything: true } });
  if (!r.ok) return new Response('non disponibile', { status: 503 });
  const voci = (await r.json()).filter(v => /^\/beni\/[a-z0-9-]+\/$/.test(v.via));
  // Se lotti.json non risponde, la sitemap esce lo stesso, senza le pagine /aste/.
  const aste = await pagineVive(context).catch(() => []);
  return new Response('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + aste.concat(voci).map(v => `<url><loc>https://cronoaste.cloud${v.via}</loc></url>\n`).join('') + '</urlset>\n',
    { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=900' } });
}
