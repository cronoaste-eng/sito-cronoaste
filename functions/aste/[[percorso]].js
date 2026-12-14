// BOZZA (14 dic): pagine /aste/<nome>/ per tribunale e per categoria.
// Legge lotti.json e data/beni/indice.json: nessuna modifica al repo dei dati.
import { MODELLO, TESTATA, PIE, INTESTAZIONI, VERSIONI } from '../_bene/modello.js';

const DATI = 'https://raw.githubusercontent.com/cronoaste-eng/crono-aste-lotti/main/data/';
const SITO = 'https://cronoaste.cloud';
const CDN = 'https://d3h8bn4njg0vla.cloudfront.net/';
const MINIMO = 10; // si mostrano i collegamenti solo alle pagine con almeno MINIMO beni

const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const euro = n => (typeof n === 'number' ? '€ ' + n.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.') : '—');
const senzaEmail = s => String(s || '').replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '').trim();
const slug = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const scade = l => l.termine_carta || l.termine_bonifico || l.termine || '';
function quando(t) { // "15/12/2026 13:00" -> millisecondi (ora italiana, approssimata a UTC+1)
  const m = /(\d\d)\/(\d\d)\/(\d{4})(?:\s+(\d\d):(\d\d))?/.exec(t);
  return m ? Date.UTC(+m[3], m[2] - 1, +m[1], (m[4] === undefined ? 24 : +m[4]) - 1, +(m[5] || 0)) : 0;
}

// Categorie: campo della piattaforma; se manca (beni piu' vecchi) si guarda l'inizio del titolo.
const RE_IMM = /^\s*(compendio immobil|terren|immobil|appartament|fabbricat|box\b|autorimess|garage|villa\b|capannon|quota.{0,80}(propriet|immobil|autorimess)|(piena )?propriet[^.]{0,40}(terren|immobil|fabbricat))/i;
const CATEGORIE = [
  { slug: 'immobili', nome: 'Immobili', frase: 'case, locali, capannoni e terreni',
    vale: l => String(l.genere).toUpperCase() === 'IMMOBILI' || (!l.genere && RE_IMM.test(l.titolo)) },
  { slug: 'veicoli', nome: 'Veicoli', frase: 'auto, furgoni, autocarri e moto',
    vale: l => l.categoria === 'AUTOVEICOLI E CICLI' || (!l.categoria && /^\s*(autocarro|autovettura|autoveicolo|furgone|motociclo|ciclomotore|rimorchio|fiat|iveco|nissan|ford|renault|piaggio)\b/i.test(l.titolo)) },
  { slug: 'arredi-elettrodomestici', nome: 'Arredi ed elettrodomestici', frase: 'mobili per casa e ufficio, attrezzature per locali ed elettrodomestici',
    vale: l => l.categoria === 'ARREDAMENTO ED ELETTRODOMESTICI' || (!l.categoria && /^\s*(n\.\s*\d+\s+)?(arred|scaffal|tavolo|lavello|cell[ae] frigo|condizionator)/i.test(l.titolo)) },
  { slug: 'macchinari-attrezzature', nome: 'Macchinari e attrezzature', frase: 'macchine, utensili, mezzi di movimentazione e materie prime',
    vale: l => l.categoria === 'MACCHINARI, UTENSILI, MATERIE PRIME' || (!l.categoria && /^\s*(n\.\s*\d+\s+)?(muletto|transpallet|stoccatore|confezionatrice|lavapavimenti|pesa |benna)/i.test(l.titolo)) }
];

async function leggi(context, nome) {
  const r = await fetch((context.env.DATI || DATI) + nome, { cf: { cacheTtl: 600, cacheEverything: true } });
  if (!r.ok) throw new Error(nome + ' ' + r.status);
  return r.json();
}

const aperti = dati => (dati.lotti || []).filter(l => l.stato === 'attiva' && /^\d{5,10}$/.test(l.id) && quando(scade(l)) > Date.now());
export async function pagineVive(context) {
  return gruppi(aperti(await leggi(context, 'lotti.json'))).filter(g => g.beni.length >= MINIMO).map(g => ({ via: '/aste/' + g.slug + '/' }));
}

// Questi hanno sempre la loro pagina (sono i pulsanti fissi di Beni in vendita), anche senza beni aperti.
const FISSI = ['Catania', 'Siracusa', 'Paola', 'Cosenza', 'Catanzaro'];

// Gruppi disponibili con i beni ancora aperti.
function gruppi(lotti) {
  const trib = [...new Set(FISSI.concat(lotti.map(l => l.tribunale).filter(Boolean)))].map(t => ({
    slug: 'tribunale-di-' + slug(t), nome: 'Tribunale di ' + t, breve: t, tipo: 'trib',
    h1: 'Aste del Tribunale di ' + t, beni: lotti.filter(l => l.tribunale === t) }));
  const cat = CATEGORIE.map(c => ({ slug: c.slug, nome: c.nome, breve: c.nome, tipo: 'cat', frase: c.frase,
    h1: c.nome + ' all’asta', beni: lotti.filter(c.vale) }));
  return trib.concat(cat);
}

