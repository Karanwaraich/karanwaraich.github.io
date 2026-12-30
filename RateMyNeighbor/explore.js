import {report} from './discover.js'
import {safetyData,population,policeLayer} from './safety.js'
import {rememberHome} from './buyer.js'
import {festivals} from './events.js'
import {activity} from './activity.js'
import {attachNotes} from './notes.js'
import {regionLayers} from './regional.js'
import {bindSearch,directory,villages,lakes} from './lookup.js'
import {landscape} from './land.js'
const types=['Schools','Groceries','Subway','LRT','Streetcar','Bus','Parks','Recreation','Rail']
const colors=['#6244aa','#128151','#ad7100','#007e92','#ce353f','#255fc4','#387b24','#ad4775','#185156']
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
 panel.textContent='Loading map…'
 const tpsPromise=safetyData()
 const [{areas,centres,places,routes},[parks,greens,water],tiles,region]=await Promise.all([data('city'),data('land'),data('tiles'),data('region')])
 Object.assign(areas,region.areas)
 Object.assign(centres,region.centres)
 places.push(...region.places)
 tiles.push(...region.blocks.map(k=>'block'+k))
 const areaAt=pt=>names.find(n=>boundaries[n].getBounds().contains(pt)&&areas[n].coordinates.some(poly=>contains(pt,poly[0])&&!poly.slice(1).some(r=>contains(pt,r))))
 const tps=await tpsPromise
 if(!panel.isConnected)return
 const names=Object.keys(areas).sort((a,b)=>Number(!!directory[b])-Number(!!directory[a])||a.length-b.length)
 const el=s=>panel.querySelector(s)
 panel.innerHTML=`<div class="exploreTop"><h2>Explore Toronto</h2>
 <form id="locate"><input aria-label="Address, postal code or neighbourhood" placeholder="Address, postal code or neighbourhood" autocomplete="off"><button>Search</button><div id="choices" hidden></div></form></div>
 <div class="briefBar"><button>← Back to map</button><select aria-label="Jump to report section"><option disabled selected>Jump to section</option><option value="#addressLead">Summary</option><option value=".houseFacts">Property</option><option value=".atlasGrid">Map</option><option value=".daily">Nearby places</option><option value=".exposure">Infrastructure</option><option value=".costPlan">Ownership costs</option><option value=".comparison">Compare homes</option><option value=".safetyFacts">Reported crime</option><option value=".marketFacts">Market history</option><option value=".reportFilings">Construction</option><option value=".briefEnd">Due diligence</option></select><button disabled>Print / Save PDF</button></div>
 <div id="addressLead" hidden></div>
 <div id="mapModes"><button data-mode="layers">Places</button><button data-mode="activity">Permits</button><button data-mode="calendar">Events</button><button data-mode="crime">Crime</button><button id="reset">Full GTA</button></div>
 <div id="layers" hidden>${types.map((t,i)=>`<label style="--ink:${colors[i]}"><input type="checkbox" ${[2,3,6].includes(i)?"checked":""}>${t}</label>`).join('')}</div>
 <div id="activity" hidden></div><div id="calendar" hidden></div><div id="crime" hidden></div>
 <div class="atlasGrid"><div id="city" aria-label="Interactive GTA map"></div><aside id="near"></aside></div>
 <div id="propertyReport" hidden></div>
 <p class="sources">Regional streets, buildings and amenities © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>. Regional stops show locations only. City of Toronto Open Data · Postal locations adapted from Statistics Canada, National Address Register, Dec 2026 · Straight-line distances · School locations do not determine attendance boundaries. Grocery listings are partial matches from DineSafe inspections. TTC scheduled routes, Dec 20, 2026 – Jan 2, 2027. <a href="https://www.ttc.ca/routes-and-schedules">Check current service ↗</a></p>`
 const map=L.map(el('#city'),{zoomSnap:.25,minZoom:6,maxZoom:18,zoomAnimation:false,attributionControl:true})
 map.attributionControl.setPrefix(false)
 const drawLand=landscape(map,greens,water,tiles,()=>el('.sources')?.prepend('Building outlines unavailable. '))
 L.control.scale({imperial:false}).addTo(map)
 const lakeLayer=L.geoJSON(lakes,{interactive:false,pane:'land',style:{stroke:false,fillColor:'#b8def1',fillOpacity:1}})
 const regional=regionLayers(map,region,data,()=>{if(panel.isConnected)el('.sources').textContent='Regional streets unavailable. Reload to retry.'})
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
 function drawRoads(z,view,boxes,source=roads){
  if(source===roads)streets.clearLayers()
  if(z<11)return
  const lines=types.map(()=>[])
  const named=new Set()
  const {lat:s,lng:w}=view.getSouthWest(),{lat:n,lng:e}=view.getNorthEast()
  for(const [kind,name,line] of source){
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
 const active=types.map((_,i)=>[2,3,6].includes(i))
 const boundaries={},labels=L.layerGroup().addTo(map),points=L.layerGroup().addTo(map),tracks=L.layerGroup().addTo(map)
 const bounds=L.latLngBounds([])
 let selected='',origin,pin,locationName='',focused='',postal=false,community=false
 const byArea=Object.fromEntries(names.map(n=>[n,[]]))
 for(const p of places)byArea[p[5]]?.push(p)
 const style=n=>crimeOn()?{weight:selected===n?3:1,color:"#62434b",fillColor:statsFor(n)?.color||"#ddd",fillOpacity:statsFor(n)?.72:.1}:({weight:n===selected?3:!directory[n]&&map.getZoom()<10?.3:1,color:'#196653',fillColor:map.getZoom()<11?"#a8d9c3":"#74c394",fillOpacity:map.getZoom()>=14?.012:n===selected?.21:map.getZoom()>=13?.045:.45})
 const ids=arr=>[...new Set(arr.flatMap(p=>p[6]))].sort((a,b)=>a-b)
 function summary(n){
  const a=byArea[n]
  const pop=population(tps,n)
  const title='<b>'+esc(n)+'</b><br>'+(pop?pop+'<br>':'')
  if(crimeOn())return title+police.description(n)
  return title+`${a.filter(p=>p[0]===0).length} schools · ${a.filter(p=>p[0]===6).length} parks · ${a.filter(p=>p[0]===1).length} grocery listings<br>${directory[n]?a.filter(p=>p[0]===5).length+' bus stops':ids(a).length+' TTC routes with stops'}`
 }
 const police=policeLayer(tps,el('#crime'))
 let mode=''
 const crimeOn=()=>mode==='crime'&&police
 const statsFor=n=>crimeOn()?police.stats(n):null
 function switchMode(next){
  mode=next===mode?'':next
  for(const button of panel.querySelectorAll('[data-mode]')){
   const key=button.dataset.mode
   button.setAttribute('aria-pressed',String(mode===key))
   el('#'+key).hidden=mode!==key
  }
  map.closePopup()
  focused=''
  if(mode!=='activity'){
   for(const box of panel.querySelectorAll('#activity input:checked'))box.click()
  }else if(!el('#activity input:checked'))el('#activity input').click()
  if(el('#festivals').checked!==(mode==='calendar'))el('#festivals').click()
  draw()
  show()
 }
 for(const button of panel.querySelectorAll('[data-mode]'))button.onclick=()=>switchMode(button.dataset.mode)
 if(police)police.select.onchange=()=>{draw();show()}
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
  layer.on('mouseover',()=>layer.setStyle({fillOpacity:crimeOn()?.85:map.getZoom()>=14?.04:.36}))
  layer.on('mouseout',()=>layer.setStyle(style(n)))
  layer.on('click',()=>{if(!panel.classList.contains('reading')&&!notes.placing&&(!locationName||n!==selected))select(n)})
 }
 for(const park of parks){
  park[5]=areaAt([park[1],park[2]])||''
  byArea[park[5]]?.push(park)
  places.push(park)
 }
 function draw(){
  if(!panel.isConnected)return
  drawLand(active[6])
  points.clearLayers()
  tracks.clearLayers()
  labels.clearLayers()
  const z=map.getZoom(),view=map.getBounds(),boxes=[]
  if(z<12)lakeLayer.addTo(map)
  else lakeLayer.remove()
  for(const n of names)boundaries[n].setStyle(style(n))
  const labelsToShow=names.filter(n=>directory[n]||z>=10).map(n=>[n,...centres[n]])
  if(z<10)labelsToShow.unshift(['Toronto',43.704,-79.399])
  if(z>=12)for(const [name,,y,x] of villages)labelsToShow.push([name,y,x])
  for(const [n,lat,lng] of labelsToShow){
   if(!view.contains([lat,lng]))continue
   const {x,y}=map.latLngToContainerPoint([lat,lng])
   const w=n.length*3.6+6
   if(x<w||x>map.getSize().x-w||y<10||y>map.getSize().y-10)continue
   if(boxes.some(([a,b,c])=>Math.abs(x-a)<w+c&&Math.abs(y-b)<19))continue
   boxes.push([x,y,w])
   L.marker([lat,lng],{interactive:false,keyboard:false,icon:L.divIcon({className:'district',html:esc(n),iconSize:[w*2,16]})}).addTo(labels)
  }
  drawRoads(z,view,boxes)
  regional(z,view,active[6],drawRoads,boxes)
  if(mode&&mode!=='layers')return
  for(const [id,[k,name,paths]] of Object.entries(routes)){
   if(!active[k]||(focused?focused!==id:z<(k===5?14:k===4?14:13)))continue
   L.polyline(paths,{color:colors[k],weight:focused?5:k===5?2:4,opacity:focused?.9:.52,interactive:false}).addTo(tracks)
  }
  for(const p of places){
   const [k,y,x,n]=p
   if(!active[k]||!view.contains([y,x])||z<([13,13,11.5,12,14,15,13,14,11][k])&&!(focused&&p[6].includes(focused)))continue
   if(focused&&k>=2&&k<6&&!p[6].includes(focused))continue
   if(k>=6||z>=16&&k<=1){
    const title=esc(n.replace(/'S\b/g,"'s"))
    const pos=map.latLngToContainerPoint([y,x])
    const w=Math.min(85,n.length*3.15+6)
    const label=z>=15&&!boxes.some(([a,b,c])=>Math.abs(pos.x-a)<w+c&&Math.abs(pos.y-b)<29)
    if(label)boxes.push([pos.x,pos.y,w])
    L.marker([y,x],{title:n,icon:L.divIcon({className:'place',iconSize:[20,20],html:`<span style="background:${colors[k]}">${['S','G','','','','','♣','R','T'][k]}</span>${label?'<b>'+title+'</b>':''}`})}).bindTooltip(title).on('click',()=>popup(p)).addTo(points)
    continue
   }
   L.circleMarker([y,x],{radius:k>=4?5:7,color:'white',weight:1.6,fillOpacity:1,fillColor:colors[k]})
    .bindTooltip(esc(n)).on('click',()=>popup(p)).addTo(points)
  }
 }
 function popup([k,y,x,n,info,,links]){
  L.popup().setLatLng([y,x]).setContent(`<b>${esc(n)}</b><br>${esc(info||links.map(i=>i+' '+routes[i][1]).join(' · '))}`).openOn(map)
 }
 const torontoView=L.latLngBounds([43.625,-79.51],[43.81,-79.27])
 let cityView=true
 let radius=1000,ring
 const drafts=new Map()
 let previousView,propertyFile
 const bar=el('.briefBar')
 function fullReport(){
  if(!origin||panel.classList.contains('reading'))return
  previousView={centre:map.getCenter(),zoom:map.getZoom(),scroll:window.scrollY,focus:document.activeElement}
  panel.classList.add('reading')
  map.closePopup()
  map.invalidateSize({animate:false})
  map.fitBounds(L.latLng(origin).toBounds(radius*2),{animate:false,padding:[8,8]})
  bar.querySelector('select').selectedIndex=0
  el('.briefTitle h1').focus({preventScroll:true})
  window.scrollTo(0,0)
 }
 function returnToMap(){
  if(!previousView)return
  el('.presenter')?.remove()
  panel.classList.remove('reading')
  map.invalidateSize({animate:false})
  map.setView(previousView.centre,previousView.zoom,{animate:false})
  previousView.focus?.focus({preventScroll:true})
  window.scrollTo(0,previousView.scroll)
  previousView=null
 }
 bar.firstElementChild.onclick=returnToMap
 bar.lastElementChild.onclick=()=>window.print()
 bar.querySelector('select').onchange=e=>{
  const target=el(e.target.value)
  target?.scrollIntoView({block:'start'})
  e.target.selectedIndex=0
 }
 function escapeReport(e){if(e.key==='Escape'&&previousView)returnToMap()}
 window.addEventListener('keydown',escapeReport)
 async function propertyAt(label,point){
  const key='house'+label[0]
  if(propertyFile?.key!==key)propertyFile={key,rows:data(key)}
  const rows=await propertyFile.rows
  return rows[label+'|'+point.map(v=>v.toFixed(6)).join(',')]
 }
 function show(){
  el('.atlasGrid').classList.remove('omitBrief')
  const lead=el('#addressLead'),body=el('#propertyReport')
  lead.hidden=body.hidden=!locationName||community
  panel.classList.toggle('hasReport',!lead.hidden)
  lead.replaceChildren()
  body.replaceChildren()
  if(!origin&&crimeOn()){
   near.innerHTML='<small>TORONTO POLICE SERVICE</small><h2>'+esc(police.select.value)+'</h2><p>Choose a neighbourhood for its report count and population. Darker shading means more reports per 1,000 residents.</p><p>Totals cover '+tps.start+' to '+tps.end+'. Grey areas are outside Toronto.</p>'
   return
  }
  if(!origin){
   near.innerHTML=cityView
    ? '<small>TORONTO &amp; NORTH YORK</small><h2>Explore neighbourhoods</h2><p>Choose a neighbourhood or search a home address to see nearby places.</p><p>Use Full GTA to see the wider region.</p>'
    : '<small>GREATER TORONTO AREA</small><h2>25 municipalities</h2><p>Hover for a quick look. Select an area or search a home address to see nearby places.</p><p>Zoom in for more names, routes and stops.</p>'
   for(const n of cityView?['Annex','The Beaches','North Riverdale','Willowdale West','Bayview Village','High Park North']:['Toronto','Mississauga','Brampton','Markham','Oakville','Oshawa']){
    const b=document.createElement('button')
    b.textContent=n+' →'
    b.onclick=()=>n==='Toronto'?select():select(n)
    near.append(b)
   }
   return
  }
  const arr=locationName?places.filter(p=>map.distance(origin,[p[1],p[2]])<=radius):byArea[selected]
  const dist=p=>map.distance(origin,[p[1],p[2]])
  arr.sort((a,b)=>dist(a)-dist(b))
  near.innerHTML=`<small>${community?'COMMUNITY MARKER':postal?'APPROXIMATE POSTAL AREA':locationName?'NEAR THIS ADDRESS':directory[selected]?'REGIONAL AREA':'NEIGHBOURHOOD'}</small><h2>${esc(locationName||selected)}</h2>
   ${population(tps,selected)?`<p class="popLine">${population(tps,selected)}</p>`:''}
   ${crimeOn()?`<p class="crimeSummary">${police.description(selected)}</p>`:''}
   ${selected?`<a href="${link(selected)}">${esc(selected)} · Local guide →</a>`:''}
   <p>${community?'Distances from this community marker. Guides cover the municipality.':postal?'Distances from the postal centre. Enter a street address to locate a home.':locationName?'Straight-line distances from this address':'Distances from a central point in the area'}</p>`
  if(locationName){
   const controls=document.createElement('div')
   controls.className='locationTools'
   controls.innerHTML='<button>Recenter</button><button>Neighbourhood</button>'
   controls.firstChild.onclick=()=>map.setView(origin,community?14:postal?16:16.75)
   controls.lastChild.disabled=!selected
   controls.lastChild.onclick=()=>map.fitBounds(boundaries[selected].getBounds(),{padding:[15,15]})
   near.append(controls)
   if(!community){
    const options=document.createElement('div')
    options.className='reach'
    options.innerHTML='<label>Nearby radius<select aria-label="Nearby radius"><option value="500">500 m</option><option value="1000">1 km</option><option value="2000">2 km</option></select></label><button>Full report →</button>'
    const selectRadius=options.querySelector('select')
    selectRadius.value=radius
    selectRadius.onchange=()=>{
     radius=Number(selectRadius.value)
     ring?.remove()
     ring=L.circle(origin,{interactive:false,radius,color:'#244faf',dashArray:'6 6',weight:2,fillOpacity:.035}).addTo(map)
     map.fitBounds(ring.getBounds(),{padding:[12,12]})
     show()
    }
    options.querySelector('button').onclick=fullReport
    const centre=origin
    const identity=locationName+'|'+centre.join(',')
    if(!drafts.has(identity))drafts.set(identity,{})
    report({lead,body,bar,fullReport,propertyAt,centre,draft:drafts.get(identity),postcode:homeRow?.postcode,address:locationName,name:selected,items:arr,dist,radius,tps,postal,routes,regional:!!directory[selected],link,
     distance:(y,x)=>map.distance(centre,[y,x]),
     locate:p=>{
      el('#city').scrollIntoView({block:'center'})
      map.setView([p[1],p[2]],16.5)
      popup(p)
     }
    })
    near.append(options)
   }
   if(!postal&&!community){
    const [lat,lng]=origin
    const params=new URLSearchParams({ZoomLevel:18,Center:lat+','+lng,LatitudeMax:lat+.0016,LatitudeMin:lat-.0016,LongitudeMax:lng+.002,LongitudeMin:lng-.002,GeoName:locationName+', '+(directory[selected]?selected:'Toronto')+', ON',PropertyTypeGroupID:1,TransactionTypeId:2})
    const property=document.createElement('a')
    property.className='property'
    property.target='_blank'
    property.rel='noopener noreferrer'
    property.href='https://www.realtor.ca/map#'+params.toString().replaceAll('+','%20')
    property.textContent='Listings near '+locationName+' on REALTOR.ca ↗'
    if(homeRow){
     const calc=document.createElement('a')
     calc.className='property'
     calc.href='#calculator'
     calc.textContent='Estimate ownership costs →'
     calc.onclick=()=>rememberHome(homeRow)
     near.append(calc)
    }
    near.append(property)
   }
   const hint=document.createElement('p')
   hint.textContent='Choose “Add a note”, then tap a spot. Open a yellow pin to read a local note.'
   near.append(hint)
  }
  if(directory[selected]){
   const network={Peel:[['MiWay','www.mississauga.ca/miway/'],['Brampton Transit','www.brampton.ca/EN/residents/transit/Pages/Home.aspx']],York:[['YRT','www.yrt.ca']],Durham:[['Durham Region Transit','www.durhamregiontransit.com']],Halton:[['Oakville Transit','www.oakvilletransit.ca'],['Burlington Transit','www.burlington.ca/en/transit/transit.aspx'],['Milton Transit','www.milton.ca/en/living-in-milton/milton-transit.aspx']]}
   const links=document.createElement('p')
   links.textContent='Check routes and schedules'
   for(const [name,host] of [...network[directory[selected]],['GO Transit','www.gotransit.com']]){
    const a=document.createElement('a')
    a.href='https://'+host
    a.textContent=name+' ↗'
    a.target='_blank'
    a.rel='noopener noreferrer'
    links.append(document.createElement('br'),a)
   }
   near.append(links)
  }
  for(const k of [6,0,1,2,3,4,5,8,7]){
   const t=types[k]
   if(!active[k])continue
   const items=arr.filter(p=>p[0]===k)
   const group=document.createElement('details')
   group.innerHTML=`<summary style="--ink:${colors[k]}">${t} · ${items.length}${k===2?' platforms':k===8||k>=3&&k<=5?' stops':''}</summary>`
   group.open=false
   if(k===6)group.className='parkList'
   if(!items.length)group.append('No listings in this area.')
   for(const p of items.slice(0,50)){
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
   if(items.length>50)group.append('Showing the nearest 50. Search an address for local results.')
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
 function select(n='',pt=null,label='',isPostal=false,isCommunity=false,wide=false){
  ring?.remove()
  radius=1000
  cityView=!wide
  community=isCommunity
  notes.reset()
  postal=isPostal
  hide()
  choices.hidden=true
  focused=''
  map.closePopup()
  pin?.remove()
  selected=n
  locationName=label
  el(".exploreTop h2").textContent=n||(pt?"GTA address":cityView?"Explore Toronto":"Explore the GTA")
  input.blur()
  origin=pt||centres[n]
  input.value=pt&&homeRow?.postcode?label+', '+homeRow.postcode:label||n
  const prev=map.getZoom()
  if(pt){
   pin=L.marker(pt,{zIndexOffset:3000,icon:L.divIcon({className:postal?'homePin postal':'homePin',html:community?'●':postal?'≈':'⌂',iconSize:[36,36]})}).addTo(map).bindTooltip(esc(label),{permanent:true,direction:'top',offset:[0,-18],className:'pinText'})
   map.setView(pt,community?14:postal?16:16.75)
  }else map.fitBounds(n?boundaries[n].getBounds():cityView?torontoView:bounds,{padding:[12,12],maxZoom:16})
  if(prev===map.getZoom())draw()
  show()
 }
 let homeRow
 function choose(row){
  homeRow=row.type==='home'?row:null
  if(row.type==='city'){select();return}
  if(row.type==='area')return select(row.label)
  const pt=[row.y,row.x]
  select(directory[row.info]?row.info:areaAt(pt),pt,row.label,row.type==='postal',row.type==='community')
 }
 const hide=bindSearch(el('#locate'),choices,names,choose)
 panel.onpointerdown=e=>{if(!e.target.closest('#locate'))hide()}
 el('#reset').onclick=()=>select('',null,'',false,false,true)
 panel.querySelectorAll('#layers input').forEach((box,k)=>box.onchange=()=>{
  active[k]=box.checked
  focused=''
  map.closePopup()
  draw()
  show()
 })
 const stopEvents=festivals(map,el('#calendar'))
 const stopActivity=activity(map,el('#activity'))
 map.on('moveend',draw)
 if(typeof query==="string")select(query)
 else choose(query)
 let prior
 function preparePrint(){
  if(!panel.classList.contains('hasReport'))return
  prior=[map.getCenter(),map.getZoom()]
  panel.classList.add('printing')
  map.invalidateSize({animate:false})
  map.fitBounds(L.latLng(origin).toBounds(radius*2),{animate:false})
  draw()
 }
 function restoreMap(){
  if(!prior)return
  panel.classList.remove('printing')
  map.invalidateSize({animate:false})
  map.setView(...prior,{animate:false})
  prior=null
 }
 window.addEventListener('beforeprint',preparePrint)
 window.addEventListener('afterprint',restoreMap)
 return ()=>{
  window.removeEventListener('keydown',escapeReport)
  window.removeEventListener('beforeprint',preparePrint)
  window.removeEventListener('afterprint',restoreMap)
  map.off("moveend",draw);stopEvents();stopActivity();notes.destroy();hide();map.remove()}
}
