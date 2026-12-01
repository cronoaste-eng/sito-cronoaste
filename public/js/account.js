/* Account (accesso con link via email) e sincronizzazione dei beni salvati. Cookie di sessione HttpOnly gestito dal server. */
(function(){
var CH='ca_pref',FL='ca_acc',sync=false,timer=null;
function ls(k){try{return localStorage.getItem(k)}catch(e){return null}}
function lsSet(k,v){try{localStorage.setItem(k,v)}catch(e){}}
function lsDel(k){try{localStorage.removeItem(k)}catch(e){}}
function locali(){try{var a=JSON.parse(ls(CH)||'[]');return Array.isArray(a)?a:[]}catch(e){return []}}
function email(){try{var o=JSON.parse(ls(FL)||'null');return o&&typeof o.e==='string'?o.e:''}catch(e){return ''}}
function api(m,u,b){var o={method:m,headers:{},credentials:'same-origin'};if(b!==undefined){o.headers['content-type']='application/json';o.body=JSON.stringify(b)}
  return fetch(u,o).then(function(r){return r.json().catch(function(){return {ok:false}}).then(function(j){j._st=r.status;return j})})}
function menu(){
  var a=document.getElementById('menu-acc'),sub=document.getElementById('acc-sub');if(!a)return;
  var e=email();
  if(e){a.textContent=e.length>22?e.slice(0,20)+'…':e;a.setAttribute('href','#');a.setAttribute('role','button');a.setAttribute('aria-haspopup','true');a.setAttribute('aria-expanded','false');a.setAttribute('title',e)}
  else{a.textContent='Registrati / Accedi';a.setAttribute('href','/accedi/');a.removeAttribute('role');a.removeAttribute('aria-haspopup');a.removeAttribute('aria-expanded');a.removeAttribute('title');if(sub)sub.hidden=true}
}
function chiudiAcc(){var a=document.getElementById('menu-acc'),sub=document.getElementById('acc-sub');if(sub)sub.hidden=true;if(a&&a.getAttribute('aria-haspopup'))a.setAttribute('aria-expanded','false')}
(function(){var a=document.getElementById('menu-acc'),sub=document.getElementById('acc-sub');if(!a||!sub)return;
  a.addEventListener('click',function(e){if(!email())return;e.preventDefault();e.stopPropagation();var o=sub.hidden;sub.hidden=!o;a.setAttribute('aria-expanded',o?'true':'false')});
  document.addEventListener('click',function(e){if(!e.target.closest('#menu-acc-li'))chiudiAcc()});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'){chiudiAcc();a.focus()}});
  var mb=document.getElementById('acc-beni');if(mb)mb.addEventListener('click',function(){chiudiAcc();
    var h=document.getElementById('hamb'),m=document.getElementById('menu');if(h&&m&&m.classList.contains('aperto'))h.click();
    var pb=document.getElementById('barra-pref');if(pb)setTimeout(function(){pb.click()},0)});
})();
function uscitaLocale(){lsDel(FL);lsDel(CH);menu();window.dispatchEvent(new Event('ca-pref'))}
function esci(){return api('POST','/api/esci',{}).then(function(){uscitaLocale()})}
function scriviLocale(items){sync=true;lsSet(CH,JSON.stringify(items.slice(0,50)));window.dispatchEvent(new Event('ca-pref'));sync=false}
function salvaCloud(){if(!email())return;api('PUT','/api/preferiti',{items:locali()}).then(function(j){if(j._st===401)uscitaLocale()})}
window.addEventListener('ca-pref',function(){if(sync||!email())return;clearTimeout(timer);timer=setTimeout(salvaCloud,600)});
var bt=document.getElementById('menu-esci-bt');if(bt)bt.addEventListener('click',function(){esci().then(function(){location.href='/'})});
menu();
// A ogni pagina: se risulta collegato, l'elenco in cloud e' quello valido
var inPagina=!!document.getElementById('acc-conferma');
if(email()&&!inPagina)api('GET','/api/preferiti').then(function(j){
  if(j._st===401){uscitaLocale();return}
  if(j.ok&&Array.isArray(j.items)&&JSON.stringify(j.items)!==JSON.stringify(locali()))scriviLocale(j.items)});
// ---- pagina /accedi/
var f=document.getElementById('acc-form');
if(f){
  var t0=f.querySelector('[name=t0]');t0.value=Date.now();
  var es=f.querySelector('.esito'),sb=f.querySelector('button[type=submit]');
  // Suggerimento per gli errori di battitura nel dominio (30 nov: link mandati a aicloud.com e aicoud.com, mai arrivati)
  var DOM=['gmail.com','icloud.com','me.com','mac.com','hotmail.com','hotmail.it','outlook.com','outlook.it','live.com','live.it','msn.com','yahoo.com','yahoo.it','ymail.com','libero.it','virgilio.it','alice.it','tim.it','tin.it','tiscali.it','fastwebnet.it','email.it','inwind.it','iol.it','gmx.com','gmx.it','mail.com','aruba.it','pec.it','legalmail.it','protonmail.com','proton.me','googlemail.com'];
  function dist(a,b){var m=a.length,n=b.length,d=[],i,j;for(i=0;i<=m;i++){d[i]=[i]}for(j=1;j<=n;j++)d[0][j]=j;
    for(i=1;i<=m;i++)for(j=1;j<=n;j++){d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));
      if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1)}return d[m][n]}
  function proposta(em){var k=em.lastIndexOf('@');if(k<1)return '';var u=em.slice(0,k),dm=em.slice(k+1).toLowerCase();
    if(!dm||DOM.indexOf(dm)>=0)return '';var nome=dm.split('.')[0];
    for(var q=0;q<DOM.length;q++)if(DOM[q].split('.')[0]===nome)return u+'@'+DOM[q]; // gmail.it -> gmail.com
    var best='',bd=3;
    for(var i=0;i<DOM.length;i++){var x=dist(dm,DOM[i]);if(x<bd){bd=x;best=DOM[i]}}
    if(!best||bd>(dm.length<7?1:2))return '';return u+'@'+best}
  var sg=document.createElement('p');sg.className='acc-sugg';sg.hidden=true;sg.setAttribute('role','status');
  f.email.parentNode.insertAdjacentElement('afterend',sg);
  function controllaEmail(){var em=f.email.value.trim(),p=proposta(em);if(!p){sg.hidden=true;sg.textContent='';return}
    sg.textContent='Forse intendevi ';var b=document.createElement('button');b.type='button';b.textContent=p;
    b.addEventListener('click',function(){f.email.value=p;sg.hidden=true;f.email.focus()});
    sg.appendChild(b);sg.appendChild(document.createTextNode('?'));sg.hidden=false}
  f.email.addEventListener('blur',controllaEmail);
  f.email.addEventListener('input',function(){if(!sg.hidden)controllaEmail()});
  f.addEventListener('submit',function(e){e.preventDefault();
    var em=f.email.value.trim();
    if(!em){es.className='esito ko';es.textContent='Scrivi la tua email.';return}
    if(!f.consenso.checked){es.className='esito ko';es.textContent='Conferma di aver letto l\'informativa privacy.';return}
    es.className='esito';es.textContent='Invio in corso...';sb.disabled=true;
    var tkn=f.querySelector('[name=cf-turnstile-response]');
    api('POST','/api/accedi',{email:em,consenso:true,promemoria:!!(f.promemoria&&f.promemoria.checked),t0:t0.value,sito_web:f.sito_web.value,turnstile:tkn?tkn.value:''}).then(function(j){
      try{if(window.turnstile)window.turnstile.reset()}catch(x){}
      es.className='esito '+(j.ok?'ok':'ko');es.textContent=j.msg||(j.ok?'Fatto.':'Errore.');sb.disabled=false;
      if(j.ok){f.reset();t0.value=Date.now()}
    }).catch(function(){es.className='esito ko';es.textContent='Connessione non riuscita. Riprova.';sb.disabled=false})});
  // Accesso con Google: il pulsante compare solo se il servizio e' attivo; si naviga con un normale collegamento (nessuno script di Google).
  var gb=document.getElementById('acc-google-box'),ga=document.getElementById('acc-google'),ge=document.getElementById('acc-google-esito');
  if(gb&&ga)api('GET','/api/google?stato=1').then(function(j){if(j.ok)gb.hidden=false}).catch(function(){});
  if(ga)ga.addEventListener('click',function(e){
    if(!f.consenso.checked){e.preventDefault();ge.className='esito ko';ge.textContent='Spunta prima la presa visione dell\'informativa privacy.';return}
    ga.setAttribute('href','/api/google'+(f.promemoria&&f.promemoria.checked?'?p=1':''))});
  var p=new URLSearchParams(location.search),tk=p.get('t'),g=p.get('g');
  if(g==='err'){try{history.replaceState(null,'','/accedi/')}catch(x){}es.className='esito ko';es.textContent='Accesso con Google non riuscito. Riprova oppure usa il link via email.'}
  if(g==='ok'){try{history.replaceState(null,'','/accedi/')}catch(x){}
    api('GET','/api/preferiti').then(function(j){
      if(!j.ok){es.className='esito ko';es.textContent='Accesso non riuscito. Riprova.';return}
      lsSet(FL,JSON.stringify({e:j.email}));menu();
      var ids={},uni=[];(j.items||[]).concat(locali()).forEach(function(x){if(x&&x.id&&!ids[x.id]){ids[x.id]=1;uni.push(x)}});
      scriviLocale(uni);
      return api('PUT','/api/preferiti',{items:uni}).then(function(){
        document.getElementById('acc-form-box').hidden=true;document.getElementById('acc-ok').hidden=false;
        document.getElementById('acc-ok-txt').textContent='Accesso effettuato come '+j.email+'. '+(uni.length?'Beni salvati nel tuo account: '+uni.length+'.':'Tocca il cuore sui beni per salvarli nel tuo account.')})
    }).catch(function(){es.className='esito ko';es.textContent='Connessione non riuscita. Riprova.'})}
  if(tk&&/^[0-9a-f]{64}$/.test(tk)){
    try{history.replaceState(null,'','/accedi/')}catch(x){}
    document.getElementById('acc-form-box').hidden=true;document.getElementById('acc-conferma').hidden=false;
    var cb=document.getElementById('acc-conferma-bt'),ce=document.getElementById('acc-conferma-esito');
    cb.addEventListener('click',function(){cb.disabled=true;ce.className='esito';ce.textContent='Accesso in corso...';
      api('POST','/api/verifica',{t:tk}).then(function(j){
        if(!j.ok){ce.className='esito ko';ce.textContent=j.msg||'Link non valido.';cb.disabled=false;
          if(j._st===400){document.getElementById('acc-form-box').hidden=false;cb.hidden=true}return}
        lsSet(FL,JSON.stringify({e:j.email}));menu();
        // primo accesso: unisco i beni gia' salvati su questo dispositivo con quelli dell'account
        api('GET','/api/preferiti').then(function(c){
          var ids={},uni=[];(c.items||[]).concat(locali()).forEach(function(x){if(x&&x.id&&!ids[x.id]){ids[x.id]=1;uni.push(x)}});
          scriviLocale(uni);
          return api('PUT','/api/preferiti',{items:uni}).then(function(){return uni.length})
        }).then(function(n){
          document.getElementById('acc-conferma').hidden=true;document.getElementById('acc-ok').hidden=false;
          document.getElementById('acc-ok-txt').textContent='Accesso effettuato come '+j.email+'. '+(n?'Beni salvati nel tuo account: '+n+'.':'Tocca il cuore sui beni per salvarli nel tuo account.')})
      }).catch(function(){ce.className='esito ko';ce.textContent='Connessione non riuscita. Riprova.';cb.disabled=false})})
  }
}
// ---- pagina /account/
var dentro=document.getElementById('acc-dentro');
if(dentro){
  var fuori=document.getElementById('acc-fuori'),pr=document.getElementById('acc-prom'),es2=document.getElementById('acc-esito');
  api('GET','/api/preferiti').then(function(j){
    if(!j.ok){if(j._st===401)uscitaLocale();fuori.hidden=false;return}
    dentro.hidden=false;document.getElementById('acc-email').textContent=j.email;document.getElementById('acc-n').textContent=String(j.items.length);pr.checked=!!j.promemoria;
    lsSet(FL,JSON.stringify({e:j.email}));menu();
  });
  pr.addEventListener('change',function(){api('POST','/api/promemoria',{attivi:pr.checked}).then(function(j){es2.className='esito '+(j.ok?'ok':'ko');es2.textContent=j.ok?(pr.checked?'Promemoria attivati.':'Promemoria disattivati.'):'Non riuscito, riprova.';if(!j.ok)pr.checked=!pr.checked})});
  document.getElementById('acc-esci').addEventListener('click',function(){esci().then(function(){location.href='/'})});
  document.getElementById('acc-elimina').addEventListener('click',function(){
    if(!confirm('Eliminare definitivamente il tuo account, i beni salvati e i promemoria?'))return;
    api('POST','/api/elimina-account',{}).then(function(j){if(j.ok){uscitaLocale();location.href='/'}else{es2.className='esito ko';es2.textContent='Non riuscito, riprova.'}})});
}
})();