const scheda = (l, via) => {
  const min = l.prezzo_minimo != null;
  const foto = String(l.foto || '').startsWith(CDN) ? `<img src="${E(l.foto)}" alt="" loading="lazy">` : '';
  return `<a class="ca-card" href="${E(via)}"><div class="ca-ph">${foto}${l.tribunale ? `<span class="ca-tag">Trib. ${E(l.tribunale)}</span>` : ''}</div>
<div class="ca-b"><div class="ca-meta">${l.procedura ? `Proc. n. ${E(l.procedura)}` : ''}${l.lotto ? ` · ${E(l.lotto)}` : ''}</div>
<h3 class="ca-t">${E(senzaEmail(l.titolo))}</h3><div class="ca-d"><span>Offerte entro: ${E(scade(l))}</span></div>
<div class="ca-p"><span>${min ? 'Offerta minima' : 'Prezzo base'}</span><b class="ca-pv">${euro(min ? l.prezzo_minimo : l.prezzo)}</b></div></div></a>`;
};

function corpo(g, tutti, vie) {
  const n = g.beni.length;
  const quanti = n === 1 ? '1 bene' : n + ' beni';
  const intro = !n
    ? 'In questo momento non ci sono beni con il termine per partecipare ancora aperto. Guarda le altre aste qui sotto o tutti i <a href="/beni-in-vendita/">beni in vendita</a>.'
    : g.tipo === 'trib'
    ? `${quanti} in vendita nelle procedure del Tribunale di ${E(g.breve)}. Prima le vendite in scadenza.`
    : `${quanti} in vendita: ${E(g.frase)}. Prima le vendite in scadenza.`;
  const altri = tipo => tutti.filter(x => x.tipo === tipo && x.slug !== g.slug && x.beni.length >= MINIMO)
    .sort((a, b) => b.beni.length - a.beni.length)
    .map(x => `<a href="/aste/${x.slug}/">${E(x.breve)} <small>${x.beni.length}</small></a>`).join('');
  const lista = g.beni.slice().sort((a, b) => quando(scade(a)) - quando(scade(b)))
    .map(l => scheda(l, vie[l.id] || '/beni/' + l.id)).join('');
  return `<div class="contenitore elenco">
<nav class="briciole" aria-label="Percorso"><a href="/beni-in-vendita/">Beni in vendita</a> &rsaquo; <span>${E(g.nome)}</span></nav>
<h1>${E(g.h1)}</h1>
<p class="intro">${intro}</p>
${n ? `<div id="ca-beni"><div class="ca-grid">${lista}</div></div>` : ''}
<section class="scorri"><h2>Per tribunale</h2><p class="pillole">${altri('trib')}</p>
<h2>Per categoria</h2><p class="pillole">${altri('cat')}</p></section>
<section class="riquadro centro"><h2>Prima volta a un’asta?</h2><p>Per i beni gestiti da noi l’assistenza è gratuita.</p>
<p><a class="btn vuoto" href="/come-partecipare/">Come partecipare</a> <a class="btn vuoto" href="/assistenza/">Chiedi assistenza</a></p></section>
</div>`;
}

export async function onRequestGet(context) {
  const parti = [].concat(context.params.percorso || []);
  const qui = new URL(context.request.url);
  const nonTrovata = () => context.env.ASSETS.fetch(new URL('/404.html', qui))
    .then(r => new Response(r.body, { status: 404, headers: r.headers }));
  if (parti.length !== 1 || !/^[a-z0-9-]+$/.test(parti[0])) return nonTrovata();
  let dati, indice;
  try { [dati, indice] = await Promise.all([leggi(context, 'lotti.json'), leggi(context, 'beni/indice.json')]); }
  catch (e) { return new Response('Elenco non disponibile, riprova tra poco.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }); }
  const lotti = aperti(dati);
  const tutti = gruppi(lotti);
  const g = tutti.find(x => x.slug === parti[0]);
  if (!g) return nonTrovata();
  if (!qui.pathname.endsWith('/')) return Response.redirect(new URL(qui.pathname + '/' + qui.search, qui).href, 301);
  const vie = {};
  for (const v of indice) { const m = /-(\d{5,10})\/$/.exec(v.via); if (m && /^\/beni\/[a-z0-9-]+\/$/.test(v.via)) vie[m[1]] = v.via; }

  const url = SITO + '/aste/' + g.slug + '/';
  const titolo = `${g.h1} - Crono Aste`;
  const descr = `${g.beni.length || 'Nessun'} ${g.beni.length ? 'beni' : 'bene'} in vendita all’asta${g.tipo === 'trib' ? ' del Tribunale di ' + g.breve : ': ' + g.frase}. Foto, prezzi e scadenze delle offerte.`;
  const valori = {
    titolo: E(titolo), descrizione: E(descr), url: E(url),
    testata: TESTATA.replace(/\{\{a_(\w+)\}\}/g, (m, k) => (k === 'beni' ? ' aria-current="page"' : '')),
    css: `<link rel="stylesheet" href="/css/beni.css?v=${VERSIONI.beni}"><link rel="stylesheet" href="/css/elenco.css?v=${VERSIONI.elenco}">`,
    js: '', corpo: corpo(g, tutti, vie), pie: PIE
  };
  const html = MODELLO.replace(/\{\{(\w+)\}\}/g, (m, k) => (k in valori ? valori[k] : m));
  const h = new Headers(INTESTAZIONI);
  h.set('Content-Type', 'text/html; charset=utf-8');
  h.set('Cache-Control', 'public, max-age=600');
  if (!g.beni.length) h.set('X-Robots-Tag', 'noindex'); // pagina vuota: non va su Google finche' non tornano beni
  return new Response(html, { headers: h });
}
