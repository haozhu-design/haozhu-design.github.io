'use strict'
;(()=>{
  const hero=document.querySelector('.screen video')
  const slot=hero.closest('.screen')
  const launch=slot.querySelector('.start-film')
  const sound=slot.querySelector('.film-sound')
  const path=hero.getAttribute('src')
  const label=launch.querySelector('.duration'),caption=label.innerHTML
  const quiet=matchMedia('(prefers-reduced-motion: reduce)')
  const canAutoplay=()=>!quiet.matches&&!navigator.connection?.saveData
  const chapters=document.querySelector('.chapters')
  const book=slot.closest('.casebook')
  const stage=document.createElement('div')
  stage.className='film-stage'
  // The grid cell keeps its original dimensions. The same player stays mounted
  // throughout playback, including on Safari's native HLS path.
  stage.append(...slot.childNodes)
  slot.append(stage)

  const tools=document.createElement('div')
  tools.className='mini-tools'
  tools.setAttribute('role','group')
  tools.setAttribute('aria-label','Mini player')
  tools.hidden=true
  stage.append(tools)
  const icons={
    pause:'M8 5v14M16 5v14',
    play:'M6 4l13 8-13 8z',
    speaker:'M3 9h4l5-4v14l-5-4H3zM16 9q3 3 0 6M19 6q6 6 0 12',
    muted:'M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6',
    expand:'M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6',
    close:'M6 6l12 12M6 18L18 6'
  }
  function describe(btn,name,icon){
    btn.title=name
    btn.setAttribute('aria-label',name)
    btn.querySelector('path').setAttribute('d',icons[icon])
  }
  function control(name,icon,action){
    const btn=document.createElement('button')
    btn.type='button'
    btn.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path/></svg>'
    describe(btn,name,icon)
    btn.addEventListener('click',action)
    tools.append(btn)
    return btn
  }
  const miniPlay=control('Pause film','pause',()=>{
    if(hero.paused)playFilm()
    else hero.pause()
  })
  const miniSound=control('Unmute film','muted',()=>{
    pendingSound=false
    if(hero.muted||hero.volume===0)unmute()
    else hero.muted=true
  })
  control('Return to full video','expand',()=>{
    slot.scrollIntoView({block:'center',behavior:quiet.matches?'instant':'smooth'})
    hero.focus({preventScroll:true})
  })
  const closeMini=control('Close mini player','close',()=>{
    suspended=false
    hero.pause()
    dock(false)
  })
  closeMini.className='mini-close'
  const progress=document.createElement('div')
  progress.className='mini-progress'
  progress.setAttribute('aria-hidden','true')
  stage.append(progress)
  let sleepTimer
  function reveal(){
    if(!floating)return
    stage.classList.add('awake')
    clearTimeout(sleepTimer)
    sleepTimer=setTimeout(()=>stage.classList.remove('awake'),2300)
  }
  stage.addEventListener('pointermove',reveal,{passive:true})
  stage.addEventListener('pointerdown',reveal,{passive:true})
  stage.addEventListener('keydown',e=>{
    if(floating&&e.key==='Escape'){e.preventDefault();closeMini.click()}
  })

  // Let readers move the film off an illustration without changing playback.
  let dragging=null
  function resetPosition(){
    dragging=null
    stage.style.removeProperty('left')
    stage.style.removeProperty('top')
    stage.classList.remove('dragging')
  }
  hero.addEventListener('pointerdown',e=>{
    if(!floating||e.button!==0||!e.isPrimary)return
    const rect=stage.getBoundingClientRect()
    dragging={id:e.pointerId,x:e.clientX-rect.left,y:e.clientY-rect.top}
    hero.setPointerCapture(e.pointerId)
  })
  hero.addEventListener('pointermove',e=>{
    if(!dragging||e.pointerId!==dragging.id)return
    stage.classList.add('dragging')
    stage.style.left=Math.max(8,Math.min(innerWidth-stage.offsetWidth-8,e.clientX-dragging.x))+'px'
    stage.style.top=Math.max(chapters.offsetHeight+8,Math.min(innerHeight-stage.offsetHeight-8,e.clientY-dragging.y))+'px'
  })
  hero.addEventListener('lostpointercapture',()=>{
    dragging=null
    stage.classList.remove('dragging')
  })

  // Try quiet audio once. Never start at full volume on devices that
  // reserve volume changes for the hardware buttons.
  const lowVolume=.15
  try{hero.volume=lowVolume}catch{}
  const softStart=hero.volume>0&&hero.volume<=lowVolume+.01
  let pendingSound=false,started=false,floating=false,suspended=false
  let enteringChapter=!!location.hash&&!['#top','#main','#overview','#film'].includes(location.hash)
  const externalPlayer=()=>document.fullscreenElement||hero.webkitDisplayingFullscreen||document.pictureInPictureElement===hero
  function refreshControls(){
    const silent=hero.muted||hero.volume===0
    hero.controls=!floating&&launch.hidden
    sound.hidden=floating||!silent||hero.paused||!launch.hidden
    stage.classList.toggle('paused',hero.paused)
    book.classList.toggle('film-running',floating||(!hero.paused&&launch.hidden))
    describe(miniPlay,hero.paused?'Play film':'Pause film',hero.paused?'play':'pause')
    describe(miniSound,silent?'Unmute film':'Mute film',silent?'muted':'speaker')
  }
  function dock(on){
    if(on===floating)return
    floating=on
    slot.classList.toggle('is-mini',on)
    tools.hidden=!on
    refreshControls()
    if(on){
      updateProgress()
      reveal()
    }else{
      clearTimeout(sleepTimer)
      resetPosition()
      stage.classList.remove('awake')
    }
  }
  function updateProgress(){
    if(floating&&Number.isFinite(hero.duration)&&hero.duration){
      progress.style.transform='scaleX('+Math.min(1,hero.currentTime/hero.duration)+')'
    }
  }
  function showPoster(){
    pendingSound=suspended=false
    launch.hidden=false
    dock(false)
    refreshControls()
  }
  function unmute(){
    pendingSound=false
    if(!hero.volume)try{hero.volume=lowVolume}catch{}
    hero.muted=false
    refreshControls()
  }
  async function playFilm(){
    try{
      await hero.play()
    }catch(error){
      if(error.name==='AbortError'||!hero.paused||hero.ended||suspended)return
      if(!hero.muted&&error.name==='NotAllowedError'){
        // Autoplay policy can require a gesture. Keep the picture moving.
        hero.muted=true
        pendingSound=softStart
        return playFilm()
      }
      showPoster()
    }
  }
  function startFilm(automatic){
    started=true
    suspended=pendingSound=false
    label.innerHTML=caption
    filmPlayer.attach(hero,path)
    hero.muted=automatic&&!softStart
    launch.hidden=true
    refreshControls()
    if(!automatic)hero.focus({preventScroll:true})
    playFilm()
  }
  function placeFilm(){
    if(externalPlayer())return
    const box=slot.getBoundingClientRect()
    const boundary=Math.min(64,box.height*.18)
    const past=box.bottom<boundary+(floating?20:0)
    if(past)enteringChapter=false
    if(!past)dock(false)
    else if(started&&!hero.ended&&launch.hidden&&!hero.paused)dock(true)
    if(!past&&!started&&!enteringChapter&&canAutoplay()&&box.top<innerHeight-boundary&&
      !document.hidden&&!document.querySelector('dialog[open]'))startFilm(true)
  }
  function syncFilm(){
    if(externalPlayer())return
    if(document.hidden||document.querySelector('dialog[open]')){
      if(!hero.paused&&!hero.ended){
        suspended=true
        hero.pause()
      }
      return
    }
    if(suspended){
      suspended=false
      playFilm()
    }
    placeFilm()
  }
  function fitFilm(){
    book.style.setProperty('--chapter-height',chapters.offsetHeight+'px')
    placeFilm()
  }
  if(!canAutoplay()||enteringChapter)showPoster()
  launch.addEventListener('click',()=>startFilm(false))
  sound.addEventListener('click',()=>{
    unmute()
    hero.focus({preventScroll:true})
  })
  // A deliberate interaction with the story can unlock audio after a
  // blocked start. A viewer's mute, pause or volume choice always wins.
  document.addEventListener('click',e=>{
    if(!pendingSound||!e.isTrusted||hero.paused||!hero.muted||document.querySelector('dialog[open]'))return
    if(e.target.closest('.screen,button,dialog,input')||(e.target.closest('a')&&!e.target.closest('.chapters')))return
    unmute()
  })
  hero.addEventListener('play',()=>{launch.hidden=true;refreshControls();placeFilm()})
  hero.addEventListener('playing',refreshControls)
  hero.addEventListener('volumechange',()=>{
    if(!hero.muted||hero.volume===0)pendingSound=false
    refreshControls()
  })
  hero.addEventListener('pause',refreshControls)
  hero.addEventListener('timeupdate',updateProgress)
  hero.addEventListener('ended',()=>{
    if(!externalPlayer()){
      showPoster()
      filmPlayer.forget(hero)
    }
  })
  hero.addEventListener('film-failed',()=>{
    showPoster()
    label.textContent='Retry film'
  })
  hero.addEventListener('leavepictureinpicture',placeFilm)
  document.addEventListener('fullscreenchange',placeFilm)
  document.addEventListener('visibilitychange',syncFilm)
  window.addEventListener('pageshow',syncFilm)
  window.addEventListener('resize',()=>{resetPosition();fitFilm()})
  if(window.ResizeObserver){
    const sizes=new ResizeObserver(fitFilm)
    sizes.observe(chapters)
    sizes.observe(slot)
  }
  const filmDialogs=new MutationObserver(syncFilm)
  document.querySelectorAll('dialog').forEach(d=>filmDialogs.observe(d,{attributes:true,attributeFilter:['open']}))
  fitFilm()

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
    placeFilm()
    const top=floating ? Math.max(Math.min(180,innerHeight*.26),chapters.offsetHeight+stage.offsetHeight+24) : Math.min(180,innerHeight*.26)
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
