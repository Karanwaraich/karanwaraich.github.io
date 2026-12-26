const el=id=>document.getElementById(id)
const sky=el('sky'),scene=el('scene'),pan=el('pan'),previous=el('previous'),slider=el('slider')
const probe=document.createElement('canvas').getContext('2d')
const tip=el('tooltip'),play=el('play')
let draw,dusk=false,year=2026,timer,pinned=false,frame,animation
const photo=new Image(),background=new Image()
const sunset=new Image()
for(const l of landmarks)l.alpha=l.goal=1
const citySelect=el('citySelect')
citySelect.value=cityId
citySelect.onchange=()=>{
 const target=new URL(location.href)
 target.searchParams.set('city',citySelect.value)
 if(year!==2026)target.searchParams.set('year',year)
 else target.searchParams.delete('year')
 if(dusk)target.searchParams.set('light','sunset')
 else target.searchParams.delete('light')
 location.assign(target.href)
}
window.onpageshow=()=>{citySelect.value=cityId}
if(city){
 document.title=city.name+' Skyline | 1975–2026'
 el('cityName').textContent=city.name
 el('place').textContent=city.place
 el('water').textContent=city.water
 sky.setAttribute('aria-label',city.name+' skyline from '+city.place)
 const info=el('info'),p=info.querySelectorAll('p')
 info.querySelector('h1').textContent=city.name+' Skyline'
 p[0].textContent=city.view+' Drag the timeline or press play. Hover to identify a building, then click or tap to keep its source open. Swipe to pan on small screens.'
 p[1].textContent='The waterfront was photographed on '+city.date+'. '+(cityId==='chicago'?'The 2024–2026 views carry forward the 2023 skyline. ':'')+'Sunset simulates evening with a generated sky and warm reflections on the photographed façades and water.'
 p[2].textContent='The timeline uses the completion or opening years in Buildings and sources. Some years have no changes. The view covers one part of the city and the index includes selected residential and commercial towers.'
 p[3].textContent='Earlier views are approximations. Outlines follow the visible parts of the buildings. Structures hidden behind newer towers cannot always be recovered. Smaller buildings, the shoreline and foreground stay in place.'
 p[4].innerHTML='<a href="https://commons.wikimedia.org/wiki/File:'+city.file+'" target="_blank" rel="noopener">'+city.file.replaceAll('_',' ')+'</a> by '+city.by+'. The photograph and its layered, colour-adjusted adaptations are available under <a href="https://creativecommons.org/licenses/'+city.license+'/4.0/" target="_blank" rel="noopener">CC '+city.license.toUpperCase()+' 4.0</a>.'
 document.querySelector('.brand svg path').setAttribute('d',cityId==='chicago'?'M2 36H46M4 33V22H9V33M12 33V16H15V10H18V6H23V10H26V20H28V33M19 6V1M22 6V1M31 33V20L35 14L38 20V33M40 33V10H45V33':'M2 36H46M4 33V20H9V33M12 33V13H15V9H17V6H20V9H22V13H25V33M18.5 6V1M28 33V22H33V33M36 33V17L40 9L44 17V33M40 9V4')
}
photo.src=cityId==='new-york'?'new-york.jpg?v=greenpoint':city?cityId+'.jpg':'olympic.jpg'
background.src='harbour.png'

