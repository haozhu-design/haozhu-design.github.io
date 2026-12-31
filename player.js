'use strict'
// One H.264/AAC source, with a short first request and independent seek points.
// Apple devices get a native HLS playlist. Other browsers use the same fragments.
const filmPlayer=(()=>{
  const sessions=new WeakMap()
  const movies={"cofolks":{"avc":"64001f","times":[0,6,9,12,17.541667,20.541667,26.541667,29.541667,34.041667,37.041667,40.041667,46.041667,49.041667,52.041667,58.041667,61.041667,64.041667,69,72,77.791667,80.791667,86.791667,89.791667,92.791667,98.791667,101.791667,104.791667,110.791667,113.791667,116.791667,122.791667,125.791667,128.791667,134.791667,137.791667,140.791667,144.875,150.666667,153.666667,156.666667,162.666667,165.666667,168.666667,174.666667,177.666667,180.666667,186.666667,189.666667,192.666667,196.916667,202.916667,205.916667,208.916667,214.916667,217.916667,222.708334,225.708334,228.708334,234.708334,237.708334,240.708334,246.708334,249.708334,252.708334,258.708334,261.708334,264.708334,270.708334,273.708334,276.708334,282.708334,285.708334,288.708334,294.708334,297.708334,300.708334,306.708334,309.708334,312.708334,318.708334,321.708334,324.708334,329.250001,332.250001,336.708334,341.916667,344.916667,350.916667,353.916667,356.916667,362.916667,365.916667,368.916667,374.916667,377.916667,380.916667,386.916667,389.916667,392.916667,398.916667,401.916667,404.916667,410.916667,413.916667,416.916667,422.916667,425.916667,428.916667,429.375],"bytes":[1395,284117,178273,148628,307962,132084,335009,171095,288521,148378,134400,333334,140103,191098,343161,190375,179529,306073,76188,439399,276793,440219,110449,118752,270940,132950,305840,538915,230758,176524,332550,139733,156707,225666,156786,170569,238708,183644,191327,227939,415517,141756,123624,398157,161106,225938,252622,126398,122392,263833,365208,267495,146268,481963,176589,281333,175993,120793,224195,108648,123241,376037,143333,152586,246189,129750,146909,249155,210366,157006,326415,199214,175116,273985,142375,143828,273007,158126,140039,315574,186269,134825,124752,80416,427365,499562,227369,663011,274998,327851,477949,255951,233415,450123,220925,134136,394084,234954,225063,284501,118759,135660,279882,114590,118168,514070,166079,188752,23061]},"mindframe":{"avc":"64001f","times":[0,8.333333,9.366666,12.566666,21.466666,25.599999,33.933332,42.266665,50.466665,53.433332,57.833332,63.166665,64.433332,72.766665,76.766665,85.099998,88.299998,95.133331,102.133331,103.466664,111.799997,117.23333,125.566663,126.93333,134.599997,139.63333,147.966663,153.399996,156.666663,158.566663,160.53333,162.53333,166.366663,168.166663,171.066663,178.866663],"bytes":[1378,1109013,152290,426007,1105584,120720,553498,674434,534996,427063,566868,535233,194610,1060176,294736,1107709,361560,258047,237394,203627,447318,378575,442261,125570,279157,214548,358904,255211,299994,278805,241104,189741,438862,305090,325285,1050830]},"stone":{"avc":"640028","times":[0,4.291667,9,16,17.125,23,29.958333],"bytes":[1375,1371521,1841231,2635010,354106,2308336,2248082]},"fvc":{"avc":"640020","times":[0,4,10,12.933333,16.233333,21.9,24.933333,28.233333,32.933333,37.733333,40.733333,46.733333,49.166666,52.166666,58.166666,61.166666,64.166666,70.166666,74.333333,77.333333,80.333333,86.333333,88.2],"bytes":[1395,688376,1378625,379389,457188,1257358,553040,656805,1242852,1017009,638434,1257736,463261,559892,1122522,581618,632851,1221066,951433,401694,402281,1366364,305190]},"mole":{"avc":"64001f","times":[0,4.9,9.133333,13.466666,16.466666,21.133333,25.7,28.7,34.7,37.7,40.7,44.866667,49.766667,52.366667,56.966667,62.966667,65.966667,68.966667,74.966667,76.466667,82.466667,85.466667,89.766667,92.766667,98.766667],"bytes":[1394,131805,1270899,894112,229621,249271,125820,55818,1487627,577589,466007,438952,86923,860885,1134804,786417,307115,324895,700871,106369,627481,364883,179125,87781,190763]},"flight":{"avc":"64001f","times":[0,6,9,12,17.208333,20.208333,26.875,30.541667,32.041667,37.708334,40.708334,44.708334,50.708334,53.708334,57.875001,60.875001,66.875001,69.875001,72.875001,78.875001,81.875001,84.875001,90.875001,93.875001,96.875001,102.250001,105.250001,108.250001,112.250001,118.250001,121.250001,126.916668,129.750001,132.750001,138.583334,142.083334,145.083334,148.083334,154.083334,157.083334,162.750001,165.750001,168.750001,173.583334,176.583334,182.583334,185.583334,188.583334,193.083334,196.083334,202.083334,206.250001,208.958334,212.916667,218.291667,221.291667,224.458334,230.458334,233.250001,238.250001,241.250001,244.250001,250.250001,253.250001,256.250001,262.166668,264.291668,270.291668,273.916668,276.916668,282.916668,285.916668,288.375001,294.375001,296.166668,301.833335,304.833335,310.833335,313.833335,316.833335,322.833335,325.833335,328.833335,334.833335,336.083335,341.791668,344.791668,350.250001,352.416668,356.041668,360.583335,366.250002,369.250002,372.250002,376.416669,380.416669,385.083336,388.416669,392.416669,396.916669,401.416669,405.083336,408.083336,414.083336,417.083336,420.083336,426.083336,428.416669,432.083336,436.416669,440.250002,444.500002,448.416669,452.416669,458.416669,460.750002,466.750002,468.916669],"bytes":[1394,137754,180078,223606,106121,58511,140895,65971,34880,94496,42695,68580,98278,41741,341389,295823,552396,275341,276921,561379,248321,242023,531509,270341,254006,434107,187250,177440,255621,394229,135596,61383,17714,180026,395404,238233,140602,137516,253828,183870,300568,102487,171267,339540,180122,283926,112767,125215,328023,92071,28166,213238,213754,262414,301162,137377,178340,306344,104114,204472,148765,157740,309698,132374,133777,200263,34870,254250,240980,217070,300676,154463,103644,306614,52260,29378,165115,296125,134673,144206,270655,152174,148313,324978,81485,187909,228873,326642,130398,275730,445662,440684,153822,83099,26588,232167,277339,232691,301370,341746,169276,132802,110718,190821,130533,116977,139222,73654,318476,345305,280653,271651,229002,100093,56220,22350,58191,21095]},"penacho":{"avc":"64001f","times":[0,6,10.833333,12.3,18.366667,20.933334,25.533334,30.400001,33.400001,36.400001,40.500001,46.500001,49.500001,52.800001,58.633334,61.633334,64.633334,68.600001,74.600001,77.600001,80.600001,85.200001,88.200001,93.600001,96.000001,100.133334,106.133334,109.133334,112.133334,118.133334,120.000001],"bytes":[1394,1016504,402023,125588,548076,471036,122316,1092651,852678,747455,668120,1116220,343813,48996,1725689,487114,456342,578887,523252,272174,310635,150030,405075,632403,71065,324169,725497,507116,348868,1345869,355808]}}
  const hls='application/vnd.apple.mpegurl'
  function forget(el){
    const state=sessions.get(el)
    if(!state)return
    sessions.delete(el)
    state.abort.abort()
    if(state.link)URL.revokeObjectURL(state.link)
    el.pause()
    el.removeAttribute('src')
    el.load()
  }
  const codec=info=>`video/mp4; codecs="avc1.${info.avc}, mp4a.40.2"`
  function attach(el,path){
    const id=path.split('/').at(-2)
    const info=movies[id]
    let old=sessions.get(el)
    if(old?.id===id&&!old.failed)return
    forget(el)
    const root=path.slice(0,path.lastIndexOf('/')+1)
    const abort=new AbortController()
    const {signal}=abort
    const state={id,abort,link:null,mode:'',failed:false}
    sessions.set(el,state)
    const useNative=!!el.canPlayType(hls)
    const canStream=!!window.MediaSource?.isTypeSupported(codec(info))
    const cache=new Map()
    const count=info.times.length-1
    function filename(i){return i<0?'init.mp4':String(i).padStart(3,'0')+'.mp4'}
    async function getPart(i){
      for(let tries=0;tries<3&&!signal.aborted;tries++){
        try{
          const result=await fetch(root+filename(i),{signal,cache:tries?'reload':'default'})
          if(!result.ok)throw Error(result.statusText)
          const part=await result.arrayBuffer()
          if(part.byteLength!==info.bytes[i+1])throw Error('Incomplete film fragment')
          return part
        }catch(e){if(signal.aborted||tries===2)throw e}
      }
    }
    function part(i){
      if(!cache.has(i)){
        const request=getPart(i)
        request.catch(()=>cache.delete(i))
        cache.set(i,request)
      }
      return cache.get(i)
    }
    function show(blob){
      if(state.link)URL.revokeObjectURL(state.link)
      state.link=URL.createObjectURL(blob)
      el.src=state.link
    }
    function resume(){
      if(!signal.aborted)el.play().catch(()=>{})
    }
    function failed(){
      if(signal.aborted||state.failed)return
      state.failed=true
      el.controls=true
      el.dispatchEvent(new Event('film-failed'))
    }
    function fallback(){
      if(signal.aborted||state.failed)return
      if(state.mode==='full'){failed();return}
      const time=el.currentTime || 0
      const wanted=!el.paused||!!time||!!el.error
      if(state.mode==='mse'&&useNative&&!state.triedNative){
        state.triedNative=true
        state.mode='native'
        el.src=path
        if(wanted)resume()
        return
      }
      state.mode='full'
      // A browser without segmented playback can still play the same complete file.
      const pieces=new Array(count+1)
      let next=-1
      async function worker(){
        while(next<count&&!signal.aborted){
          const i=next++
          pieces[i+1]=await part(i)
        }
      }
      Promise.all([worker(),worker(),worker(),worker()]).then(()=>{
        if(signal.aborted)return
        show(new Blob(pieces,{type:'video/mp4'}))
        cache.clear()
        if(time)el.addEventListener('loadedmetadata',()=>{el.currentTime=time},{once:true,signal})
        if(wanted)resume()
      }).catch(failed)
    }
    el.addEventListener('error',fallback,{signal})
    if(useNative&&!canStream){
      state.mode='native'
      state.triedNative=true
      el.src=path
      return
    }
    if(!canStream){fallback();return}
    state.mode='mse'
    const ms=new MediaSource()
    let buffer,init=false,pending=false,started=false
    const have=new Set()
    const active=()=>!signal.aborted&&state.mode==='mse'
    const present=i=>{
      if(!have.has(i))return false
      const mid=(info.times[i]+info.times[i+1])/2
      const spans=buffer.buffered
      for(let j=0;j<spans.length;j++)if(mid>=spans.start(j)&&mid<=spans.end(j))return true
      have.delete(i)
      return false
    }
    const at=()=>{
      const t=el.currentTime
      let n=0
      while(n+1<count&&info.times[n+1]<t-.12)n++
      return n
    }
    function pump(){
      if(!active()||!init||ms.readyState==='closed'||buffer.updating||pending)return
      let index=at()
      const limit=el.paused?0:18
      while(index<count&&present(index))index++
      if(index>=count){
        if(ms.readyState==='open')try{ms.endOfStream()}catch{}
        return
      }
      if(index>at()&&info.times[index]>el.currentTime+limit)return
      pending=true
      const batch=part(index)
      if(!el.paused&&index+1<count)part(index+1)
      if(!el.paused&&index+2<count)part(index+2)
      batch.then(data=>{
        pending=false
        if(!active())return
        if(index<at()-1||index>at()+10){pump();return}
        buffer.appendBuffer(data)
        have.add(index)
        cache.delete(index)
      }).catch(()=>{if(active())fallback()})
    }
    ms.addEventListener('sourceopen',async()=>{
      if(!active()||started)return
      started=true
      try{
        buffer=ms.addSourceBuffer(codec(info))
        buffer.addEventListener('error',()=>{if(active())fallback()},{signal})
        buffer.addEventListener('updateend',()=>{
          if(!active())return
          if(!init){
            init=true
            ms.duration=info.times[count]
          }
          pump()
        },{signal})
        const initial=await part(-1)
        if(active())buffer.appendBuffer(initial)
      }catch{if(active())fallback()}
    },{once:true,signal})
    for(const event of ['play','timeupdate','waiting','seeking','seeked'])el.addEventListener(event,pump,{signal})
    el.addEventListener('seeking',()=>{
      if(!active()||!init)return
      const i=at()
      if(!present(i))part(i)
      if(i+1<count&&!present(i+1))part(i+1)
    },{signal})
    show(ms)
    part(-1)
    part(0)
    el.preload='auto'
    el.load()
  }
  return {attach,forget}
})()
