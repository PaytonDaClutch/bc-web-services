(function(){
  'use strict';
  var d=document, root=d.documentElement;
  var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var A=(!reduce && window.anime && typeof window.anime.animate==='function') ? window.anime : null;
  var $=function(s,c){return (c||d).querySelector(s)}, $$=function(s,c){return Array.prototype.slice.call((c||d).querySelectorAll(s))};

  /* deferred images: swap data-src/srcset in as each nears the screen (no-JS copies live in <noscript>) */
  var deferred=$$('img[data-defer]');
  function loadImg(i){if(i.dataset.srcset)i.srcset=i.dataset.srcset;if(i.dataset.src)i.src=i.dataset.src;i.removeAttribute('data-defer')}
  if('IntersectionObserver' in window){
    var dio=new IntersectionObserver(function(es){es.forEach(function(en){if(en.isIntersecting){dio.unobserve(en.target);loadImg(en.target)}})},{rootMargin:'150px 0px'});
    deferred.forEach(function(i){dio.observe(i)});
  } else deferred.forEach(loadImg);
  window.addEventListener('beforeprint',function(){$$('img[data-defer]').forEach(loadImg)});

  /* header state + mobile menu */
  var header=$('.site-header');
  var onScrollHeader=function(){header.classList.toggle('scrolled',window.scrollY>8)};
  window.addEventListener('scroll',onScrollHeader,{passive:true});onScrollHeader();
  var menuBtn=$('#menu-btn'), nav=$('#site-nav');
  function setMenu(open){nav.classList.toggle('open',open);menuBtn.setAttribute('aria-expanded',String(open));menuBtn.setAttribute('aria-label',open?'Close menu':'Open menu');
    if(open&&A){A.animate($$('a',nav),{opacity:[0,1],translateY:[-8,0],duration:360,delay:A.stagger(35),ease:'outQuad'})}}
  menuBtn.addEventListener('click',function(){setMenu(!nav.classList.contains('open'))});
  d.addEventListener('keydown',function(e){if(e.key==='Escape'&&nav.classList.contains('open')){setMenu(false);menuBtn.focus()}});
  $$('a',nav).forEach(function(a){a.addEventListener('click',function(){setMenu(false)})});

  /* before / after slider: value = seam position; before shows left of the seam */
  var frame=$('#ba-frame'), range=$('#ba-range'), presets=$$('.ba-presets button');
  var pos=50;
  function setPos(p){
    pos=Math.max(0,Math.min(100,Math.round(p)));
    frame.style.setProperty('--pos',pos+'%');
    if(+range.value!==pos) range.value=pos;
    range.style.setProperty('--fill',pos+'%');
    range.setAttribute('aria-valuetext',pos===100?'Before photo only':pos===0?'After photo only':'Seam at '+pos+'%: before on the left, after on the right');
    presets.forEach(function(b){b.setAttribute('aria-pressed',String(+b.dataset.pos===pos))});
  }
  range.addEventListener('input',function(){setPos(+range.value)});
  setPos(50);
  function animateTo(target){
    if(!A){setPos(target);return}
    var o={v:pos};
    A.animate(o,{v:target,duration:650,ease:'outExpo',onUpdate:function(){setPos(o.v)}});
  }
  presets.forEach(function(b){b.addEventListener('click',function(){animateTo(+b.dataset.pos)})});
  var dragging=false;
  function fromEvent(e){var r=frame.getBoundingClientRect();return (e.clientX-r.left)/r.width*100}
  frame.addEventListener('pointerdown',function(e){if(e.button!==0)return;dragging=true;frame.classList.add('dragging');frame.setPointerCapture(e.pointerId);setPos(fromEvent(e))});
  frame.addEventListener('pointermove',function(e){if(dragging)setPos(fromEvent(e))});
  ['pointerup','pointercancel','lostpointercapture'].forEach(function(t){frame.addEventListener(t,function(){dragging=false;frame.classList.remove('dragging')})});
  range.addEventListener('focus',function(){frame.classList.add('focus')});
  range.addEventListener('blur',function(){frame.classList.remove('focus')});

  /* service explorer (tabs) */
  var tabs=$$('.svx-tabs [role=tab]');
  function selectTab(tab,focus){
    tabs.forEach(function(t){var on=t===tab;t.setAttribute('aria-selected',String(on));t.tabIndex=on?0:-1;
      var pnl=d.getElementById(t.getAttribute('aria-controls'));pnl.hidden=!on;
      if(on&&A){A.animate($('.svx-photo img',pnl),{scale:[1.05,1],opacity:[0,1],duration:800,ease:'outExpo'});
        A.animate($$('.svx-body > *',pnl),{opacity:[0,1],translateY:[12,0],duration:520,delay:A.stagger(35),ease:'outQuad'})}});
    if(focus)tab.focus();
    tab.scrollIntoView({block:'nearest',inline:'nearest'});
  }
  tabs.forEach(function(t,i){
    t.addEventListener('click',function(){if(t.getAttribute('aria-selected')!=='true')selectTab(t)});
    t.addEventListener('keydown',function(e){var k=e.key,n=null;
      if(k==='ArrowRight'||k==='ArrowDown')n=tabs[(i+1)%tabs.length];else if(k==='ArrowLeft'||k==='ArrowUp')n=tabs[(i-1+tabs.length)%tabs.length];else if(k==='Home')n=tabs[0];else if(k==='End')n=tabs[tabs.length-1];
      if(n){e.preventDefault();selectTab(n,true)}});
  });

  /* estimate preview + inline validation */
  var form=$('#est-form'); form.noValidate=true; $('#est-submit').setAttribute('type','submit');
  var empties={'t-name':'Not filled in','t-contact':'Not filled in','t-town':'Not chosen','t-time':'Any time','t-desc':'Not filled in'};
  function setT(id,val,empty){var el=d.getElementById(id);var v=(val||'').trim();el.textContent=v||empty;el.classList.toggle('empty',!v)}
  function refresh(){
    var scopes=$$('input[name=scope]:checked',form).map(function(i){return i.value});
    setT('t-scope',scopes.join(', '),'Nothing picked yet');
    setT('t-name',form.elements.name.value,empties['t-name']);setT('t-contact',form.elements.contact.value,empties['t-contact']);setT('t-town',form.elements.town.value,empties['t-town']);
    setT('t-time',form.elements.time.value,empties['t-time']);setT('t-desc',form.elements.desc.value,empties['t-desc']);
  }
  var req=[['f-name','e-name'],['f-contact','e-contact'],['f-town','e-town'],['f-desc','e-desc']];
  function check(pair){var f=d.getElementById(pair[0]),e=d.getElementById(pair[1]);var bad=!f.value.trim();f.setAttribute('aria-invalid',String(bad));e.hidden=!bad;return !bad}
  req.forEach(function(p){var f=d.getElementById(p[0]);f.addEventListener('blur',function(){if(f.getAttribute('aria-invalid')==='true'||f.value)check(p)});f.addEventListener('input',function(){if(f.getAttribute('aria-invalid')==='true')check(p)})});
  form.addEventListener('input',refresh);form.addEventListener('change',refresh);
  form.addEventListener('submit',function(e){e.preventDefault();refresh();
    var firstBad=null;req.forEach(function(p){if(!check(p)&&!firstBad)firstBad=d.getElementById(p[0])});
    var ok=$('#est-success');
    if(firstBad){ok.classList.remove('show');firstBad.focus();return}
    ok.classList.add('show');
    if(A)A.animate('.ticket',{scale:[.985,1],duration:500,ease:'outBack(2)'});});
  $$('[data-job]').forEach(function(a){a.addEventListener('click',function(){
    var v=a.getAttribute('data-job');$$('input[name=scope]',form).forEach(function(i){if(i.value===v){i.checked=true}});refresh()})});

  /* gallery lightbox */
  var lb=$('#lb'), lbImg=$('#lb-img'), lbCap=$('#lb-cap'), lastLink=null;
  if(lb&&typeof lb.showModal==='function'){
    $$('[data-lb]').forEach(function(a){a.addEventListener('click',function(e){e.preventDefault();lastLink=a;
      var im=$('img',a);lbImg.src=a.getAttribute('href');lbImg.alt=im.alt;lbCap.textContent=a.getAttribute('data-cap');lb.showModal();
      if(A)A.animate(lb,{opacity:[0,1],scale:[.97,1],duration:360,ease:'outQuad'})})});
    $('#lb-close').addEventListener('click',function(){lb.close()});
    lb.addEventListener('click',function(e){if(e.target===lb)lb.close()});
    lb.addEventListener('close',function(){if(lastLink)lastLink.focus()});
  }

  /* mobile call bar: shows as soon as the hero Call button is no longer fully on screen (scrolling down) */
  var bar=$('#callbar'), heroCall=$('#hero-call');
  function barH(){root.style.setProperty('--callbar-h',bar.offsetHeight+'px')}
  barH(); window.addEventListener('resize',barH,{passive:true});
  if('ResizeObserver' in window) new ResizeObserver(barH).observe(bar);
  /* keep keyboard focus clear of the fixed call bar (WCAG 2.4.11) */
  d.addEventListener('focusin',function(e){
    var t=e.target; if(!t||!t.getBoundingClientRect||getComputedStyle(bar).position!=='fixed'||t.closest('#callbar'))return;
    function clear(){if(d.activeElement!==t)return;var r=t.getBoundingClientRect(),top=bar.classList.contains('show')?bar.getBoundingClientRect().top:window.innerHeight-bar.offsetHeight;
      if(r.bottom>top-8)window.scrollBy({top:r.bottom-top+16,left:0,behavior:'instant'})}
    setTimeout(clear,60);setTimeout(clear,380);
  });
  if('IntersectionObserver' in window){
    new IntersectionObserver(function(es){es.forEach(function(en){bar.classList.toggle('show',en.intersectionRatio<1 && en.boundingClientRect.top<window.innerHeight/2)})},{threshold:[0,0.5,1]}).observe(heroCall);
  } else bar.classList.add('show');

  /* motion: hero scroll recrop + once-per-section reveals */
  if(!A) return;
  root.classList.add('motion');
  var heroImg=$('#hero-photo img'), inset=$('.hero-inset'), hero=$('#hero');
  var wide=window.matchMedia('(min-width: 901px)').matches;
  var heroAnim=A.animate(heroImg,wide?{scale:[1.08,1],translateY:['-2%','3%'],duration:1000,ease:'linear',autoplay:false}:{translateY:['0%','12%'],duration:1000,ease:'linear',autoplay:false});
  var insetAnim=A.animate(inset,{translateY:[0,-50],duration:1000,ease:'linear',autoplay:false});
  var ticking=false;
  function heroScroll(){ticking=false;var r=hero.getBoundingClientRect();var p=Math.max(0,Math.min(1,-r.top/(r.height*0.9)));heroAnim.seek(p*1000);insetAnim.seek(p*1000)}
  window.addEventListener('scroll',function(){if(!ticking){ticking=true;requestAnimationFrame(heroScroll)}},{passive:true});
  heroScroll();
  A.animate($$('.hero-copy > *'),{translateY:[16,0],duration:850,delay:A.stagger(60),ease:'outExpo'});

  var targets=$$('[data-reveal],[data-reveal-group]').filter(function(el){return el.getBoundingClientRect().top>window.innerHeight*0.92});
  targets.forEach(function(el){var kids=el.hasAttribute('data-reveal-group')?Array.prototype.slice.call(el.children):[el];kids.forEach(function(k){k.style.opacity='0';k.style.transform='translateY(26px)'})});
  var io=new IntersectionObserver(function(es){es.forEach(function(en){if(!en.isIntersecting)return;io.unobserve(en.target);
    var el=en.target, kids=el.hasAttribute('data-reveal-group')?Array.prototype.slice.call(el.children):[el];
    A.animate(kids,{opacity:[0,1],translateY:[26,0],duration:950,delay:A.stagger(60),ease:'outExpo',onComplete:function(){kids.forEach(function(k){k.style.transform='';k.style.opacity=''})}});
  })},{threshold:0.12,rootMargin:'0px 0px -6% 0px'});
  targets.forEach(function(el){io.observe(el)});
  window.addEventListener('beforeprint',function(){targets.forEach(function(el){[el].concat(Array.prototype.slice.call(el.children)).forEach(function(k){k.style.opacity='';k.style.transform=''})})});
})();