sunset.src='sunset.png'
function layout(){
 const w=innerWidth,h=innerHeight
 const shore=h<=640?Math.min(.68*h,h-105):.68*h
 const scale=Math.min(shore/435,Math.max(w/1500,shore/513))
 const y=Math.min(0,shore-scale*513)
 scene.style.width=1500*scale+'px'
 scene.style.height=740*scale+'px'
 scene.style.top=y+'px'
 pan.scrollLeft=Math.max(0,Math.min(1500*scale-w,(w/h<1?(city?.focus??450)*scale-w*(city ? .5 : .32):750*scale-w*.5)))
 hide()
}
function hide(){
 pinned=false;tip.hidden=true;tip.classList.remove('pinned')
 el('trace').removeAttribute('d')
 sky.style.cursor='default'
}
function locate(e){
 const rect=sky.getBoundingClientRect(),k=1500/rect.width
 const x=(e.clientX-rect.left)*k,y=(e.clientY-rect.top)*k
 if(y<109||y>(city?527:510)||!draw)return
 const find=(u,v)=>landmarks.findLast(l=>!l.scenery&&l.year<=year&&probe.isPointInPath(l.path,u,v))
 return find(x,y)||find(x-3*k,y)||find(x+3*k,y)
}
function show(e,pin=false){
 if(pinned&&!pin)return
 const l=locate(e)
 if(!l)return hide()
 if(pin&&pinned&&el('trace').getAttribute('d')===l.shape)return hide()
 pinned=pin
 el('trace').setAttribute('d',l.shape)
 sky.style.cursor='pointer'
 el('nameText').textContent=l.name
 el('dateText').textContent=l.milestone+' '+l.year
 el('detailText').textContent=l.detail
 el('source').href=l.url
 tip.hidden=false;tip.classList.toggle('pinned',pin)
 tip.style.left=Math.max(10,Math.min(innerWidth-tip.offsetWidth-10,e.clientX-tip.offsetWidth/2))+'px'
 const y=e.clientY-tip.offsetHeight-24
 tip.style.top=(y<10?e.clientY+25:y)+'px'
}
sky.onpointermove=e=>{if(e.pointerType!=='touch'&&!timer)show(e)}
sky.onpointerleave=()=>{if(!pinned)hide()}
sky.onclick=e=>{stop();show(e,true)}
pan.onscroll=hide
document.onkeydown=e=>{if(e.key==='Escape')hide()}
document.onpointerdown=e=>{if(!tip.contains(e.target)&&e.target!==sky)hide()}
for(let n=1975;n<=2026;n++){
 const i=document.createElement('i')
 i.style.left=(n-1975)/51*100+'%'
 el('rail').append(i)
 if(n===1975||n%10===0||n===2026){
  i.className='major'
  const b=document.createElement('b')
  b.textContent=n;b.style.left=i.style.left
  el('rail').append(b)
 }
}
for(const l of landmarks.filter(l=>!l.scenery).sort((a,b)=>a.year-b.year)){
 const a=document.createElement('a')
 a.target='_blank';a.rel='noopener';a.href=l.url
 a.textContent=l.year+' · '+l.name+' — '+l.milestone.toLowerCase()+' ↗'
 el('index').append(a)
}
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
// Each path has its own fade. A reversal starts at its actual current opacity.
function advance(t){
 let active=false,left=1500,right=0
 for(const l of landmarks){
  if(l.alpha===l.goal)continue
  if(!dusk&&l.name==='SkyTower'){left=0;right=1500}
  left=Math.min(left,l.x-1)
  right=Math.max(right,l.x+l.w+1)
  const progress=Math.min(1,Math.max(0,(t-l.start)/l.duration))
  l.alpha=progress===1?l.goal:l.from+(l.goal-l.from)*progress*progress*(3-2*progress)
  if(progress<1)active=true
 }
 if(draw&&left<right)draw(year,dusk,false,Math.max(0,left),Math.min(1500,right))
 frame=active?requestAnimationFrame(advance):null
}
function setYear(n){
 hide()
 const old=year
 year=Math.max(1975,Math.min(+n,2026))
 el('year').value=slider.value=year
 el('prev').disabled=year===1975;el('next').disabled=year===2026
 el('rail').style.setProperty('--pos',(year-1975)/51*100+'%')
 const now=performance.now(),immediate=reduced()||!draw
 for(const l of landmarks){
  const goal=+(l.year<=year)
  if(goal===l.goal)continue
  l.from=l.alpha;l.goal=goal
  l.start=now+Math.min(135,Math.abs(l.year-old)*6)
  l.duration=220+210*Math.abs(l.goal-l.from)
  if(immediate)l.alpha=l.goal
 }
 if(immediate){if(draw)draw(year,dusk,false)}
 else if(!frame)frame=requestAnimationFrame(advance)
}
function lightView(next){
 if(next===dusk)return
 hide()
 dusk=next
 document.body.classList.toggle('dusk',dusk)
 el('day').setAttribute('aria-pressed',String(!dusk))
 el('sunset').setAttribute('aria-pressed',String(dusk))
 if(!draw)return
 draw.prepare(dusk)
 // Preserve the visible blend if the lighting switch is reversed.
 const over=previous.getContext('2d')
 const mix=animation?parseFloat(getComputedStyle(previous).opacity):0
 over.globalAlpha=1-mix
 over.drawImage(sky,0,0)
 over.globalAlpha=1
 animation?.cancel()
 draw(year,dusk)
 if(!reduced())animation=previous.animate([{opacity:1},{opacity:0}],{duration:760,easing:'cubic-bezier(.4,0,.18,1)'})
}
function stop(){
 clearInterval(timer);timer=null
 play.setAttribute('aria-label','Play timeline')
 el('glyph').setAttribute('d','M7 4L20 12L7 20Z')
}
play.onclick=()=>{
 if(timer)return stop()
 if(year===2026)setYear(1975)
 hide()
 play.setAttribute('aria-label','Pause timeline')
 el('glyph').setAttribute('d','M6 5H10V19H6Z M14 5H18V19H14Z')
 timer=setInterval(()=>{setYear(year+1);if(year===2026)stop()},700)
}
el('prev').onclick=()=>{stop();setYear(year-1)}
el('next').onclick=()=>{stop();setYear(year+1)}
slider.oninput=()=>{stop();setYear(slider.value)}
el('day').onclick=()=>lightView(false)
el('sunset').onclick=()=>lightView(true)
el('about').onclick=()=>{stop();hide();el('info').showModal()}
el('closeInfo').onclick=()=>el('info').close()
el('info').onclick=e=>{const r=el("info").getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)el('info').close()}
window.onresize=layout
layout()
if(/^\d{4}$/.test(params.get('year')))setYear(params.get('year'))
if(params.get('light')==='sunset')lightView(true)
Promise.all([photo.decode(),background.decode(),sunset.decode()]).then(()=>{
 const factor=Math.min(3,Math.max(2,Math.ceil(scene.offsetWidth*devicePixelRatio/1500)))
 sky.width=previous.width=1500*factor
 sky.height=previous.height=740*factor
 draw=city?waterfrontRenderer(photo,background,sunset,sky):renderer(photo,background,sunset,sky)
 draw(year,dusk)
 if(window.requestIdleCallback)window.requestIdleCallback(()=>draw.prepare(!dusk))
 else setTimeout(()=>draw.prepare(!dusk),100)
}).catch(()=>{el('caption').textContent='The panorama could not load. Refresh to retry.'})
