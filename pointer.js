/* All geometry is in viewport coordinates. The four corners never take pointer events. */
(() => {
  'use strict';
  const fine = matchMedia('(any-hover: hover) and (any-pointer: fine)');
  const quiet = matchMedia('(prefers-reduced-motion: reduce)');
  const contrast = matchMedia('(forced-colors: active)');
  if (!window.PointerEvent || !CSS.supports('mix-blend-mode','difference')) return;

  const root = document.documentElement;
  const cursor = document.createElement('div');
  cursor.className = 'viewfinder';
  cursor.setAttribute('aria-hidden','true');
  cursor.hidden = true;
  cursor.innerHTML = '<div class="point-anchor"><i class="point"></i></div><div class="focus"><div class="rotor"><i></i><i></i><i></i><i></i></div></div>';
  const pointAnchor = cursor.firstElementChild, focus = cursor.lastElementChild;
  const corners = [...focus.firstElementChild.children];
  const dialogs = Array.from(document.querySelectorAll('dialog'));
  const controls = 'a[href], button:not(:disabled), [role="button"]';
  const native = 'input,textarea,select,[contenteditable="true"],iframe,video[controls],.is-mini video,audio[controls],button:disabled';
  const enabled = () => fine.matches && !quiet.matches && !contrast.matches;
  const px = (x,y) => 'translate3d('+x+'px,'+y+'px,0)';
  let x=0,y=0, cx=0,cy=0, hw=15,hh=15;
  let frame=0, time=0, down=false, active=false, dirty=true, box=null, target=null;

  // Keep each navigation label a single accessible link when its letters roll over.
  function prepareNav(){
    if (!enabled()) return;
    for(const a of document.querySelectorAll('.bar>div a:not(.roll-link)')){
      if(a.children.length) continue;
      const label=a.textContent;
      const line=document.createElement('span');
      line.setAttribute('aria-hidden','true');
      Array.from(label).forEach((ch,i)=>{
        const glyph=document.createElement('span');
        glyph.dataset.letter=glyph.textContent=ch;
        glyph.style.setProperty('--delay',(i*19)+'ms');
        line.append(glyph);
      });
      a.setAttribute('aria-label',label);
      a.replaceChildren(line);
      a.classList.add('roll-link');
    }
  }
  function hide(){
    active=down=false;
    target=box=null;
    time=0;
    if(frame) cancelAnimationFrame(frame);
    frame=0;
    cursor.hidden=true;
    cursor.classList.remove('holding','pressed','on-link');
    root.classList.remove('using-viewfinder');
  }
  function request(){
    if(active && !frame) frame=requestAnimationFrame(draw);
  }
  function measure(){
    dirty=false;
    const el=document.elementFromPoint(x,y);
    if(!el || el.closest(native) || document.fullscreenElement || x>=root.clientWidth){
      hide();
      return;
    }
    // A modal is in the browser's top layer, above even a fixed page overlay.
    const layer=dialogs.find(d=>d.open) || document.body;
    if(cursor.parentNode!==layer) layer.append(cursor);
    const next=el.closest(controls);
    if(target!==next){
      target=next;
      cursor.classList.toggle('holding',!!target);
    }
    box=null;
    const accent=target && getComputedStyle(target).getPropertyValue('--link-accent').trim();
    cursor.classList.toggle('on-link',!!accent);
    if(!target) return;
    // The underline highlights a text action. Keep only the pointer dot here.
    if(accent){
      cursor.style.setProperty('--dot-color',accent);
      return;
    }
    const r=target.getBoundingClientRect();
    const pad=target.matches('.tile,.next') ? 6 : 4;
    const l=Math.max(3,r.left-pad), t=Math.max(3,r.top-pad);
    const b=Math.min(root.clientHeight-3,r.bottom+pad);
    const right=Math.min(root.clientWidth-3,r.right+pad);
    box={cx:(l+right)/2,cy:(t+b)/2, hw:Math.max(15,(right-l)/2), hh:Math.max(14,(b-t)/2)};
  }
  function draw(now){
    frame=0;
    if(dirty) measure();
    if(!active) return;
    if(cursor.hidden){
      cursor.hidden=false;
      root.classList.add('using-viewfinder');
    }
    const dt=time ? Math.min(54,Math.max(1,now-time)) : 16.67;
    time=now;
    const goal=box || { cx:x,cy:y,hw:15,hh:15 };
    const inset=down ? 2.5 : 0;
    let more=false;
    function ease(from,to,ms){
      if(Math.abs(to-from)<0.14) return to;
      more=true;
      return to+(from-to)*Math.exp(-dt/ms);
    }
    const travel=box ? 44 : hw>18 || hh>18 ? 29 : 15;
    cx=ease(cx,goal.cx,travel);
    cy=ease(cy,goal.cy,travel);
    hw=ease(hw,goal.hw-inset,box ? 44 : 30);
    hh=ease(hh,goal.hh-inset,box ? 44 : 30);
    focus.style.transform=px(Math.round(cx),Math.round(cy));
    const a=Math.round(hw), b=Math.round(hh);
    corners[0].style.transform=px(-a,-b);
    corners[1].style.transform=px(a-10,-b);
    corners[2].style.transform=px(a-10,b-10);
    corners[3].style.transform=px(-a,b-10);
    if(more) request(); else time=0;
  }
  function follow(e){
    if(e.pointerType!=='mouse' || !enabled()){
      if(active) hide();
      return;
    }
    x=e.clientX; y=e.clientY;
    // Track the pointer immediately. Scale only the child dot, never the translation.
    pointAnchor.style.transform=px(x-2,y-2);
    if(!active){cx=x; cy=y; hw=hh=15; active=true}
    down=(e.buttons&1)!==0;
    cursor.classList.toggle('pressed',down);
    dirty=true;
    request();
  }
  function refresh(){dirty=true;request()}
  for(const name of ['pointermove','pointerdown','pointerup']){
    window.addEventListener(name,follow,{passive:true,capture:true});
  }
  window.addEventListener('pointerout',e=>{if(!e.relatedTarget)hide()});
  for(const name of ['blur','pagehide','pointercancel','contextmenu','dragstart']){
    window.addEventListener(name,hide);
  }
  window.addEventListener('keydown',e=>{if(e.key==='Tab'||e.key==='Escape')hide()});
  window.addEventListener('resize',refresh,{passive:true});
  window.addEventListener('scroll',refresh,{capture:true,passive:true});
  document.addEventListener('visibilitychange',hide);
  document.addEventListener('fullscreenchange',hide);
  for(const dialog of dialogs) new MutationObserver(refresh).observe(dialog,{attributes:true,attributeFilter:['open']});
  const film=document.querySelector('.start-film');
  if(film) new MutationObserver(refresh).observe(film,{attributes:true,attributeFilter:['hidden']});
  for(const q of [fine,quiet,contrast]) q.addEventListener?.('change',()=>{hide();prepareNav()});
  prepareNav();
})();
