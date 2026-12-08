/* Native POST preserves FormSubmit's anti-spam challenge. No visitor data is stored in the browser. */
(() => {
 'use strict';
 function start(){
  document.querySelectorAll('form[data-formsubmit]').forEach(form=>{
   form.addEventListener('submit',()=>{
    const stamp=form.elements.namedItem('submitted_at_utc');
    if(stamp)stamp.value=new Date().toISOString();
    const next=form.elements.namedItem('_next');
    // On GitHub Pages and any eventual custom domain, return to the same site.
    // Only use an HTTP(S) origin; leave the default URL intact for file previews.
    if(next&&['https:','http:'].includes(location.protocol)){
      const url=new URL('submission-received.html',location.href);
      url.searchParams.set('type',form.dataset.formsubmit==='updates'?'updates':'contact');
      next.value=url.href;
    }
   });
  });
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
