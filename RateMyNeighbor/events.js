const feed='https://raw.githubusercontent.com/Karanwaraich/karanwaraich.github.io/main/RateMyNeighbor/events.json'
const toronto=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Toronto'})
const format=new Intl.DateTimeFormat('en-CA',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})
const pretty=date=>format.format(new Date(date))
async function load(url){
 const response=await fetch(url,{signal:AbortSignal.timeout(12000),referrerPolicy:'no-referrer'})
 if(!response.ok)throw Error('Calendar unavailable')
 return response.json()
}
export function festivals(map,bar){
 bar.innerHTML=`<label><input type="checkbox" id="festivals"> Festivals &amp; Events</label>
 <div hidden>
 <select aria-label="Event dates"><option value="0">All upcoming dates</option><option value="1">Today</option><option value="7">Next 7 days</option><option value="30">Next 30 days</option></select>
 <label><input type="checkbox"> Free only</label>
 <select aria-label="Events in view"></select>
 <span role="status"></span></div>
 <a href="https://open.toronto.ca/dataset/festivals-events/">City calendar data</a>`
 const [toggle,free]=bar.querySelectorAll('input')
 const [period,list]=bar.querySelectorAll('select')
 const filters=bar.querySelector('div'),status=bar.querySelector('span')
 const pins=L.layerGroup().addTo(map)
 let data,loading=false,saved=false,disposed=false,popup
 function show(items){
  const content=document.createElement('div')
  content.className='filings'
  for(const e of items){
   const item=document.createElement('div'),title=document.createElement('strong')
   title.textContent=e.title
   item.append(title,document.createTextNode('\n'+e.venue+'\n'+e.address+'\n'+pretty(e.dates[0])+(e.free?' · Free admission':'')))
   if(e.dates.length>1){
    const dates=document.createElement('details'),summary=document.createElement('summary')
    summary.textContent='More dates ('+(e.dates.length-1)+')'
    dates.append(summary,e.dates.slice(1).map(pretty).join(' · '))
    item.append(dates)
   }
   if(/^https?:\/\//i.test(e.link)){
    const a=document.createElement('a')
    a.href=e.link
    a.target='_blank'
    a.rel='noopener noreferrer'
    a.textContent='Check times & tickets →'
    item.append(document.createElement('br'),a)
   }
   content.append(item)
  }
  popup=L.popup({maxWidth:250}).setLatLng([items[0].lat,items[0].lon]).setContent(content).openOn(map)
 }
 function render(){
  if(disposed||!toggle.checked||!data)return
  pins.clearLayers()
  const today=toronto.format(new Date())
  const until=Number(period.value)?new Date(Date.parse(today)+period.value*86400000).toISOString().slice(0,10):'9999'
  const bounds=map.getBounds(),groups=new Map(),visible=[]
  for(const e of data.events){
   if(free.checked&&!e.free||!bounds.contains([e.lat,e.lon]))continue
   const dates=e.dates.filter(d=>d>=today&&d<until)
   if(!dates.length)continue
   const key=e.lat+','+e.lon,item={...e,dates}
   visible.push(item)
   if(!groups.has(key))groups.set(key,[])
   groups.get(key).push(item)
  }
  visible.sort((a,b)=>a.dates[0].localeCompare(b.dates[0]))
  list.replaceChildren(new Option(visible.length?visible.length+' listings in view':'No matches · zoom out',''))
  list.disabled=!visible.length
  visible.forEach((e,i)=>list.add(new Option(pretty(e.dates[0])+' · '+e.title+' · '+e.venue,i)))
  list.onchange=()=>{
   const e=visible[list.value]
   if(!e)return
   map.setView([e.lat,e.lon],Math.max(16,map.getZoom()),{animate:false})
   show([e])
  }
  status.textContent=(saved?'Saved copy ':'Updated ')+data.updated
  for(const items of groups.values()){
   const first=items[0]
   const icon=L.divIcon({className:'festivalPin',html:items.length>1?String(items.length):'★',iconSize:[30,30]})
   L.marker([first.lat,first.lon],{icon,title:first.title,zIndexOffset:2100}).on('click',()=>show(items)).addTo(pins)
  }
 }
 async function update(){
  popup?.remove()
  pins.clearLayers()
  filters.hidden=!toggle.checked
  if(filters.hidden)return
  if(data)return render()
  if(loading)return
  loading=true
  list.disabled=true
  status.textContent='Loading events…'
  try{
   data=await load(feed).catch(()=>{saved=true;return load('./events.json')})
   render()
  }catch{status.textContent='Calendar unavailable. Toggle to retry.'}
  finally{loading=false}
 }
 toggle.onchange=period.onchange=free.onchange=update
 map.on('moveend',render)
 return ()=>{disposed=true;map.off('moveend',render);pins.remove()}
}
