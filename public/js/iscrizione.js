/* Iscrizione al bollettino: un solo campo, inviato al modulo Brevo (stessa lista, stessa email di conferma). */
(function(){
var fm=document.getElementById('bl-form');if(!fm)return;
var st=fm.querySelector('.bl-esito'),bt=fm.querySelector('button'),campo=fm.querySelector('[name=EMAIL]'),cons=fm.querySelector('[name=OPT_IN]');
var KO='Iscrizione non riuscita. Riprova o scrivici a info@cronoaste.it.';
function esito(msg,classe){st.textContent=msg;st.className='bl-esito '+classe;}
fm.noValidate=true;
fm.addEventListener('submit',function(e){
  e.preventDefault();
  campo.value=campo.value.trim();
  if(!campo.value||!campo.checkValidity()){esito('Scrivi un indirizzo email valido.','ko');campo.focus();return;}
  if(!cons.checked){esito('Spunta la casella del consenso.','ko');cons.focus();return;}
  bt.disabled=true;esito('Invio in corso...','');
  fetch(fm.getAttribute('data-brevo')+'?isAjax=1',{method:'POST',body:new FormData(fm),headers:{Accept:'application/json'}})
    .then(function(r){return r.json();})
    .then(function(j){
      if(j&&j.success){fm.reset();esito('Controlla la tua email e clicca sul link per confermare (guarda anche in spam).','ok');}
      else esito(KO,'ko');
      bt.disabled=false;
    })
    .catch(function(){esito(KO,'ko');bt.disabled=false;});
});
})();
