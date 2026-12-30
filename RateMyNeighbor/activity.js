// Read main directly so a manual update doesn't require a Pages rebuild.
const url='https://raw.githubusercontent.com/Karanwaraich/karanwaraich.github.io/main/RateMyNeighbor/activity.bin'
const categories=['Building permits','Development applications']
const codes={OZ:'Official plan or zoning amendment',SA:'Site plan',CD:'Condominium',SB:'Subdivision',PL:'Part lot control'}
async function snapshot(path){
 const r=await fetch(path,{referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000)})
 if(!r.ok)throw Error('Feed unavailable')
 return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()
}
export function activity(map,bar){
 bar.innerHTML=`<strong>Toronto activity</strong>
 <label><input type="checkbox">Building permits</label>
 <label><input type="checkbox">Development applications</label>
 <select aria-label="Application period"><option value="730">Last 2 years</option><option value="365">Last year</option><option value="90">Last 90 days</option><option value="30">Last 30 days</option></select>
 <span role="status"></span>
 <details><summary>About the data</summary>City of Toronto · <a href="https://open.toronto.ca/dataset/building-permits-active-permits/">Active permits</a> and <a href="https://open.toronto.ca/dataset/development-applications/">development applications</a>. Dates refer to submission, relative to the snapshot. Only unique street address matches appear. Pins are approximate. Multiple filings may cover one project. An application doesn’t confirm construction or approval.</details>`
 const boxes=[...bar.querySelectorAll('input')],period=bar.querySelector('select'),status=bar.querySelector('span')
 const layer=L.layerGroup().addTo(map)
 let data,loading=false,offline=false,closed=false,popup
 function show(point,records){
  const content=document.createElement('section')
  content.className='permitCard'
  let index=0
  function render(){
   const [type,[,,address,date,state,id,work]]=records[index]
   content.innerHTML='<small></small><h3></h3><p></p><dl></dl>'
   content.querySelector('small').textContent=type?'Development application':'Building permit'
   content.querySelector('h3').textContent=address
   content.querySelector('p').textContent=type?codes[work]||work:work
   for(const [label,value] of [['Status',state],['Filed',date],['Reference',id]]){
    const dt=document.createElement('dt'),dd=document.createElement('dd')
    dt.textContent=label
    dd.textContent=value||'Unavailable'
    content.querySelector('dl').append(dt,dd)
   }
   if(records.length>1){
    const pager=document.createElement('div')
    pager.innerHTML='<button aria-label="Previous filing">←</button><span></span><button aria-label="Next filing">→</button>'
    pager.querySelector('span').textContent=(index+1)+' of '+records.length
    pager.firstChild.disabled=index===0
    pager.lastChild.disabled=index===records.length-1
    pager.firstChild.onclick=e=>{e.stopPropagation();index--;render();popup.update();requestAnimationFrame(fitCard)}
    pager.lastChild.onclick=e=>{e.stopPropagation();index++;render();popup.update();requestAnimationFrame(fitCard)}
    content.append(pager)
   }
  }
  render()
  const width=Math.min(300,map.getSize().x-66)
  popup=L.popup({className:'permitPopup',minWidth:width,maxWidth:width,autoPanPadding:[12,12]}).setLatLng(point).setContent(content).openOn(map)
  function fitCard(){
   const rect=map.getContainer().getBoundingClientRect()
   if(rect.top<0||rect.bottom>innerHeight)window.scrollBy({top:rect.top-12,behavior:"instant"})
  }
  requestAnimationFrame(fitCard)
  setTimeout(()=>{if(content.isConnected)fitCard()},350)
 }
 function draw(){
  if(closed)return
  layer.clearLayers()
  if(!boxes.some(b=>b.checked)){status.textContent='';return}
  if(!data)return
  const cutoff=new Date(Date.parse(data.updated)-Number(period.value)*86400000).toISOString().slice(0,10)
  const bounds=map.getBounds(),z=map.getZoom(),groups=new Map()
  let count=0
  for(const [type,rows] of data.layers.entries()){
   if(!boxes[type].checked)continue
   for(const row of rows){
    const [lat,lng,,date]=row
    if(date<cutoff)break
    if(!bounds.contains([lat,lng]))continue
    count++
    const p=map.project([lat,lng],z)
    const key=z>=17?lat+','+lng:Math.floor(p.x/54)+','+Math.floor(p.y/54)
    if(!groups.has(key))groups.set(key,{records:[],bounds:L.latLngBounds()})
    const g=groups.get(key)
    g.bounds.extend([lat,lng])
    g.records.push([type,row])
   }
  }
  status.textContent=count.toLocaleString()+' in view · '+(offline?'Saved copy ':'Snapshot ')+data.updated
  for(const {records,bounds} of groups.values()){
   const point=bounds.getCenter(),n=records.length
   const grouped=!bounds.getNorthEast().equals(bounds.getSouthWest())
   const type=records[0][0],mixed=records.some(r=>r[0]!==type)
   const icon=L.divIcon({className:'activityPin '+(mixed?'both':type?'planning':'permit'),html:String(n),iconSize:[34,34]})
   L.marker(point,{icon,title:grouped?n+' filings · Zoom in':n+' filings · View details',zIndexOffset:3500})
    .on('click',()=>grouped&&z<17?map.fitBounds(bounds,{maxZoom:18,padding:[35,35]}):show(point,records)).addTo(layer)
  }
 }
 bar.onchange=async()=>{
  popup?.remove()
  if(data||!boxes.some(b=>b.checked))return draw()
  status.textContent='Loading city records…'
  if(loading)return
  loading=true
  try{
   data=await snapshot(url).catch(()=>{offline=true;return snapshot('./activity.bin')})
   draw()
  }catch{status.textContent='Records unavailable. Toggle a layer to retry.'}
  finally{loading=false}
 }
 map.on('moveend',draw)
 return ()=>{closed=true;map.off('moveend',draw);layer.remove()}
}
