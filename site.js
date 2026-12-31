'use strict';
;(()=>{
  // Handle initial failures as well as later lazy loads and gallery changes.
  const delays=[450,1400,3100]
  const retry=(img)=>{
    if(!(img instanceof HTMLImageElement)||!img.getAttribute('src'))return
    const src=img.src
    const url=new URL(src)
    if(url.origin!==location.origin)return
    const attempt=Number(url.searchParams.get('retry')||0)
    if(!Number.isInteger(attempt)||attempt<0||attempt>=delays.length)return
    setTimeout(()=>{
      if(img.src!==src||!img.complete||img.naturalWidth>0)return
      url.searchParams.set('retry',String(attempt+1))
      img.src=url.href
    },delays[attempt])
  }
  document.addEventListener('error',event=>retry(event.target),true)
  for(const im of document.images)if(im.complete&&!im.naturalWidth)retry(im)
  // Video elements do not report a failing poster via their own error event.
  const hero=document.querySelector('.screen video[poster]')
  if(hero?.poster){
    const cover=hero.poster,probe=new Image()
    probe.onerror=()=>retry(probe)
    probe.onload=()=>{
      if(probe.src!==cover&&hero.poster===cover&&hero.paused&&!hero.currentTime)hero.poster=probe.src
    }
    probe.src=cover
  }
})();

// During the rest, hovering brings the next wave forward without layering two rotations.
const greeting=document.querySelector('.greeting');
greeting?.addEventListener('pointerenter',event=>{
  if(event.pointerType==='touch')return;
  const wave=greeting.querySelector('.wave')?.getAnimations?.()[0];
  if(wave?.effect.getComputedTiming().progress>=.75)wave.currentTime=wave.effect.getTiming().delay;
});

