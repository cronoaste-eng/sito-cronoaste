// Pagina di un bene: /beni/<nome>-<id>/  (una sola funzione per tutti i beni).
// Legge il piccolo file <id>.json scritto da raccogli.py e compone la pagina.
import { MODELLO, TESTATA, PIE, INTESTAZIONI, VERSIONI } from '../_bene/modello.js';

const DATI = 'https://raw.githubusercontent.com/cronoaste-eng/crono-aste-lotti/main/data/beni/';
const SITO = 'https://cronoaste.cloud';
const CDN = 'https://d3h8bn4njg0vla.cloudfront.net/';
const PIATTAFORMA = 'https://cronoaste.fallcoaste.it/';

const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const euro = n => (typeof n === 'number' ? '€ ' + n.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.') : '—');
const sicuro = (u, host) => (typeof u === 'string' && u.startsWith(host) ? u : '');
const riempi = (s, v) => s.replace(/\{\{(\w+)\}\}/g, (m, k) => (k in v ? v[k] : m));

async function leggi(context, nome) {
  // In prova (DATI_BENI = "/_bozza/beni/") i file stanno accanto al sito.
  const base = context.env.DATI_BENI || DATI;
  const r = base.startsWith('/')
    ? await context.env.ASSETS.fetch(new URL(base + nome, context.request.url))
    : await fetch(base + nome, { cf: { cacheTtl: 300, cacheEverything: true } });
  return r.ok ? r.json().catch(() => null) : null;
}

// Tipo di procedura in breve, partendo dalla dicitura della piattaforma.
function rito(t) {
  const x = String(t || '');
  const noti = [[/liquidazione giudiziale/i, 'Liquidazione giudiziale'], [/controllata/i, 'Liquidazione controllata'],
    [/coatta/i, 'Liquidazione coatta amministrativa'], [/fallimento/i, 'Fallimento'], [/penale/i, 'Procedimento penale'],
    [/immobiliar/i, 'Esecuzione immobiliare'], [/mobiliar/i, 'Esecuzione mobiliare'], [/volontaria/i, 'Volontaria giurisdizione'],
    [/concorsual/i, 'Procedura concorsuale']];
  const trovato = noti.find(n => n[0].test(x));
  return trovato ? trovato[1] : x;
}
const lotto = l => { const x = String(l || '').replace(/^lotto\s+/i, ''); return x.charAt(0).toUpperCase() + x.slice(1); };

const slugTrib = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function corpo(s) {
  const url = SITO + s.via;
  const piattaforma = sicuro(s.url, PIATTAFORMA) || PIATTAFORMA;
  const foto = (s.foto || []).filter(f => sicuro(f, CDN));
  const galleria = foto.map((f, i) => `<img src="${E(f)}" alt="${E(s.titolo)} - foto ${i + 1}" ${i ? 'loading="lazy"' : 'fetchpriority="high"'}>`).join('');
  const righe = l => l.filter(d => d[1]).map(d => `<div><dt>${E(d[0])}</dt><dd>${E(d[1])}</dd></div>`).join('');
  const procedura = righe([['Tribunale', s.tribunale], ['Tipo di procedura', rito(s.rito)], ['Numero procedura', s.procedura], ['Lotto', lotto(s.lotto)]]);
  const dati = righe([['Visita entro', s.sopralluogo], ['Prezzo base', s.prezzo_base ? euro(s.prezzo_base) : ''], ['Rilancio minimo', s.rilancio],
    ['Vendita', s.tipo]]);
  const docs = (s.documenti || []).filter(d => sicuro(d[1], CDN)).map(d =>
    `<li><a href="${E(d[1])}" target="_blank" rel="noopener nofollow"><span class="pdf" aria-hidden="true">PDF</span><span><b>${E(d[0])}</b><small>${E(d[2])}</small></span><i aria-hidden="true">Apri</i></a></li>`).join('');
  const testo = String(s.testo || '').split('\n').map(x => x.trim()).filter(Boolean).map(x => `<p>${E(x)}</p>`).join('');
  const simili = (s.simili || []).map(x =>
    `<li><a href="${E(x.via)}">${sicuro(x.foto, CDN) ? `<img src="${E(x.foto)}" alt="" loading="lazy">` : '<span class="vuota"></span>'}<span><b>${E(x.titolo)}</b><strong>${euro(x.prezzo)}</strong><small>${x.tribunale ? `Trib. ${E(x.tribunale)} · ` : ''}scade il ${E(String(x.scade).slice(0, 5))}</small></span></a></li>`).join('');
  const condividi = 'https://wa.me/?text=' + encodeURIComponent(s.titolo + ' ' + url);
  return `<div class="contenitore bene">
<nav class="briciole" aria-label="Percorso"><a href="/beni-in-vendita/">Beni in vendita</a> ${s.tribunale ? `&rsaquo; <a href="/aste/tribunale-di-${slugTrib(s.tribunale)}/">Tribunale di ${E(s.tribunale)}</a>` : ''}</nav>
<h1>${E(s.titolo)}</h1>
<div class="foto" id="foto">
<div class="galleria" tabindex="0" aria-label="Foto del bene">${galleria}</div>
<button type="button" class="freccia sx" id="prima" aria-label="Foto precedente">&#8249;</button>
<button type="button" class="freccia dx" id="dopo" aria-label="Foto successiva">&#8250;</button>
<button type="button" class="pausa" id="pausa" aria-label="Ferma lo scorrimento"><svg class="i-pausa" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg><svg class="i-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg></button>
<span class="conta" id="conta">1 / ${foto.length}</span>
</div>
<div class="riquadro offerta">
<div class="cifra"><p class="etichetta">${E(s.prezzo_nome)}</p><p class="prezzo">${euro(s.prezzo)}</p>
<p class="mancano" id="mancano" data-scade="${E(s.scade)}" hidden></p></div>
<dl class="chiave"><div><dt>Offerte entro</dt><dd>${E(s.scade)}</dd></div><div><dt>Inizio asta</dt><dd>${E(s.inizio)}</dd></div><div><dt>Cauzione</dt><dd>${E(s.cauzione) || 'vedi avviso'}</dd></div></dl>
<div class="tasti"><a class="btn pieno" href="${E(piattaforma)}" target="_blank" rel="noopener">Partecipa sulla piattaforma</a>
<div class="azioni-bene"><button type="button" class="btn vuoto" id="condividi">Condividi</button><a class="btn vuoto" href="${E(condividi)}" target="_blank" rel="noopener">WhatsApp</a></div></div>
</div>
${docs ? `<section><h2>Documenti</h2><ul class="documenti">${docs}</ul></section>` : ''}
<section><h2>Dati della procedura</h2><dl class="dati">${procedura}</dl></section>
<section><h2>Dati della vendita</h2><dl class="dati">${dati}</dl></section>
${testo ? `<section><h2>Descrizione</h2><div class="testo" id="testo">${testo}</div>
<button type="button" class="tutto" id="tutto" aria-controls="testo" aria-expanded="false" hidden>Leggi tutto</button>
<p class="avvertenza">Fa fede l'avviso di vendita. I beni sono venduti nello stato di fatto e di diritto in cui si trovano.</p></section>` : ''}
<section class="riquadro"><h2>Prima volta a un'asta?</h2><p>Per i beni gestiti da noi l'assistenza è gratuita.</p>
<div class="azioni-bene"><a class="btn vuoto" href="/come-partecipare/">Come partecipare</a><a class="btn vuoto" href="/assistenza/">Chiedi assistenza</a></div></section>
${simili ? `<section><h2>Vendite simili</h2><ul class="simili">${simili}</ul></section>` : ''}
<div class="barra-asta" id="barra" hidden><p><small>${E(s.prezzo_nome)}</small><b>${euro(s.prezzo)}</b></p>
<a class="btn pieno" href="${E(piattaforma)}" target="_blank" rel="noopener">Partecipa</a></div>
</div>`;
}

// Vendita non piu' aperta: niente foto, testo o documenti, solo dove andare.
const chiusa = s => `<div class="contenitore bene">
<nav class="briciole" aria-label="Percorso"><a href="/beni-in-vendita/">Beni in vendita</a> ${s.tribunale ? `&rsaquo; <span>Tribunale di ${E(s.tribunale)}</span>` : ''}</nav>
<h1>Questa vendita non è più aperta</h1>
<p>Il bene che cercavi non riceve più offerte.</p>
<section><div class="azioni-bene"><a class="btn pieno" href="/beni-in-vendita/">Vedi i beni in vendita</a></div></section>
</div>`;

function pagina(s, stato) {
  const testata = TESTATA.replace(/\{\{a_(\w+)\}\}/g, (m, k) => (k === 'beni' ? ' aria-current="page"' : ''));
  const titolo = s.chiusa ? 'Vendita non più aperta - Crono Aste' : `${s.titolo_breve} - Asta${s.tribunale ? ' Trib. ' + s.tribunale : ''}`;
  const descr = s.chiusa ? 'Questa vendita non è più aperta.' : `${s.prezzo_nome} ${euro(s.prezzo)}, offerte entro ${s.scade}.${s.tribunale ? ` Tribunale di ${s.tribunale}.` : ''} Foto, documenti e dati della vendita.`;
  let html = riempi(MODELLO, {
    titolo: E(titolo), descrizione: E(descr), url: E(SITO + s.via), testata,
    css: `<link rel="stylesheet" href="/css/bene.css?v=${VERSIONI.css}">`,
    js: `<script src="/js/bene.js?v=${VERSIONI.js}" defer></script>`,
    corpo: s.chiusa ? chiusa(s) : corpo(s), pie: PIE
  });
  const foto = !s.chiusa && sicuro((s.foto || [])[0], CDN);
  // Apre subito il collegamento alle foto: sul telefono la prima compare prima.
  html = html.replace('<link rel="stylesheet"', () => '<link rel="preconnect" href="' + CDN.slice(0, -1) + '"><link rel="stylesheet"');
  if (foto) html = html.replace(/<meta property="og:image" content="[^"]*">/, () => `<meta property="og:image" content="${E(foto)}">`)
    .replace(/<meta property="og:image:(width|height)" content="\d+">/g, '');
  // Le regole di sicurezza di _headers non valgono per le funzioni: si ripetono qui.
  const h = new Headers(INTESTAZIONI);
  h.set('Content-Type', 'text/html; charset=utf-8');
  h.set('Cache-Control', 'public, max-age=300');
  if (s.chiusa) h.set('X-Robots-Tag', 'noindex');
  return new Response(html, { status: stato || 200, headers: h });
}

export async function onRequestGet(context) {
  const parti = [].concat(context.params.percorso || []);
  const m = parti.length === 1 && /(?:^|-)(\d{5,10})$/.exec(parti[0]);
  const s = m && await leggi(context, m[1] + '.json');
  if (!s) return context.env.ASSETS.fetch(new URL('/404.html', context.request.url))
    .then(r => new Response(r.body, { status: 404, headers: r.headers }));
  const qui = new URL(context.request.url);
  if (qui.pathname !== s.via) return Response.redirect(new URL(s.via + qui.search, qui).href, 301);
  return pagina(s);
}
