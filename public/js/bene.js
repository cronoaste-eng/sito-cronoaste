(function(){
var b=document.getElementById('condividi');
if(b)b.addEventListener('click',function(){
  if(navigator.share){navigator.share({title:document.title,url:location.href}).catch(function(){});return}
  if(navigator.clipboard)navigator.clipboard.writeText(location.href).then(function(){b.textContent='Link copiato'});
});
// Quanto manca al termine delle offerte.
var m=document.getElementById('mancano');
if(m){var p=/(\d+)\/(\d+)\/(\d+)\s+(\d+):(\d+)/.exec(m.getAttribute('data-scade')||'');
  if(p){var t=new Date(+p[3],+p[2]-1,+p[1],+p[4],+p[5]),o=new Date(),g=Math.round((new Date(t.getFullYear(),t.getMonth(),t.getDate())-new Date(o.getFullYear(),o.getMonth(),o.getDate()))/86400000);
    m.textContent=t<o?'Termine scaduto':g===0?'Scade oggi':g===1?'Scade domani':'Mancano '+g+' giorni';if(g<=3)m.className+=' urgente';m.hidden=false}}
// Descrizione lunga: chiusa, si apre con "Leggi tutto".
var tx=document.getElementById('testo'),tu=document.getElementById('tutto');
if(tx&&tu&&tx.scrollHeight>220){tx.classList.add('chiuso');tu.hidden=false;
  tu.onclick=function(){var chiuso=tx.classList.toggle('chiuso');tu.textContent=chiuso?'Leggi tutto':'Mostra meno';tu.setAttribute('aria-expanded',!chiuso);if(chiuso)tx.parentNode.scrollIntoView()}}
// Telefono: barra in basso con prezzo e Partecipa quando i pulsanti sono fuori schermo.
var ba=document.getElementById('barra'),ta=document.querySelector('.tasti'),scaduto=m&&m.textContent==='Termine scaduto';
if(ba&&ta&&!scaduto){var barra=function(){var su=ta.getBoundingClientRect().bottom<120;
  if(ba.hidden===su){ba.hidden=!su;document.body.classList.toggle('con-barra',su)}};
  window.addEventListener('scroll',barra,{passive:true});window.addEventListener('resize',barra);barra()}
// Foto: frecce, contatore e scorrimento automatico.
var box=document.getElementById('foto');if(!box)return;
var g2=box.querySelector('.galleria'),img=g2.children,n=img.length,conta=document.getElementById('conta'),pa=document.getElementById('pausa');
if(n<2){['prima','dopo','pausa','conta'].forEach(function(i){var e=document.getElementById(i);if(e)e.hidden=true});return}
var i=0,fermo=false,sopra=false,visibile=true,attesa=0,PASSO=3500,calmo=window.matchMedia&&window.matchMedia('(prefers-reduced-motion:reduce)').matches;
function vai(k){i=(k+n)%n;img[i].loading='eager';g2.scrollTo({left:i*g2.clientWidth,behavior:calmo?'auto':'smooth'});conta.textContent=(i+1)+' / '+n}
function mano(d){attesa=Date.now()+10000;vai(i+d)}
document.getElementById('prima').onclick=function(){mano(-1)};
document.getElementById('dopo').onclick=function(){mano(1)};
var tm;g2.addEventListener('scroll',function(){clearTimeout(tm);tm=setTimeout(function(){i=Math.round(g2.scrollLeft/g2.clientWidth);conta.textContent=(i+1)+' / '+n},120)},{passive:true});
box.addEventListener('pointerenter',function(e){if(e.pointerType==='mouse')sopra=true});box.addEventListener('pointerleave',function(){sopra=false});
g2.addEventListener('touchstart',function(){attesa=Date.now()+10000},{passive:true});
pa.onclick=function(){fermo=!fermo;pa.classList.toggle('fermo',fermo);pa.setAttribute('aria-label',fermo?'Avvia lo scorrimento':'Ferma lo scorrimento')};
if(calmo){pa.hidden=true;return}
// Scorre solo mentre le foto sono sullo schermo (meno dati consumati sul telefono).
if(window.IntersectionObserver)new IntersectionObserver(function(v){visibile=v[0].isIntersecting},{threshold:.5}).observe(box);
setInterval(function(){if(!fermo&&!sopra&&visibile&&!document.hidden&&Date.now()>attesa)vai(i+1)},PASSO);
})();