const picker=document.querySelector('.picker');
if(picker){
  const gallery=document.querySelector('.projects');
  function show(mode){
    gallery.dataset.mode=mode==='list'?'list':'grid';
    for(const b of picker.querySelectorAll('button')) b.setAttribute('aria-pressed',String(b.dataset.layout===gallery.dataset.mode));
  }
  try{show(sessionStorage.getItem('portfolio-layout'))}catch{}
  picker.hidden=false;
  picker.addEventListener('click',event=>{
    const b=event.target.closest('button');
    if(!b) return;
    show(b.dataset.layout);
    try{sessionStorage.setItem('portfolio-layout',b.dataset.layout)}catch{}
  });
}
const movie=document.querySelector('video[data-src]'),motionControl=document.querySelector('.switch');
if(movie&&motionControl){
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  function reflect(){
    motionControl.setAttribute('aria-label',movie.paused?'Play simulation':'Pause simulation');
    motionControl.classList.toggle('playing',!movie.paused);
  }
  function run(){
    if(!movie.hasAttribute('src'))movie.src=movie.dataset.src;
    movie.muted=true;
    movie.play().catch(reflect);
  }
  motionControl.hidden=false;
  movie.addEventListener('pause',reflect);
  movie.addEventListener('play',reflect);
  movie.addEventListener('error',()=>{motionControl.hidden=true});
  motionControl.addEventListener('click',()=>movie.paused?run():movie.pause());
  motion.addEventListener?.('change',()=>{if(motion.matches)movie.pause()});
  if(!motion.matches&&!navigator.connection?.saveData)run();
}
const viewer=document.querySelector('dialog[aria-label="Project photographs"]');
if(viewer&&typeof viewer.showModal==='function'){
  const stills=Array.from(document.querySelectorAll('.still img'));
  const stage=viewer.querySelector('.imageview'),caption=viewer.querySelector('p');
  const zoom=viewer.querySelector('[data-zoom]');
  function setZoom(on){
    stage.classList.toggle('large-diagram',on);
    zoom.textContent=on?'Fit to screen':'Zoom in';
    stage.scrollLeft=stage.scrollTop=0;
  }
  zoom.addEventListener('click',()=>setZoom(!stage.classList.contains('large-diagram')));
  let at=0;
  function loadStill(i){
    at=(i+stills.length)%stills.length;
    const original=stills[at];
    setZoom(false);
    zoom.hidden=!original.closest('.p5-social,.p7-system,.sensor-plates,.where-the-mind-wanders #findings,.p10-study-headset,.p10-study-particles,.p10-study-shapes,.p10-protocol,.sketch-path .plate:not(.originals)');
    const frame=original.closest('.crop-box')?.cloneNode(true);
    const picture=frame?frame.querySelector('img'):new Image();
    picture.loading='eager';
    picture.src=original.dataset.full||original.src;
    picture.alt=caption.textContent=original.alt;
    stage.replaceChildren(frame||picture);
  }
  stills.forEach((img,i)=>img.parentElement.addEventListener('click',()=>{
    loadStill(i);
    viewer.showModal();
  }));
  viewer.querySelector('[data-close]').onclick=()=>viewer.close();
  viewer.querySelector('[data-prev]').onclick=()=>loadStill(at-1);
  viewer.querySelector('[data-next]').onclick=()=>loadStill(at+1);
  viewer.addEventListener('click',e=>{if(e.target.classList.contains('imageview'))viewer.close()});
  viewer.addEventListener('keydown',e=>{
    if(stage.classList.contains('large-diagram'))return;
    if(e.key==='ArrowLeft')loadStill(at-1);
    if(e.key==='ArrowRight')loadStill(at+1);
  });
  let startX=0,startY=0;
  viewer.addEventListener('touchstart',e=>{startX=e.changedTouches[0].clientX;startY=e.changedTouches[0].clientY},{passive:true});
  viewer.addEventListener('touchend',e=>{
    if(stage.classList.contains('large-diagram'))return;
    const delta=e.changedTouches[0].clientX-startX;
    if(Math.abs(delta)>55&&Math.abs(delta)>Math.abs(e.changedTouches[0].clientY-startY)*1.6)loadStill(at+(delta>0?-1:1));
  },{passive:true});
}
;(()=>{
  const library=document.querySelector('.cinema')
  if(!library?.showModal)return
  const screen=library.querySelector('video')
  const project=library.querySelector('.to-story')
  const watch=library.querySelector('.to-youtube')
  const options=[...library.querySelectorAll('.film-menu button')]
  const initial=options.find(o=>o.dataset.path===location.pathname)||options[0]
  const setFilm=(o,play)=>{
    options.forEach(b=>b.setAttribute('aria-pressed',String(b===o)))
    screen.poster=o.dataset.cover
    screen.classList.toggle('stone-cover',o.dataset.cover.includes('stone-dis'))
    screen.classList.toggle('meditation-cover',o.dataset.cover.includes('meditation-clean'))
    filmPlayer.attach(screen,o.dataset.src)
    screen.setAttribute('aria-label',o.firstElementChild.textContent)
    project.href=o.dataset.path
    watch.href=o.dataset.watch
    if(play)screen.play().catch(()=>{})
  }
  screen.addEventListener('playing',()=>screen.classList.remove('stone-cover','meditation-cover'))
  options.forEach(o=>o.addEventListener('click',()=>setFilm(o,true)))
  let resume=false
  document.querySelectorAll('[data-films]').forEach(a=>a.addEventListener('click',event=>{
    event.preventDefault()
    document.querySelector('.screen video')?.pause()
    resume=movie&&!movie.paused
    if(resume)movie.pause()
    library.showModal()
    library.scrollTop=0
    setFilm(initial,false)
  }))
  library.querySelector('[data-dismiss]').addEventListener('click',()=>library.close())
  library.addEventListener('close',()=>{
    screen.pause()
    filmPlayer.forget(screen)
    if(resume)movie.play().catch(()=>{})
  })
  project.addEventListener('click',()=>library.close())
  library.querySelectorAll('a[target="_blank"]').forEach(link=>{
    link.addEventListener('click',()=>screen.pause())
  })
})()
