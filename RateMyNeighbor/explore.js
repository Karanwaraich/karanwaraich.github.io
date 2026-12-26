import {attachNotes} from './notes.js'
import {bindSearch} from './lookup.js'
import {landscape} from './land.js'
const types=['Schools','Groceries','Subway','LRT','Streetcar','Bus','Parks','Recreation']
const colors=['#6244aa','#128151','#ad7100','#007e92','#ce353f','#255fc4','#387b24','#ad4775']
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
function contains([lat,lng],ring){
 let inside=false
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const [x,y]=ring[i],[a,b]=ring[j]
  if((y>lat)!=(b>lat)&&lng<(a-x)*(lat-y)/(b-y)+x)inside=!inside
 }
 return inside
}
async function data(key){
 const r=await fetch('./geo/'+key+'.bin')
 if(!r.ok)throw Error('Map data unavailable')
 return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()
}
export async function explore(panel,query,link){
 panel.textContent='Loading Toronto…'
 const [{areas,centres,places,routes},[parks,greens,water],tiles]=await Promise.all([data('city'),data('land'),data('tiles')])
 const areaAt=pt=>names.find(n=>boundaries[n].getBounds().contains(pt)&&areas[n].coordinates.some(poly=>contains(pt,poly[0])&&!poly.slice(1).some(r=>contains(pt,r))))
 if(!panel.isConnected)return
 const names=Object.keys(areas).sort((a,b)=>a.length-b.length)
 const el=s=>panel.querySelector(s)
 panel.innerHTML=`<div class="exploreTop"><h2>Explore Toronto</h2>
 <form id="locate"><input aria-label="Address, postal code or neighbourhood" placeholder="Address, postal code or neighbourhood" autocomplete="off"><button>Search</button><div id="choices" hidden></div></form></div>
 <div id="layers">${types.map((t,i)=>`<label style="--ink:${colors[i]}"><input type="checkbox" checked>${t}</label>`).join('')}<button id="reset">Full city</button></div>
 <div class="atlasGrid"><div id="city" aria-label="Interactive Toronto map"></div><aside id="near"></aside></div>
 <p class="sources">City of Toronto Open Data · Postal locations adapted from Statistics Canada, National Address Register, Dec 2026 · Straight-line distances · School locations do not determine attendance boundaries. Grocery listings are partial matches from DineSafe inspections. TTC scheduled routes, Dec 20, 2026 – Jan 2, 2027. <a href="https://www.ttc.ca/routes-and-schedules">Check current service ↗</a></p>`
 const map=L.map(el('#city'),{zoomSnap:.25,minZoom:9,maxZoom:18,zoomAnimation:false,attributionControl:true})
 map.attributionControl.setPrefix(false)
 const drawLand=landscape(map,greens,water,tiles,()=>el('.sources')?.prepend('Building outlines unavailable. '))
 L.control.scale({imperial:false}).addTo(map)
 const streets=L.layerGroup().addTo(map)
 map.createPane('roads').style.zIndex=350
 map.getPane('roads').style.pointerEvents='none'
 const renderer=L.canvas({pane:'roads',padding:.2})
 let roads=[]
 data('roads').then(rows=>{
  if(!panel.isConnected)return
  roads=rows
  draw()
 }).catch(()=>{if(panel.isConnected)el('.sources').prepend('Street layer unavailable. ')})
 function drawRoads(z,view,boxes){
  streets.clearLayers()
  if(z<11)return
  const lines=types.map(()=>[])
  const named=new Set()
  const {lat:s,lng:w}=view.getSouthWest(),{lat:n,lng:e}=view.getNorthEast()
  for(const [kind,name,line] of roads){
   if(z<[11,11,12,13,14,16,14,11,13][kind])continue
   const [y,x]=line[0]
   if(y<s-.015||y>n+.015||x<w-.02||x>e+.02)continue
   const index=kind>=7?5:kind===6?4:Math.min(kind,3)
   lines[index].push(line)
   if(z<13||kind>4||named.has(name)||name==='None'||!view.contains(line[0]))continue
   const a=map.latLngToContainerPoint(line[0]),b=map.latLngToContainerPoint(line.at(-1))
   const width=name.length*6+12
   if(a.distanceTo(b)<width)continue
   const vertical=Math.abs(b.y-a.y)>Math.abs(b.x-a.x)
   const mid=a.add(b).divideBy(2)
   if(boxes.some(([x,y,r])=>Math.abs(mid.x-x)<width/2+r&&Math.abs(mid.y-y)<(vertical?width:34)))continue
   named.add(name)
   boxes.push([mid.x,mid.y,width/2])
   const angle=Math.atan((b.y-a.y)/(b.x-a.x))*180/Math.PI
   L.marker(map.containerPointToLatLng(mid),{keyboard:false,interactive:false,icon:L.divIcon({className:'roadLabel',iconSize:[width,14],html:`<div style="transform:rotate(${angle}deg)">${esc(name)}</div>`})}).addTo(streets)
  }
  lines.forEach((group,i)=>{
   if(group.length)L.polyline(group,{renderer,interactive:false,color:['#e1bc80','#dec9a4','#c4c6bd','#ccd4cb','#95c197','#85bcd8'][i],weight:[4,3,2,1.5,1.4,2][i],dashArray:i===4?'4 3':null}).addTo(streets)
  })
 }
 const notes=attachNotes(map,areaAt)
 const near=el('#near'),input=el('#locate input'),choices=el('#choices')
 const active=types.map(()=>true)
 const boundaries={},labels=L.layerGroup().addTo(map),points=L.layerGroup().addTo(map),tracks=L.layerGroup().addTo(map)
 const bounds=L.latLngBounds([])
 let selected='',origin,pin,locationName='',focused='',postal=false
 const byArea=Object.fromEntries(names.map(n=>[n,[]]))
 for(const p of places)byArea[p[5]]?.push(p)
 const style=n=>({weight:n===selected?3:1,color:'#196653',fillColor:map.getZoom()<11?"#a8d9c3":"#74c394",fillOpacity:map.getZoom()>=14?.012:n===selected?.21:map.getZoom()>=13?.045:.45})
 const ids=arr=>[...new Set(arr.flatMap(p=>p[6]))].sort((a,b)=>a-b)
 function summary(n){
  const a=byArea[n]
  return `<b>${esc(n)}</b><br>${a.filter(p=>p[0]===0).length} schools · ${a.filter(p=>p[0]===6).length} parks · ${a.filter(p=>p[0]===1).length} grocery listings<br>${ids(a).length} TTC routes with stops`
 }
 for(const n of names){
  const layer=L.geoJSON(areas[n],{style:()=>style(n)}).addTo(map)
  boundaries[n]=layer
  bounds.extend(layer.getBounds())
  const tip=L.tooltip({className:'areaTip',direction:'top'})
  layer.on('mouseover',e=>{
   if(map.getZoom()<14)tip.setLatLng(e.latlng).setContent(summary(n)).openOn(map)
  })
  layer.on('mouseout',()=>tip.remove())
  map.on('zoomstart',()=>tip.remove())
  layer.on('mouseover',()=>layer.setStyle({fillOpacity:map.getZoom()>=14?.04:.36}))
  layer.on('mouseout',()=>layer.setStyle(style(n)))
  layer.on('click',()=>{if(!notes.placing&&(!locationName||n!==selected))select(n)})
 }
 for(const park of parks){
  park[5]=areaAt([park[1],park[2]])||''
  byArea[park[5]]?.push(park)
  places.push(park)
 }
 function draw(){
  drawLand(active[6])
  points.clearLayers()
  tracks.clearLayers()
  labels.clearLayers()
  const z=map.getZoom(),view=map.getBounds(),boxes=[]
  for(const n of names){
   boundaries[n].setStyle(style(n))
   if(!view.contains(centres[n]))continue
   const {x,y}=map.latLngToContainerPoint(centres[n])
   const w=n.length*3.6+6
   if(x<w||x>map.getSize().x-w||y<10||y>map.getSize().y-10)continue
   if(boxes.some(([a,b,c])=>Math.abs(x-a)<w+c&&Math.abs(y-b)<19))continue
   boxes.push([x,y,w])
   L.marker(centres[n],{interactive:false,keyboard:false,icon:L.divIcon({className:'district',html:esc(n),iconSize:[w*2,16]})}).addTo(labels)
  }
  drawRoads(z,view,boxes)
  for(const [id,[k,name,paths]] of Object.entries(routes)){
   if(!active[k]||(focused?focused!==id:z<(k===5?14:k===4?12:11.5)))continue
   L.polyline(paths,{color:colors[k],weight:focused?5:k===5?2:4,opacity:focused?.9:.52,interactive:false}).addTo(tracks)
  }
  for(const p of places){
   const [k,y,x,n]=p
   if(!active[k]||!view.contains([y,x])||z<([13,13,11.5,12,14,15,13,14][k])&&!(focused&&p[6].includes(focused)))continue
   if(focused&&k>=2&&k<6&&!p[6].includes(focused))continue
   if(k>=6||z>=16&&k<=1){
    const title=esc(n.replace(/'S\b/g,"'s"))
    const pos=map.latLngToContainerPoint([y,x])
    const w=Math.min(85,n.length*3.15+6)
    const label=z>=15&&!boxes.some(([a,b,c])=>Math.abs(pos.x-a)<w+c&&Math.abs(pos.y-b)<29)
    if(label)boxes.push([pos.x,pos.y,w])
    L.marker([y,x],{title:n,icon:L.divIcon({className:'place',iconSize:[20,20],html:`<span style="background:${colors[k]}">${['S','G','','','','','♣','R'][k]}</span>${label?'<b>'+title+'</b>':''}`})}).bindTooltip(title).on('click',()=>popup(p)).addTo(points)
    continue
   }
   L.circleMarker([y,x],{radius:k>=4?5:7,color:'white',weight:1.6,fillOpacity:1,fillColor:colors[k]})
    .bindTooltip(esc(n)).on('click',()=>popup(p)).addTo(points)
  }
 }
 function popup([k,y,x,n,info,,links]){
  L.popup().setLatLng([y,x]).setContent(`<b>${esc(n)}</b><br>${esc(info||links.map(i=>i+' '+routes[i][1]).join(' · '))}`).openOn(map)
 }
 function show(){
  if(!origin){
   near.innerHTML='<small>TORONTO, ON</small><h2>158 neighbourhoods</h2><p>Hover for a quick look. Select an area or search a home address to see nearby places.</p><p>Zoom in for more names, routes and stops.</p>'
   for(const n of ['Annex','The Beaches','High Park North','Danforth','Trinity-Bellwoods']){
    const b=document.createElement('button')
    b.textContent=n+' →'
    b.onclick=()=>select(n)
    near.append(b)
   }
   return
  }
  const arr=locationName?places.filter(p=>map.distance(origin,[p[1],p[2]])<=1000):byArea[selected]
  const dist=p=>map.distance(origin,[p[1],p[2]])
  arr.sort((a,b)=>dist(a)-dist(b))
  near.innerHTML=`<small>${postal?'APPROXIMATE POSTAL AREA':locationName?'WITHIN 1 KM':'NEIGHBOURHOOD'}</small><h2>${esc(locationName||selected)}</h2>
   ${selected?`<a href="${link(selected)}">${esc(selected)} · Reviews →</a>`:''}
   <p>${postal?'Within 1 km of the postal centre. Enter a street address to locate a home.':locationName?'Straight-line distances from this address':'Distances from a central point in the area'}</p>`
  if(locationName){
   const controls=document.createElement('div')
   controls.className='locationTools'
   controls.innerHTML='<button>Recenter</button><button>Neighbourhood</button>'
   controls.firstChild.onclick=()=>map.setView(origin,postal?16:16.75)
   controls.lastChild.disabled=!selected
   controls.lastChild.onclick=()=>map.fitBounds(boundaries[selected].getBounds(),{padding:[15,15]})
   near.append(controls)
   if(!postal){
    const [lat,lng]=origin
    const params=new URLSearchParams({ZoomLevel:18,Center:lat+','+lng,LatitudeMax:lat+.0016,LatitudeMin:lat-.0016,LongitudeMax:lng+.002,LongitudeMin:lng-.002,GeoName:locationName+', Toronto, ON',PropertyTypeGroupID:1,TransactionTypeId:2})
    const property=document.createElement('a')
    property.className='property'
    property.target='_blank'
    property.rel='noopener noreferrer'
    property.href='https://www.realtor.ca/map#'+params.toString().replaceAll('+','%20')
    property.textContent='Listings near '+locationName+' on REALTOR.ca ↗'
    near.append(property)
   }
   const hint=document.createElement('p')
   hint.textContent='Choose “Add a note”, then tap a spot. Open a yellow pin to vote.'
   near.append(hint)
  }
  for(const k of [6,0,1,2,3,4,5,7]){
   const t=types[k]
   if(!active[k])continue
   const items=arr.filter(p=>p[0]===k)
   const group=document.createElement('details')
   group.innerHTML=`<summary style="--ink:${colors[k]}">${t} · ${items.length}${k===2?' platforms':k>=3&&k<=5?' stops':''}</summary>`
   group.open=k===6&&!!items.length
   if(k===6)group.className='parkList'
   if(!items.length)group.append('No listings in this area.')
   for(const p of items){
    const b=document.createElement('button')
    b.textContent=p[3].replace(/'S\b/g,"'s")+' · '+Math.round(dist(p))+' m'
    if(p[4]){
     const extra=document.createElement('small')
     extra.textContent=p[4]
     b.append(extra)
    }
    b.onclick=()=>{map.setView([p[1],p[2]],16);popup(p)}
    group.append(b)
   }
   near.append(group)
   for(const i of ids(items)){
    const b=document.createElement('button')
    b.className='routeTag'
    b.style.background=focused===i?colors[k]:''
    b.style.color=focused===i?'white':colors[k]
    b.textContent=i
    b.title=i+' '+routes[i][1]
    b.onclick=()=>{focused=focused===i?'':i;draw();show()}
    near.append(b)
   }
   if(focused&&ids(items).includes(focused)){
    const line=document.createElement('p')
    line.textContent=focused+' · '+routes[focused][1]+' · Select again to clear'
    near.append(line)
   }
  }
  near.scrollTop=0
 }
 function select(n='',pt=null,label='',isPostal=false){
  notes.reset()
  postal=isPostal
  hide()
  choices.hidden=true
  focused=''
  map.closePopup()
  pin?.remove()
  selected=n
  locationName=label
  el(".exploreTop h2").textContent=n||(pt?"Toronto address":"Explore Toronto")
  input.blur()
  origin=pt||centres[n]
  input.value=label||n
  const prev=map.getZoom()
  if(pt){
   pin=L.marker(pt,{zIndexOffset:3000,icon:L.divIcon({className:postal?'homePin postal':'homePin',html:postal?'≈':'⌂',iconSize:[36,36]})}).addTo(map).bindTooltip(esc(label),{permanent:true,direction:'top',offset:[0,-18],className:'pinText'})
   map.setView(pt,postal?16:16.75)
  }else map.fitBounds(n?boundaries[n].getBounds():bounds,{padding:[12,12],maxZoom:16})
  if(prev===map.getZoom())draw()
  show()
 }
 function choose(row){
  if(row.type==='area')return select(row.label)
  const pt=[row.y,row.x]
  select(areaAt(pt),pt,row.label,row.type==='postal')
 }
 const hide=bindSearch(el('#locate'),choices,names,choose)
 panel.onpointerdown=e=>{if(!e.target.closest('#locate'))hide()}
 el('#reset').onclick=()=>select()
 panel.querySelectorAll('#layers input').forEach((box,k)=>box.onchange=()=>{
  active[k]=box.checked
  focused=''
  map.closePopup()
  draw()
  show()
 })
 map.on('moveend',draw)
 if(typeof query==="string")select(query)
 else choose(query)
 return ()=>{notes.destroy();hide();map.remove()}
}
