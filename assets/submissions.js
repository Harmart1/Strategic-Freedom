/* No visitor data stored or transmitted until a deliberate submission. */
(()=>{
'use strict';
const recipient='strategicfreedom@icloud.com';
const key=window.STRATEGIC_FREEDOM_FORMS?.accessKey||'';
const enabled=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(key);
const bodyText=data=>Object.entries(data).filter(([k])=>!['subject','access_key'].includes(k)).map(([k,v])=>k.replaceAll('_',' ')+': '+v).join('\n\n');
function start(){
 document.querySelectorAll('form[data-submission]').forEach(form=>{
  const button=form.querySelector('button[type="submit"]'),status=form.querySelector('.sf-delivery-status'),fallback=form.querySelector('.sf-email-fallback'),draft=fallback.querySelector('textarea'),link=fallback.querySelector('[data-open-email]'),copy=fallback.querySelector('[data-copy-email]');
  const updates=form.dataset.submission==='updates';
  const label=enabled?(updates?'Send signup request':'Send your message'):(updates?'Prepare signup email':'Prepare your email');
  button.disabled=false;button.textContent=label;
  if(enabled){const note=form.querySelector('[data-delivery-note]');if(note){const message=updates?'Signup requests are forwarded to our inbox through Web3Forms.':'Your message is forwarded through Web3Forms. Avoid confidential or sensitive information.';note.prepend(document.createTextNode(message+' '));const old=Array.from(note.childNodes).find(n=>n.nodeType===3&&n.textContent.includes('Complete the form'));if(old)old.remove();}}
  function prepare(data,message){
   status.textContent=message;draft.value=bodyText(data);
   link.href='mailto:'+recipient+'?subject='+encodeURIComponent(data.subject)+'&body='+encodeURIComponent(draft.value);
   fallback.hidden=false;draft.focus();
  }
  copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText('To: '+recipient+'\n'+draft.value);status.textContent='Copied. Paste into your email app, then send to '+recipient+'.';}catch{draft.focus();draft.select();status.textContent='Select and copy the prepared text manually.';}});
  form.addEventListener('submit',async e=>{
   e.preventDefault();if(button.disabled||!form.reportValidity())return;
   const fields=Object.fromEntries(new FormData(form));
   if(fields._honey||form.elements.namedItem('botcheck')?.checked)return;
   delete fields._honey;delete fields.botcheck;
   fields.submitted_at_utc=new Date().toISOString();
   fallback.hidden=true;
   if(!enabled){prepare(fields,'Direct email mode — your message has not been sent yet.');return;}
   button.disabled=true;button.textContent='Sending…';status.textContent='Submitting securely…';
   try{
    const response=await fetch('https://api.web3forms.com/submit',{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify({...fields,botcheck:false,access_key:key}),signal:typeof AbortSignal.timeout==='function'?AbortSignal.timeout(15000):undefined});
    const data=await response.json();
    if(!response.ok||data.success!==true)throw Error('Delivery not confirmed');
    status.textContent='Your request was accepted for email delivery. Thank you.';form.reset();
   }catch{prepare(fields,'Automatic delivery could not be confirmed. You can send the prepared email directly instead.');}
   finally{button.disabled=false;button.textContent=label;}
  });
 });
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
