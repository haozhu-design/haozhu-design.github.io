'use strict'
;(()=>{
  const hero=document.querySelector('.screen video')
  const launch=document.querySelector('.start-film')
  const sound=document.querySelector('.film-sound')
  const path=hero.getAttribute('src')
  const label=launch.querySelector('.duration'),caption=label.innerHTML
  const quiet=matchMedia('(prefers-reduced-motion: reduce)')
  const canAutoplay=()=>!quiet.matches&&!navigator.connection?.saveData
  // A chapter link can briefly show the top of the page before fragment scrolling.
  let enteringChapter=!!location.hash&&!['#top','#main','#overview','#film'].includes(location.hash)
  let inFrame=false,started=false,resumeMuted=false
  const showPoster=()=>{
    hero.autoplay=false
    hero.controls=false
    launch.hidden=false
    sound.hidden=true
    resumeMuted=false
  }
  const showControls=()=>{
    hero.controls=true
    launch.hidden=true
    sound.hidden=!hero.muted||hero.paused
  }
  function startFilm(automatic){
    started=true
    resumeMuted=false
    hero.muted=automatic
    label.innerHTML=caption
    filmPlayer.attach(hero,path)
    hero.autoplay=automatic
    showControls()
    if(!automatic)hero.focus({preventScroll:true})
    hero.play().catch(error=>{
      // Preserve deliberate pauses, including a scroll away while buffering.
      if(error.name==='AbortError'||!hero.paused)return
      showPoster()
    })
  }
  function syncFilm(){
    if(!inFrame||document.hidden||document.querySelector('dialog[open]')){
      if(!hero.paused&&!hero.ended&&!document.fullscreenElement&&!hero.webkitDisplayingFullscreen&&!document.pictureInPictureElement){
        resumeMuted=hero.muted
        hero.autoplay=false
        hero.pause()
      }
    }else if(!enteringChapter&&canAutoplay()&&(!started||resumeMuted)){
      startFilm(true)
    }
  }
  if(canAutoplay()&&!enteringChapter)showControls()
  else showPoster()
  launch.addEventListener('click',()=>startFilm(false))
  sound.addEventListener('click',()=>{
    hero.muted=false
    hero.focus({preventScroll:true})
  })
  hero.addEventListener('play',showControls)
  hero.addEventListener('playing',showControls)
  hero.addEventListener('volumechange',()=>{sound.hidden=!hero.muted||hero.paused})
  hero.addEventListener('pause',()=>{sound.hidden=true})
  hero.addEventListener('ended',()=>{
    if(!document.fullscreenElement&&!hero.webkitDisplayingFullscreen){
      showPoster()
      filmPlayer.forget(hero)
    }
  })
  hero.addEventListener('film-failed',()=>{
    showPoster()
    label.textContent='Retry film'
  })
  if(window.IntersectionObserver){
    new IntersectionObserver(entries=>{
      const frame=entries[entries.length-1]
      inFrame=frame.isIntersecting&&frame.intersectionRatio>=.12
      if(!inFrame)enteringChapter=false
      syncFilm()
    },{threshold:[0,.12]}).observe(hero)
  }else{
    inFrame=true
    syncFilm()
  }
  document.addEventListener('visibilitychange',syncFilm)
  const filmDialogs=new MutationObserver(syncFilm)
  document.querySelectorAll('dialog').forEach(d=>filmDialogs.observe(d,{attributes:true,attributeFilter:['open']}))

  const clips=[...document.querySelectorAll('[data-clip]')]
  const active=new Set(),chosen=new Map()
  // A static host can return the entire file even for byte-range requests.
  // Give the chapter player a local, seekable source before it starts.
  const preparing=new Set()
  async function prepareChapters(v){
    if(v.hasAttribute('src')||preparing.has(v))return
    preparing.add(v)
    const container=v.closest('.action')
    container.setAttribute('aria-busy','true')
    try{
      const response=await fetch(v.dataset.clip)
      if(!response.ok)throw Error('Video unavailable')
      const file=await response.blob()
      if(!file.size)throw Error('Empty video')
      const url=URL.createObjectURL(file.type==='video/mp4'?file:file.slice(0,file.size,'video/mp4'))
      const release=()=>URL.revokeObjectURL(url)
      v.addEventListener('error',release,{once:true})
      window.addEventListener('pagehide',event=>{if(!event.persisted)release()})
      v.preload='auto'
      v.src=url
    }catch{
      // Keep normal playback available if a browser blocks fetching video.
      v.src=v.dataset.clip
    }finally{
      preparing.delete(v)
      container.removeAttribute('aria-busy')
      update(v)
    }
  }
  if(window.IntersectionObserver&&!quiet.matches&&!navigator.connection?.saveData){
    const approach=new IntersectionObserver(entries=>{
      for(const {target,isIntersecting} of entries)if(isIntersecting){
        approach.unobserve(target)
        prepareChapters(target)
      }
    },{rootMargin:'1200px 0px'})
    document.querySelectorAll('.continuous video').forEach(clip=>approach.observe(clip))
  }
  function update(v){
    const permit=chosen.get(v)??(!quiet.matches&&!navigator.connection?.saveData)
    if(!v.closest('[hidden]')&&!document.hidden&&!document.querySelector('dialog[open]')&&active.has(v)&&permit){
      if(!v.hasAttribute('src')){
        if(v.closest('.continuous')){prepareChapters(v);return}
        v.src=v.dataset.clip
      }
      v.muted=true
      if(v.paused)v.play().catch(()=>mark(v))
    }else v.pause()
  }
  function mark(v){
    const toggle=v.nextElementSibling
    toggle.classList.toggle('running',!v.paused)
    toggle.setAttribute('aria-label',(v.paused?'Play clip. ':'Pause clip. ')+v.getAttribute('aria-label'))
  }
  const observer=window.IntersectionObserver?new IntersectionObserver(entries=>{
    for(const entry of entries){
      const el=entry.target
      if(entry.isIntersecting && entry.intersectionRatio>=.12) active.add(el)
      else active.delete(el)
      update(el)
    }
  },{threshold:[0,.12]}):null
  for(const clip of clips){
    const toggle=clip.nextElementSibling
    toggle.hidden=false
    clip.addEventListener('pause',()=>mark(clip))
    clip.addEventListener('play',()=>mark(clip))
    clip.addEventListener('error',()=>{clip.removeAttribute('src');mark(clip)})
    toggle.addEventListener('click',()=>{
      chosen.set(clip,clip.paused)
      if(clip.paused)active.add(clip)
      update(clip)
    })
    if(observer)observer.observe(clip)
    else {chosen.set(clip,false);active.add(clip)}
    mark(clip)
  }
  // Keep the kitchen photo and the stain samples readable side by side.
  document.querySelectorAll('.kitchen-map').forEach(map=>{
    const buttons=[...map.querySelectorAll('.sample')]
    const outlines=[...map.querySelectorAll('[data-zone]')]
    let pinned=null
    function show(sample) {
      const ids=sample?.dataset.zones.split(' ')||[]
      for(const g of outlines)g.classList.toggle('marked',ids.includes(g.dataset.zone))
      for(const b of buttons)b.classList.toggle('highlight',b===sample)
    }
    for(const button of buttons) {
      button.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')show(button)})
      button.addEventListener('pointerleave',()=>show(pinned))
      button.addEventListener('focus',()=>show(button))
      button.addEventListener('blur',()=>show(pinned))
      button.addEventListener('click',()=>{
        pinned=pinned===button?null:button
        for(const b of buttons)b.setAttribute('aria-pressed',String(b===pinned))
        show(pinned)
      })
    }
  })

  // One source stays mounted. Only an explicit step selection seeks the video.
  document.querySelectorAll('.continuous').forEach(section=>{
    const video=section.querySelector('video')
    const steps=[...section.querySelectorAll('[data-start]')]
    const times=steps.map(b=>Number(b.dataset.start))
    let selected=0,pending=null
    function indicate(seconds) {
      let index=0
      while(index+1<times.length&&seconds+0.0001>=times[index+1])index++
      if(index!==selected) {
        steps[selected].setAttribute('aria-pressed','false')
        steps[index].setAttribute('aria-pressed','true')
        selected=index
      }
    }
    // A lower step can remain on screen after the movie has scrolled under the chapter bar.
    // Only move the page in response to a click, never during an automatic transition.
    function showMovie(){
      const rect=video.getBoundingClientRect()
      const top=document.querySelector('.chapters').offsetHeight+10
      if(rect.top>=top&&rect.bottom<=innerHeight)return
      const group=section.getBoundingClientRect()
      const fits=group.height<=innerHeight-top-10
      const delta=fits?group.top-top:rect.top-top
      if(Math.abs(delta)>1)window.scrollBy({top:delta,behavior:quiet.matches?'instant':'smooth'})
    }
    function seek(){
      if(pending===null||!video.readyState)return
      const t=pending
      pending=null
      video.currentTime=t
      indicate(t)
    }
    video.addEventListener('loadedmetadata',seek)
    steps.forEach((button,i)=>button.addEventListener('click',()=>{
      pending=times[i]
      indicate(pending)
      chosen.set(video,true)
      active.add(video)
      update(video)
      seek()
      showMovie()
    }))
    const follow=()=>{
      if(!video.seeking&&pending===null)indicate(video.currentTime)
    }
    video.addEventListener('seeked',follow)
    if('requestVideoFrameCallback' in video){
      const onFrame=(_,frame)=>{
        if(!video.seeking&&pending===null)indicate(frame.mediaTime)
        video.requestVideoFrameCallback(onFrame)
      }
      video.requestVideoFrameCallback(onFrame)
    }else video.addEventListener('timeupdate',follow)
  })

  const refresh=()=>clips.forEach(update)
  document.addEventListener('visibilitychange',refresh)
  document.querySelectorAll('dialog').forEach(el=>new MutationObserver(refresh).observe(el,{attributes:true,attributeFilter:['open']}))
  quiet.addEventListener?.('change',()=>{chosen.clear();refresh()})
  const nav=document.querySelector('.chapters>div')
  const links=[...nav.querySelectorAll('a')]
  const sections=links.map(a=>document.getElementById(a.hash.slice(1)))
  let selected=-1,ticking=false
  function onScroll(){
    ticking=false
    const top=Math.min(180,innerHeight*.26)
    let i=0
    sections.forEach((s,j)=>{if(s.getBoundingClientRect().top<=top)i=j})
    if(innerHeight+scrollY>=document.documentElement.scrollHeight-2)i=links.length-1
    if(selected!==i){
      selected=i
      links.forEach((a,j)=>{if(i===j)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')})
      const a=links[i],gap=a.getBoundingClientRect().left-nav.getBoundingClientRect().left
      if(gap<0||gap+a.offsetWidth>nav.clientWidth){
        nav.scrollTo({left:nav.scrollLeft+gap-nav.clientWidth/2+a.offsetWidth/2,behavior:quiet.matches?'instant':'smooth'})
      }
    }
  }
  const schedule=()=>{if(!ticking){ticking=true;requestAnimationFrame(onScroll)}}
  document.addEventListener('scroll',schedule,{passive:true})
  // Keep the current chapter in view when the index becomes scrollable.
  const longIndex=nav.closest('.cofolks')
  let previousWidth=nav.clientWidth
  window.addEventListener('resize',()=>{
    if(longIndex&&previousWidth!==nav.clientWidth){
      previousWidth=nav.clientWidth
      selected=-1
    }
    schedule()
  })
  window.addEventListener('load',schedule)
  onScroll()
})()
