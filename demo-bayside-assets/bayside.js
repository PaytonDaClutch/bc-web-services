
(function(){
  "use strict";
  var A = window.anime || null;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var canAnim = !!(A && A.animate) && !reduce;
  var $ = function(s,c){return (c||document).querySelector(s)};
  var $$ = function(s,c){return Array.prototype.slice.call((c||document).querySelectorAll(s))};
  function anim(t,o){ if(canAnim){ try{ return A.animate(t,o); }catch(e){} } return null; }

  /* header shadow */
  var header = $('.site-header');
  function onScrollHeader(){ header.classList.toggle('is-scrolled', window.scrollY > 8); }
  onScrollHeader();

  /* hero entrance + Ken Burns + parallax-lite */
  var heroImg = $('#heroImg'), heroPhoto = $('#heroPhoto');
  if(canAnim){
    anim(heroImg,{scale:[1.12,1.04],duration:2200,ease:'outQuart'});
  }
  var ticking=false, onsite=$('#onsitePhoto img');
  function parallax(){
    ticking=false;
    var y=window.scrollY;
    if(canAnim && heroPhoto){
      var h=heroPhoto.offsetHeight||1;
      if(y < h*1.4){ heroImg.style.translate = '0 ' + (y*0.14).toFixed(1) + 'px'; }
    }
    if(canAnim && onsite){
      var r=onsite.parentNode.getBoundingClientRect();
      if(r.bottom>0 && r.top<innerHeight){ var p=(r.top+r.height/2-innerHeight/2)/innerHeight; onsite.style.transform='translateY('+(-6 + p*-8).toFixed(2)+'%)'; }
    }
    stepsProgress();
    mbarCheck();
    onScrollHeader();
  }
  window.addEventListener('scroll',function(){ if(!ticking){ticking=true;requestAnimationFrame(parallax);} },{passive:true});

  /* open-now status from published hours (America/Los_Angeles) */
  (function(){
    var pill=$('#openPill'); if(!pill) return;
    try{
      var parts=new Intl.DateTimeFormat('en-US',{timeZone:'America/Los_Angeles',weekday:'short',hour:'numeric',minute:'numeric',hour12:false}).formatToParts(new Date());
      var get=function(t){var p=parts.find(function(x){return x.type===t});return p?p.value:''};
      var dayIdx=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(get('weekday'));
      var mins=(parseInt(get('hour'),10)%24)*60+parseInt(get('minute'),10);
      var open=false,label='';
      if(dayIdx>=1&&dayIdx<=5){ open=mins>=420&&mins<1200; label=open?'Open now, until 8pm':(mins<420?'Opens 7am today':(dayIdx===5?'Opens Sat 10am':'Opens 7am tomorrow')); }
      else if(dayIdx===6){ open=mins>=600&&mins<900; label=open?'Open now, until 3pm':(mins<600?'Opens 10am today':'Sunday by appointment'); }
      else { label='By appointment today'; }
      pill.dataset.state=open?'open':'closed';
      pill.querySelector('span').textContent=label;
      $$('#hoursList li').forEach(function(li){ if(li.dataset.days.split(',').indexOf(String(dayIdx))>-1) li.classList.add('today'); });
    }catch(e){}
  })();

  /* section reveals (once per section) */
  var revealEls=$$('[data-reveal]');
  if(canAnim && 'IntersectionObserver' in window){
    revealEls.forEach(function(el){ var r=el.getBoundingClientRect(); if(r.top>innerHeight*0.9) el.classList.add('pending'); });
    var io=new IntersectionObserver(function(entries){
      entries.forEach(function(en){
        if(!en.isIntersecting) return;
        var el=en.target; io.unobserve(el);
        if(!el.classList.contains('pending')) return;
        el.classList.remove('pending');
        anim(el,{opacity:[0,1],translateY:[28,0],duration:850,ease:'outExpo',onComplete:function(){el.style.transform='';el.style.opacity='';}});
        var kids=$$('.svc,.tile:not([hidden]),.step,.check li',el).slice(0,12);
        if(kids.length) anim(kids,{opacity:[0,1],translateY:[18,0],duration:700,delay:A.stagger(70,{start:120}),ease:'outQuart'});
      });
    },{rootMargin:'0px 0px -12% 0px',threshold:0.01});
    revealEls.forEach(function(el){io.observe(el)});
  }

  /* gallery filter + lightbox */
  var chips=$$('.chip'), tiles=$$('#gallery .tile');
  chips.forEach(function(c){ c.addEventListener('click',function(){
    var f=c.dataset.filter;
    chips.forEach(function(x){x.setAttribute('aria-pressed',String(x===c))});
    var shown=[];
    tiles.forEach(function(t){ var on=(f==='all'||t.dataset.cat===f); t.hidden=!on; if(on) shown.push(t); });
    anim(shown,{opacity:[0,1],scale:[.96,1],duration:520,delay:A&&A.stagger?A.stagger(45):0,ease:'outQuart'});
  }); });
  var lb=$('#lightbox'), lbImg=$('#lbImg'), cur=0;
  function visibleLinks(){ return tiles.filter(function(t){return !t.hidden}).map(function(t){return t.querySelector('a')}); }
  function showLB(i){
    var links=visibleLinks(); if(!links.length) return;
    cur=(i+links.length)%links.length; var a=links[cur], img=a.querySelector('img');
    lbImg.src=a.getAttribute('href'); lbImg.alt=img.alt;
    $('#lbTitle').textContent=a.dataset.title; $('#lbCat').innerHTML=a.dataset.catLabel; $('#lbDesc').textContent=a.dataset.desc;
    $('#lbCount').textContent=(cur+1)+' of '+links.length;
    anim(lbImg,{opacity:[.2,1],scale:[1.02,1],duration:420,ease:'outQuart'});
  }
  if(lb && typeof lb.showModal==='function'){
    tiles.forEach(function(t){ var a=t.querySelector('a'); a.addEventListener('click',function(e){ e.preventDefault(); var links=visibleLinks(); showLB(links.indexOf(a)); lb.showModal(); $('#lbClose').focus(); lb._opener=a; }); });
    $('#lbClose').addEventListener('click',function(){lb.close()});
    $('#lbPrev').addEventListener('click',function(){showLB(cur-1)});
    $('#lbNext').addEventListener('click',function(){showLB(cur+1)});
    lb.addEventListener('keydown',function(e){ if(e.key==='ArrowLeft'){showLB(cur-1)} else if(e.key==='ArrowRight'){showLB(cur+1)} });
    lb.addEventListener('click',function(e){ if(e.target===lb) lb.close(); });
    lb.addEventListener('close',function(){ if(lb._opener) lb._opener.focus(); });
  }

  /* scope explorer tabs */
  var tabs=$$('.tab'), panels=$$('.panel'), diagram=$('#diagram');
  function selectTab(tab,focus){
    tabs.forEach(function(t){ var on=t===tab; t.setAttribute('aria-selected',String(on)); t.tabIndex=on?0:-1; });
    var panel=null;
    panels.forEach(function(p){ var on=p.id===tab.getAttribute('aria-controls'); p.hidden=!on; if(on) panel=p; });
    if(focus) tab.focus();
    var layers=(panel.dataset.layers||'').split(',');
    diagram.classList.add('has-focus');
    $$('.ly',diagram).forEach(function(g){ g.classList.toggle('on', layers.indexOf(g.dataset.ly)>-1); });
    $$('.lbl',diagram).forEach(function(t){ t.classList.toggle('lbl-on', layers.indexOf(t.dataset.for)>-1); });
    $$('#layerList li').forEach(function(li){ li.classList.toggle('on', layers.indexOf(li.dataset.ly)>-1); });
    $('#diagKey').textContent=tab.textContent;
    anim(panel.querySelector('.panel-photo img'),{opacity:[0,1],scale:[1.05,1],duration:700,ease:'outQuart'});
    anim($$('h3,p,.check li',panel),{opacity:[0,1],translateY:[10,0],duration:520,delay:A&&A.stagger?A.stagger(40):0,ease:'outQuart'});
  }
  if(tabs.length){
    selectTab(tabs[0],false);
    tabs.forEach(function(t,i){
      t.addEventListener('click',function(){selectTab(t,false)});
      t.addEventListener('keydown',function(e){
        var k=e.key, n=null;
        if(k==='ArrowRight') n=tabs[(i+1)%tabs.length]; else if(k==='ArrowLeft') n=tabs[(i-1+tabs.length)%tabs.length]; else if(k==='Home') n=tabs[0]; else if(k==='End') n=tabs[tabs.length-1];
        if(n){ e.preventDefault(); selectTab(n,true); }
      });
    });
    $$('.svc[data-scope]').forEach(function(s){ s.addEventListener('click',function(){ var t=$('#t-'+s.dataset.scope); if(t) selectTab(t,false); }); });
  }

  /* process line draws with scroll */
  var stepsEl=$('#steps'), line=$('#stepsLine');
  function stepsProgress(){
    if(!stepsEl||!line) return;
    if(reduce){ line.style.setProperty('--p',1); return; }
    var r=stepsEl.getBoundingClientRect(); var p=(innerHeight*0.85-r.top)/(r.height+innerHeight*0.35);
    line.style.setProperty('--p',Math.max(0,Math.min(1,p)).toFixed(3));
  }
  stepsProgress();

  /* mobile sticky bar after hero */
  var mbar=$('#mbar'), hero=$('.hero');
  var heroCall=document.querySelector('.hero-actions .btn'), estBox=document.querySelector('#estForm');
  function mbarCheck(){ if(!mbar||!heroCall) return; var r=heroCall.getBoundingClientRect(), f=estBox&&estBox.getBoundingClientRect(), formInView=f&&f.top<innerHeight&&f.bottom>0, ae=document.activeElement, focusUnder=ae&&ae!==document.body&&!mbar.contains(ae)&&ae.matches(':focus-visible')&&ae.getBoundingClientRect().bottom>innerHeight-(mbar.offsetHeight||76); var focusIn=ae&&mbar.contains(ae); mbar.classList.toggle('show', focusIn || (!formInView && !focusUnder && (r.bottom<80 || r.top>innerHeight-8))); }
  document.addEventListener('focusin',function(){ setTimeout(mbarCheck,0); }); document.addEventListener('focusout',function(){ setTimeout(mbarCheck,0); });
  window.addEventListener('resize',mbarCheck);
  mbarCheck();

  /* close mobile menu after choosing a link */
  $$('.menu-panel a').forEach(function(a){ a.addEventListener('click',function(){ var d=a.closest('details'); if(d) d.open=false; }); });
  document.addEventListener('keydown',function(e){ if(e.key==='Escape'){ var d=$('.menu[open]'); if(d){ d.open=false; d.querySelector('summary').focus(); } } });
  document.addEventListener('click',function(e){ var d=$('.menu[open]'); if(d && !d.contains(e.target)) d.open=false; });

  /* estimate preview form */
  var form=$('#quoteForm'), wrap=$('#estForm'), step=0, steps=$$('.fs-step',form), back=$('#backBtn'), next=$('#nextBtn'), send=$('#sendBtn');
  function val(n){ var el=form.elements[n]; if(!el) return ''; if(el.length!==undefined && !el.tagName){ for(var i=0;i<el.length;i++) if(el[i].checked) return el[i].value; return ''; } return (el.value||'').trim(); }
  function mark(key,bad){ var f=$('[data-req="'+key+'"]',form); if(f){ f.classList.toggle('bad',bad); $$('input,select,textarea',f).forEach(function(i){ if(bad) i.setAttribute('aria-invalid','true'); else i.removeAttribute('aria-invalid'); }); var e=$('.err',f); if(e){ if(bad) e.setAttribute('role','alert'); else e.removeAttribute('role'); } } return !bad; }
  function validate(s){
    var ok=true, first=null;
    function chk(key,cond,focusEl){ var good=mark(key,cond); if(!good){ ok=false; if(!first) first=focusEl; } }
    if(s===0){ chk('job',!val('job'),form.querySelector('[name=job]')); chk('town',!val('town'),$('#town')); }
    if(s===1){
      chk('name',!val('name'),$('#name')); var p=val('pref'); chk('pref',!p,form.querySelector('[name=pref]'));
      mark('contactPhone',false); mark('contactEmail',false);
      if(p==='Phone call'||p==='Text') chk('contactPhone',!/\d{7,}/.test(val('phone').replace(/\D/g,'')),$('#phone'));
      if(p==='Email') chk('contactEmail',!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val('email')),$('#email'));
    }
    if(first) first.focus();
    return ok;
  }
  function esc(s){ var d=document.createElement('div'); d.textContent=s; return d.innerHTML; }
  function go(s){
    step=s; steps.forEach(function(f,i){ f.classList.toggle('active',i===s); });
    $$('.stepper li').forEach(function(li,i){ li.classList.toggle('on',i<=s); });
    back.hidden=s===0; next.hidden=s===2; send.hidden=s!==2;
    if(s===2){
      var rows=[['Work',val('job')],['Roof',val('roof')||'Not given'],['Where',val('town')],['Details',val('desc')||'None'],['Name',val('name')],['Contact',val('pref')+(val('pref')==='Email'?', '+val('email'):', '+val('phone'))]];
      $('#preview').innerHTML=rows.map(function(r){return '<div><dt>'+r[0]+'</dt><dd>'+esc(r[1])+'</dd></div>'}).join('');
    }
    var fs=steps[s]; anim(fs,{opacity:[0,1],translateX:[16,0],duration:420,ease:'outQuart'});
    var lg=fs.querySelector('legend'); if(lg){ lg.tabIndex=-1; lg.focus({preventScroll:true}); }
  }
  if(form){
    next.addEventListener('click',function(){ if(validate(step)) go(step+1); });
    back.addEventListener('click',function(){ go(step-1); });
    function clearBad(e){ var f=e.target.closest('.field'); if(f && f.classList.contains('bad')) mark(f.dataset.req,false); }
    form.addEventListener('change',clearBad); form.addEventListener('input',clearBad);
    form.addEventListener('submit',function(e){ e.preventDefault(); wrap.classList.add('sent'); var d=$('#doneMsg'); d.focus(); anim(d,{opacity:[0,1],translateY:[12,0],duration:520,ease:'outQuart'}); });
    $('#againBtn').addEventListener('click',function(){ form.reset(); wrap.classList.remove('sent'); go(0); });
  }
})();
