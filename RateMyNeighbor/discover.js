import {access} from './access.js'
import {guides} from './guides.js'
import {reviewsByArea} from './areaReviews.js'
import {population} from './safety.js'

const measures=['Transit · 400 m','Parks · 500 m','Schools · 800 m','Groceries · 1 km']
export function finder(panel,focus,link,compare){
 panel.innerHTML=`<div class="eyeline">Toronto &amp; North York</div><h1>What matters near home?</h1>
 <p>Choose your priorities to rank ${focus.length} neighbourhoods. Each percentage shows how many sampled postal centres have a mapped destination within the distance shown.</p>
 <div id="priority">${measures.map((m,i)=>`<label><input type="checkbox" ${i<2?'checked':''}>${m}</label>`).join('')}</div>
 <p class="fine">Coverage is the average of your selected percentages. Distances are straight lines. School proximity does not establish eligibility.</p>
 <div class="shortline"><label><input type="checkbox" id="onlySaved"> Shortlist only</label><a id="compareSaved" href="#compare" hidden>Compare top two saved →</a><span role="status"></span></div>
 <div id="ranked"></div><button id="expandList">Show more</button>`
 let saved=new Set()
 try{saved=new Set(JSON.parse(localStorage.getItem('rmn.saved')||'[]').filter(n=>focus.includes(n)))}catch{}
 const $=s=>panel.querySelector(s)
 const boxes=[...panel.querySelectorAll('#priority input')]
 let limit=9,stored=true
 function render(){
  const selected=boxes.map((b,i)=>b.checked?i:-1).filter(i=>i>=0)
  const coverage=n=>selected.reduce((v,i)=>v+access[n][1+i],0)/selected.length
  const rows=focus.filter(n=>!$('#onlySaved').checked||saved.has(n))
  rows.sort((a,b)=>coverage(b)-coverage(a)||a.localeCompare(b))
  $('.shortline span').textContent=saved.size+' saved '+(stored?'on this device':'for this visit')
  const shortlist=rows.filter(n=>saved.has(n)).slice(0,2)
  $('#compareSaved').hidden=shortlist.length<2||!selected.length
  $('#compareSaved').onclick=()=>compare(shortlist)
  $('#expandList').hidden=!selected.length||rows.length<=limit
  $('#ranked').innerHTML=!selected.length?'Choose at least one priority.':rows.slice(0,limit).map(n=>`<section>
   <div class="match">${Math.round(coverage(n))}% average coverage</div>
   <h2><a href="${link(n)}">${n} →</a></h2>
   ${selected.map(i=>`<div class="measure"><span>${measures[i]}</span><b>${access[n][1+i]}%</b></div>`).join('')}
   <button data-save="${focus.indexOf(n)}" aria-pressed="${saved.has(n)}">${saved.has(n)?'Saved ✓':'+ Shortlist'}</button></section>`).join('')||'Your shortlist is empty. Turn off Shortlist only to browse all results.'
 }
 panel.onchange=()=>{limit=9;render()}
 $('#expandList').onclick=()=>{limit+=9;render()}
 $('#ranked').onclick=e=>{
  const b=e.target.closest('[data-save]')
  if(!b)return
  const n=focus[Number(b.dataset.save)]
  if(saved.has(n))saved.delete(n)
  else saved.add(n)
  try{localStorage.setItem('rmn.saved',JSON.stringify([...saved]))}catch{stored=false}
  render()
  $('#ranked button[data-save="'+b.dataset.save+'"]')?.focus({preventScroll:true})
 }
 render()
}
import {data} from './briefing.js'

const feeds=new Map()
function feed(file){
 if(!feeds.has(file))feeds.set(file,data(file).catch(error=>{feeds.delete(file);throw error}))
 return feeds.get(file)
}
const clean=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const external=(href,title)=>/^https:\/\//.test(href)?'<a target="_blank" rel="noopener noreferrer" href="'+clean(href)+'">'+clean(title)+' ↗</a>':clean(title)
const metres=d=>Math.round(d).toLocaleString('en-CA')+' m'
const bulletList=rows=>'<ul>'+rows.map(row=>'<li>'+clean(row)+'</li>').join('')+'</ul>'
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Toronto'}).format(new Date())

// Dated Zolo price-band chart values. Each pair is December 2025, December 2026.
const markets={
 Toronto:['','Nov 28 – Dec 26',37,[[99,43],[39,41],[40,37],[33,36],[34,32],[34,30]]],
 'The Beaches':['the-beaches/','Oct 29 – Dec 24',25,[,,, [15,52],[13,20]]],
 Annex:['annex/','Oct 30 – Dec 25',31,[,,[28,40],[35,36],[25,23]]],
 'East Willowdale':['willowdale-east/','Oct 29 – Dec 24',40,[,[30,38],[32,47],[41,47],[33,29]]]
}
function marketHistory(name,regional){
 const key=Object.hasOwn(markets,name)?name:'Toronto'
 const [slug,period,days,bands]=markets[key]
 const labels=['Under $250k','$250k–500k','$500k–750k','$750k–1M','$1M–2.5M','$2.5M–3M']
 return `<h3>Days on market</h3>
 <p>GTA homes averaged <strong>35 days per listing</strong> in November 2026 and <strong>54 days per property</strong> including relistings. ${external("https://wowa.ca/toronto-housing-market","WOWA market report")}</p>
 ${regional?'':`<p><strong>${key==='East Willowdale'?'Willowdale East':key==='Toronto'?'Toronto citywide':key} · ${days} days</strong> median for ${period}, 2026. ${external('https://www.zolo.ca/toronto-real-estate/'+slug+'trends','Zolo trends')}</p>
 <table><caption>Historical days on market by price · ${key==='East Willowdale'?'Willowdale East':key}</caption>
 <thead><tr><th>Price</th><th>Dec 2025</th><th>Dec 2026</th></tr></thead>
 <tbody>${bands.map(([prior,current],i)=>`<tr><td>${labels[i]}</td><td>${prior}</td><td>${current}</td></tr>`).join('')}</tbody></table>`}
 <small>Market snapshots only. Boundaries and the mix of sales vary. Ask your realtor for this home’s MLS listing and relisting dates.</small>`
}
function filings(snapshot,distance,address,postal,radius){
 const normalize=s=>s.trim().toUpperCase().replaceAll('.','').replace(/\s+/g,' ')
 const lines=snapshot.layers.map((rows,i)=>{
  const exact=[],near=[]
  for(const [y,x,street,date,state,ref,work] of rows){
   const d=distance(y,x)
   const match=!postal&&normalize(street)===normalize(address)
   if(!match&&d>radius)continue
   const line=[street,i?'Development application':work,state,date,ref].filter(Boolean).join(' · ')
   if(match)exact.push(line)
   else near.push({d,line})
  }
  near.sort((a,b)=>Number(/demolition|new building|addition/i.test(b.line))-Number(/demolition|new building|addition/i.test(a.line))||a.d-b.d)
  return `<h4>${i?'Development applications':'Building permits'}</h4>
  ${postal?'':'<strong>Address matches · '+exact.length+'</strong>'+bulletList(exact)}
  <strong>Nearby · ${near.length}</strong>${bulletList(near.slice(0,3).map(({line,d})=>metres(d)+' · '+line))}`
 })
 return `<h3>Construction & planning</h3><small>City of Toronto · ${clean(snapshot.since)} to ${clean(snapshot.updated)} · Up to three nearby records per type. Demolitions, new buildings and additions appear first. Street text can miss alternate names or units. Confirm status with the City before relying on a match.</small>${lines.join('')}`
}
// Listing information stays in this map session. Values are rendered as text only.
const listingFields=['Asking price','Bedrooms','Bathrooms','Interior area','Lot dimensions','Year built','Parking','Annual tax','Previous sale price','Previous sale date','Original list price','Relisting history','Past tax bills','Lot orientation','Comparable sale 1','Comparable sale 2','Comparable sale 3']
function listingEditor(container,draft){
 const details=document.createElement('details')
 details.className='listingFields'
 details.innerHTML='<summary>Add or edit listing details</summary><p>Use the listing sheet or seller disclosure. Supply numeric CAD prices for comparable sales within 1 km and verify dates and distances with your agent. Include units and currency. Entries stay in this tab until you leave the map and appear in the PDF.</p><div></div>'
 const output=document.createElement('div')
 const render=()=>{
  const values=listingFields.filter(k=>draft[k])
  output.innerHTML=values.length?'<h4>Listing details · supplied by reader</h4>'+factGrid(values.map(k=>[k,draft[k]])):''
 }
 for(const key of listingFields){
  const label=document.createElement('label')
  label.textContent=key
  const field=document.createElement('input')
  field.maxLength=45
  field.autocomplete='off'
  field.value=draft[key]||''
  field.oninput=()=>{draft[key]=field.value.trim();render()}
  label.append(field)
  details.querySelector('div').append(label)
 }
 render()
 container.append(output,details)
}
function factGrid(rows){
 return '<dl class="propertyGrid">'+rows.map(([k,v])=>`<div><dt>${clean(k)}</dt><dd>${clean(v)}</dd></div>`).join('')+'</dl>'
}
function propertyFacts(record,regional){
 if(!record)return '<p>'+(regional?'Toronto building records do not cover this address.':'No matching municipal property record in this snapshot.')+'</p>'
 const [ward,roof,permit,rental,zone,regulated,flood,heritage]=record
 const rows=[]
 if(typeof flood==='boolean'){
  rows.push(['Zoning by-law',zone||'Verify with City'],['Heritage register',heritage||'No exact address match'],['TRCA floodplain',flood?'Point intersects · request review':'No point intersection'],['TRCA regulated area',regulated?'Point intersects · check permissions':'No point intersection'])
 }
 if(ward)rows.push(['Toronto ward',ward])
 if(roof)rows.push(['Mapped roof outline',roof.toLocaleString('en-CA')+' m²'])
 if(permit)rows.push(['Structure in permit',permit[1]],['Application reference',permit[2]+' · '+permit[0]])
 if(rental)for(const [i,title] of ['Registered year built','Confirmed storeys','Confirmed units'].entries()){
  if(Number(rental[i])>0)rows.push([title,rental[i]])
 }
 return (rows.length?factGrid(rows):'<p>No building characteristics verified at this address.</p>')+
 '<small>Toronto zoning, heritage register and Toronto and Region Conservation Authority mapped areas · December 2026 screen. Approximate civic point only. Other parts of a parcel may intersect. Check <a href="https://trca.ca/conservation/flood-risk-management/flood-plain-map-viewer/" target="_blank" rel="noreferrer">TRCA maps ↗</a> and <a href="https://www.toronto.ca/city-government/planning-development/zoning-by-law-preliminary-zoning-reviews/" target="_blank" rel="noreferrer">zoning permissions ↗</a>. A missing match does not rule out restrictions, sewer backup or flood risk.</small>'+
 (roof?'<small>The City roof outline contains the address point. It may span attached homes or cover part of a complex. Interior and lot sizes require separate confirmation.</small>':'')+
 (permit?'<small>The latest dated structure description in the active permit file may reflect proposed work. Check the current building configuration.</small>':'')+
 (rental?'<small>Apartment registration describes the building as a whole.</small>':'')
}
function briefIntro({address,name,postcode,radius,postal,items,groups,dist,guide,area,tps}){
 const stop=items.find(p=>[2,3,4,5,8].includes(p[0]))
 const nearest=p=>p?metres(dist(p)):'—'
 const metrics=[['Nearest transit',nearest(stop)],['Nearest park',nearest(groups[6][0])],['Schools',groups[0].length],['Grocery listings',groups[1].length]]
 const services=[['transit',stop],['a park',groups[6][0]],['a school',groups[0][0]],['groceries',groups[1][0]]].filter(([,p])=>p&&dist(p)<=500).map(([label])=>label)
 const summary=services.length?'Within 500 m, the map shows '+new Intl.ListFormat('en-CA').format(services)+'.':'The map has no transit, school, park or grocery match within 500 m.'
 return `<div class="briefTitle"><div class="briefKicker">KnowMyNeighbourhood &nbsp; / &nbsp; ${postal?'Postal area':'Property'} brief</div>
 <h1 tabindex="-1">${clean(address)}</h1>
 <div>${clean([postcode,name,metres(radius)+' study radius'].filter(Boolean).join(' · '))}</div>
 <div class="briefMeta">Prepared ${today()}${area?' &nbsp; / &nbsp; '+clean(population(tps,name)):''}</div></div>
 <div class="briefSummary"><h2>Executive summary</h2>
 <p>${clean(summary)} ${clean(guide||'')}</p>
 <div class="briefMetrics">${metrics.map(([label,value])=>`<div><span>${label}</span><b>${value}</b></div>`).join('')}</div></div>`
}
export function report({lead,body,bar,fullReport,propertyAt,centre,draft,postcode,address,name,items,dist,radius,tps,postal,routes,regional,distance,locate,link}){
 const labels=['Schools','Groceries','Subway','Light rail','Streetcar','Bus','Parks','Recreation','Rail']
 const groups=labels.map((_,k)=>items.filter(p=>p[0]===k))
 const pros=[],checks=[]
 for(const [title,types,threshold] of [['Transit',[2,3,4,5,8],400],['Park',[6],500],['Groceries',[1],1000],['School',[0],800]]){
  const p=items.find(p=>types.includes(p[0]))
  if(!p)checks.push(title+' · No mapped match within '+metres(radius)+'. Check beyond the search area.')
  else {
   const d=dist(p)
   const fact=(title==='Transit'?labels[p[0]]:title)+' · '+p[3]+' is '+metres(d)+' away.'
   if(d<=threshold)pros.push(fact)
   else checks.push(fact+' Check the walking route.')
  }
 }
 if(!checks.length||groups[4][0]&&dist(groups[4][0])<120){
  const stop=groups[4][0]||groups[5][0]
  checks.push(stop?'Visit '+stop[3]+' at rush hour to check traffic and noise.':'Check crossings and park entrances along your walking route.')
 }
 if(!groups[2].length&&groups[5].length)checks.push('No subway station mapped within '+metres(radius)+'. Check transfers for your commute.')
 if(!pros.length)pros.push('No close matches for the four daily needs in this search. Expand the radius for more context.')
 const area=tps?.areas[name]
 const [guide,share,type,transit]=guides[name]||[reviewsByArea[name]]

 lead.innerHTML=`<div class="sheetHead"><strong class="pdfName">KnowMyNeighbourhood</strong><div><small>${postal?'Postal centre estimate':'Address report'} · ${today()}</small>
 <h2>${clean(address)}</h2>${clean([postcode,name,population(tps,name),metres(radius)+' radius'].filter(Boolean).join(' · '))}</div>
 <div><button>Full report →</button> <button disabled>Print / Save PDF</button></div></div>
 <div class="sheetNav"><button data-jump="#mapModes">Map</button><button data-jump=".daily">Nearby</button><button data-jump=".safetyFacts">Crime</button><button data-jump=".reportFilings">Permits</button><button data-jump=".marketFacts">Market history</button></div>
 <div class="balance"><section><h3>Pros</h3>${bulletList(pros)}</section><section><h3>Cons & things to check</h3>${bulletList(checks)}</section></div>
 <small>Straight-line estimates from the ${postal?'postal centre':'address'}. Close means transit within 400 m, parks 500 m, schools 800 m and groceries 1 km. Mapped coverage varies.</small>`
 lead.insertAdjacentHTML('afterbegin',briefIntro({address,name,postcode,radius,postal,items,groups,dist,guide,area,tps}))
 lead.insertAdjacentHTML('beforeend','<section class="houseFacts"><h2>'+(postal?'Location precision':'Property profile')+'</h2><div class="houseData"></div></section>')
 const house=lead.querySelector('.houseFacts')
 if(!postal)listingEditor(house,draft)
 async function loadHouse(){
  const slot=house.querySelector('.houseData')
  if(postal){slot.textContent='This report uses the approximate postal centre. Search a civic address for building records and listing details.';return}
  slot.textContent='Checking building records…'
  try{
   const record=regional?null:await propertyAt(address,centre)
   slot.innerHTML=propertyFacts(record,regional)
   if(record?.length>=8){
    draft.zone=record[4];draft.flood=record[6]?'Intersects':'No point match'
    const flags=[record[6]&&'Floodplain intersection',record[5]&&'Regulated area intersection',record[7]&&'Heritage register match'].filter(Boolean)
    if(flags.length)lead.querySelector('.balance section:last-child ul').insertAdjacentHTML('afterbegin',flags.map(v=>'<li>'+v+' · verify parcel boundaries and restrictions.</li>').join(''))
   }
  }
  catch{slot.textContent='Building records unavailable. Reload to retry.'}
 }
 const sheet=document.createElement('div')
 body.replaceChildren(sheet)
 sheet.innerHTML=`<section class="daily"><h3>What’s nearby</h3>
 <p>Closest mapped locations within ${metres(radius)}. Surface transit stops are grouped by new routes served. Select a place to see it on the map. Verify school eligibility with the board and transit times with the operator.</p>
 ${[0,6,1,7,2,4,5,3,8].map(k=>{
  const seen=new Set()
  const rows=groups[k].filter(p=>{
   if(![3,4,5].includes(k)||!p[6]?.length)return true
   const fresh=p[6].some(id=>!seen.has(id))
   p[6].forEach(id=>seen.add(id))
   return fresh
  })
  return `<div class="placeRow"><strong>${labels[k]} · ${rows.length}</strong><div>${rows.slice(0,3).map(p=>{
   const details=(p[6]||[]).map(id=>id+' '+(routes[id]?.[1]||'')).join(' · ')||p[4]
   return `<button data-place="${items.indexOf(p)}"><span>${clean(p[3])}${details?'<small>'+clean(details)+'</small>':''}</span><b>${metres(dist(p))}</b></button>`
  }).join('')||'No mapped match'}</div></div>`
 }).join('')}</section>
 <section class="exposure"></section><section class="plans"></section><section class="costPlan"></section><section class="comparison"></section>
 <div class="reportColumns"><div>
 <section><h3>${clean(name||'Neighbourhood')}</h3>
 ${share?`<p>In 2021, ${share}% of occupied homes were ${clean(type)}. ${transit}% of commuters used public transit.</p>`:''}
 ${name?`<a href="${clean(link(name))}">Local guide & community perspectives →</a>`:''}</section>
 <section class="safetyFacts"><h3>Reported crime</h3>${area?`<p>${clean(name)} · Toronto Police Service · ${tps.start} to ${tps.end}</p>
 <small>Whole neighbourhood counts. Reports may overlap and do not measure the risk at this home.</small>
 ${Object.entries(area.counts).map(([label,count])=>`<div class="statRow">${clean(label)}<b>${count}</b></div>`).join('')}`:'Toronto Police neighbourhood data unavailable for this search.'}</section>
 <section class="marketFacts">${marketHistory(name,regional)}</section></div>
 <div><section class="reportFilings">Loading City filings…</section></div></div>`
 sheet.insertAdjacentHTML('beforeend',`<section class="briefEnd"><h3>Before making an offer</h3><ol>
 <li>Ask for the listing history, survey and current tax bill. Compare the stated floor area with measured plans.</li>
 <li>Check permits against the work you see. Request final inspection records for alterations.</li>
 <li>Walk the route to transit at commute time and confirm attendance boundaries with the school board.</li>
 </ol><h4>Sources & limitations</h4><p>Toronto Open Data · Address Points, building outlines and apartment registration (November 2026 building snapshots), active permits (December 2026), neighbourhood profiles and events. Police counts come from Toronto Police Service. Population estimates are from Environics Analytics.</p><p>Records can be incomplete. Distances are straight lines. Verify physical condition, title and value independently.</p></section>`)
 const walks=sheet.querySelector('.daily')
 const directions=document.createElement('details')
 directions.className='routing'
 directions.innerHTML='<summary>Walking routes & commute planning</summary><p>Choose a destination to check travel times in Google Maps. Select a departure time there for rush hour. Opening a link shares the route with Google.</p>'
 const route=(end,mode,title)=>{
  const a=document.createElement('a')
  a.target='_blank';a.rel='noreferrer';a.textContent=title+' ↗'
  a.href='https://www.google.com/maps/dir/?'+new URLSearchParams({api:1,origin:centre.join(','),destination:end,travelmode:mode})
  directions.append(a)
  return a
 }
 for(const p of [groups[0][0],groups[6][0],groups[1][0],items.find(p=>[2,3,4,5,8].includes(p[0]))].filter(Boolean))route(p.slice(1,3).join(','),'walking','Walk to '+p[3])
 const input=document.createElement('input')
 input.placeholder='Work address or landmark';input.setAttribute('aria-label',input.placeholder);directions.append(input)
 for(const mode of ['driving','transit']){
  const a=route('',''+mode,mode==='driving'?'Drive to work':'Transit to work')
  a.hidden=true
  input.addEventListener('input',()=>{const url=new URL(a.href);url.searchParams.set('destination',input.value.trim());a.href=url.href;a.hidden=!input.value.trim()})
 }
 walks.querySelector('p').after(directions)
 lead.querySelector('.sheetHead button').onclick=fullReport
 lead.querySelectorAll('[data-jump]').forEach(button=>button.onclick=()=>lead.parentElement.querySelector(button.dataset.jump).scrollIntoView({behavior:'smooth'}))
 sheet.querySelectorAll('[data-place]').forEach(button=>button.onclick=()=>locate(items[button.dataset.place]))
 async function fill(selector,file,render){
  const slot=sheet.querySelector(selector)
  if(regional&&file!=='briefing.json'){slot.textContent=(selector==='.reportFilings'?'City filings':'Festival listings')+' cover Toronto only.';return}
  try{
   const snapshot=await feed(file)
   if(sheet.isConnected)slot.innerHTML=render(snapshot)
  }catch{slot.textContent=file+' unavailable. Reload to retry.'}
 }
 const redraw=clientTools({sheet,lead,draft,name,centre,address,radius,items,dist,groups,postal,regional,fullReport})
 const print=lead.querySelector('.sheetHead button:nth-child(2)')
 const barPrint=bar.lastElementChild
 barPrint.disabled=true
 Promise.all([
  loadHouse(),
  fill('.reportFilings','activity.bin',s=>{
   draft.refs=[...new Set(s.layers.flatMap(rows=>rows.filter(r=>distance(r[0],r[1])<=radius).map(r=>r[5])))]
   return filings(s,distance,address,postal,radius)
  }),
  research(sheet,name,centre,radius,area)
 ]).then(()=>{if(sheet.isConnected){print.disabled=barPrint.disabled=false;redraw?.()}})
 print.onclick=()=>{fullReport();requestAnimationFrame(()=>requestAnimationFrame(()=>window.print()))}
}
import {quote,transfer} from './mortgage.js'
const dollars=n=>n.toLocaleString('en-CA',{style:'currency',currency:'CAD',maximumFractionDigits:0})
const number=s=>Number(String(s||'').replace(/[$, ]/g,''))
const localFiles={}
function localData(file){
 return localFiles[file]??=fetch('./'+file+'.json').then(r=>r.json()).catch(()=>{delete localFiles[file];return null})
}
function ownership(slot,draft,regional){
 const fields={'Down payment %':20,'Rate %':4.5,'Years':25,'Insurance / mo':120,'Utilities / mo':220,'Maintenance / mo':300,'Condo fees / mo':0,'Legal & inspection':2500,'Renovations':0,'Contingency %':15}
 slot.innerHTML='<h3>Cost of ownership</h3><details class="listingFields"><summary>Edit financing & renovation assumptions</summary><div></div><label><input type="checkbox"> Eligible for full first-time buyer rebates</label></details><div class="estimate"></div>'
 const form=slot.querySelector('details'),out=slot.querySelector('.estimate')
 for(const [k,v] of Object.entries(fields)){
  const label=document.createElement('label')
  label.textContent=k
  const input=document.createElement('input')
  input.type='number';input.min=0;input.step='any';input.value=draft[k]??v
  input.oninput=()=>{draft[k]=input.value;render()}
  label.append(input);form.querySelector('div').append(label)
 }
 const rebate=form.querySelector('[type=checkbox]')
 rebate.checked=!!draft.rebate
 rebate.onchange=()=>{draft.rebate=rebate.checked;render()}
 function render(){
  delete draft.monthly
  try{
   const price=number(draft['Asking price'])
   if(!price)throw Error('Enter the asking price in Property profile to calculate monthly costs and closing cash.')
   const values=Array.from(form.querySelectorAll('[type=number]'),i=>i.valueAsNumber)
   if(!values.every(n=>Number.isFinite(n)&&n>=0))throw Error('Enter a non-negative number in every assumption.')
   const [pct,rate,years,ins,utilities,reserve,fees,legal,reno,buffer]=values
   const down=price*pct/100,q=quote(price,down,rate,years)
   const tax=draft['Annual tax']?number(draft['Annual tax']):regional?NaN:price*.00767311
   if(!Number.isFinite(tax)||tax<0)throw Error('Enter a numeric annual tax bill in Property profile.')
   const ont=Math.max(0,transfer(price)-(draft.rebate?4000:0))
   const city=regional?0:Math.max(0,transfer(price,true)-(draft.rebate?4475:0))
   const monthly=q.monthly+tax/12+ins+utilities+reserve+fees
   const closing=down+ont+city+legal+q.premiumTax
   draft.monthly=dollars(monthly)
   out.innerHTML=factGrid([['Monthly total',draft.monthly],['Cash to close',dollars(closing)],['Mortgage',dollars(q.monthly)],['Tax / month',dollars(tax/12)],['Insurance & utilities',dollars(ins+utilities)],['Maintenance & fees',dollars(reserve+fees)],['Ontario transfer tax',dollars(ont)],['Toronto transfer tax',dollars(city)],['Legal, inspection & premium tax',dollars(legal+q.premiumTax)],['Renovations with buffer',dollars(reno*(1+buffer/100))],['Monthly at +1 percentage point',dollars(monthly-q.monthly+q.higher)],['Upfront including renovations',dollars(closing+reno*(1+buffer/100))]])+
    '<small>Illustration · '+pct+'% down, '+rate+'% fixed, '+years+' years. '+(draft['Annual tax']?'Entered tax bill.':'Toronto tax proxy at 0.767311% of price, verify assessed value.')+' One or two residential units. '+(draft.rebate?'Full eligible rebates applied.':'No rebates assumed.')+' Excludes adjustments, non-resident taxes and new-build HST. Confirm with your lawyer.</small>'
  }catch(e){out.textContent=e.message}
 }
 render()
 return render
}
function segmentDistance([y,x],points){
 const scale=111320*Math.cos(y*Math.PI/180)
 let d=Infinity,u,v
 for(const [lat,lon] of points){
  const a=(lon-x)*scale,b=(lat-y)*111120
  const dx=(u??a)-a,dy=(v??b)-b
  const t=Math.min(1,Math.max(0,-(a*dx+b*dy)/(dx*dx+dy*dy||1)))
  d=Math.min(d,Math.hypot(a+t*dx,b+t*dy))
  u=a;v=b
 }
 return d
}
async function research(sheet,name,centre,radius,area){
 const [context,features]=await Promise.all([localData('context'),localData('infrastructure')])
 const [trends,roads]=context||[{},[]]
 const facts=context?.[2]?.[name]
 if(facts&&area){
  const [km,trees,pop]=facts
  const scope=sheet.querySelector('.reportColumns section')
  const info=[['Estimated residents / km²',Math.round(area.population/km).toLocaleString('en-CA')],['Mapped treed area · 2019',trees+'%']]
  if(pop>0)info.push(['2021 census sample estimate',pop.toLocaleString('en-CA')],['2025 population estimate',area.population.toLocaleString('en-CA')])
  scope.insertAdjacentHTML('beforeend',factGrid(info)+'<small>Approximate density using neighbourhood boundaries. Population sources differ, so the figures cannot establish precise growth. City treed polygons are historical and exclude individual street trees.</small>')
 }
 const inside=ring=>{
  let hit=false
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
   const [x,y]=ring[i],[u,v]=ring[j]
   if((y>centre[0])!==(v>centre[0])&&centre[1]<(u-x)*(centre[0]-y)/(v-y)+x)hit=!hit
  }
  return hit
 }
 const parking=context?.[3]?.find(([,rings])=>inside(rings[0])&&!rings.slice(1).some(inside))
 if(parking)sheet.querySelector('.daily').insertAdjacentHTML('beforeend','<p>Toronto permit parking area · '+clean(parking[0])+'. Check current eligibility, waiting lists and posted restrictions.</p>')
 const series=trends[name]
 if(series&&area){
  const names=['Assault','Auto theft','Break & enter','Robbery','Theft from vehicle']
  sheet.querySelector('.safetyFacts').insertAdjacentHTML('afterbegin','<h3>Crime trends</h3><div class="wideTable"><table><caption>Toronto Police · '+clean(name)+' · annual counts</caption><thead><tr><th>Category</th>'+[2021,2022,2023,2024,2025,'2025 / 1,000'].map(v=>'<th>'+v+'</th>').join('')+'</tr></thead><tbody>'+series.map((row,i)=>'<tr><td>'+names[i]+'</td>'+row.map(n=>'<td>'+n+'</td>').join('')+'<td>'+(row[4]*1000/area.population).toFixed(1)+'</td></tr>').join('')+'</tbody></table></div><small>2025 rate per 1,000 estimated residents. Counts below cover a different reporting period.</small>')
 }
 const ranking=roads.map(([y,x,...data])=>[segmentDistance(centre,[[y,x]]),data]).filter(([d])=>d<=radius).sort((a,b)=>a[0]-b[0])
 const plans=sheet.querySelector('.plans')
 if(ranking.length)plans.innerHTML='<h3>Road reconstruction</h3>'+bulletList(ranking.slice(0,4).map(([d,v])=>[metres(d),...v].join(' · ')))+'<small>City program · distance to project midpoint. Confirm timing and status before relying on the schedule.</small>'
 else plans.hidden=true
 const risk=sheet.querySelector('.exposure')
 const nearby={}
 for(const [kind,title,points] of features||[]){
  const d=segmentDistance(centre,points)
  if(d<=((kind==='Runway')?20000:3000)&&(!nearby[kind]||nearby[kind].d>d))nearby[kind]={title,d}
 }
 const matches=Object.entries(nearby).sort((a,b)=>a[1].d-b[1].d)
 risk.innerHTML='<h3>Health, child care & infrastructure</h3>'+(features?factGrid(matches.map(([k,v])=>[k,[v.title,metres(v.d)].filter(Boolean).join(' · ')])):'Infrastructure data unavailable.')+
 '<small>Nearest mapped features within 3 km, runways within 20 km. © OpenStreetMap contributors. Distances to points or feature edges cannot establish noise, flight paths, contamination, availability or safety. Missing results are inconclusive.</small>'+
 '<h4>Check before your visit</h4><p><a target="_blank" rel="noreferrer" href="https://www.ontario.ca/page/environmental-site-registry">Environmental records ↗</a> · <a target="_blank" rel="noreferrer" href="https://www.tdsb.on.ca/Find-your/School/By-Address">School catchments ↗</a> · <a target="_blank" rel="noreferrer" href="https://www.torontopearson.com/en/community/noise-management">Flight noise ↗</a> · <a target="_blank" rel="noreferrer" href="https://www.metrolinx.com/en/projects-and-programs">Transit expansion ↗</a> · <a target="_blank" rel="noreferrer" href="https://www.toronto.ca/services-payments/water-environment/managing-rain-melted-snow/basement-flooding/">Basement flooding ↗</a></p><p>Ask about sewer backups, drain inspections and insurance exclusions. Check street parking signs and tree shade on site.</p>'
}
const savedKey='kmn:shortlist:v1'
function readSaved(){
 try{return JSON.parse(localStorage.getItem(savedKey)||'[]')}catch{return []}
}
const agency={}
function clientTools({sheet,lead,draft,name,centre,address,radius,items,dist,groups,postal,regional,fullReport}){
 const panel=lead.parentElement
 const deal=sheet.querySelector('.costPlan')
 const rerun=postal?()=>{}:ownership(deal,draft,regional)
 deal.hidden=postal
 const own=lead.querySelector('.houseFacts')
 const tool=document.createElement('details')
 tool.className='clientTools'
 tool.innerHTML='<summary>Customize report & branding</summary><div class="brandInputs"></div><p>Choose sections for the client copy. Contact details and images stay in this map session.</p><div class="parts"></div>'
 lead.querySelector('.briefTitle').after(tool)
 const present=document.createElement('button')
 present.textContent='Start presentation'
 tool.append(present)
 present.onclick=()=>{
  tool.open=false
  const slides=[lead.querySelector('.briefTitle'),own,panel.querySelector('.atlasGrid'),...sheet.querySelectorAll('section')].filter(n=>n.getClientRects().length&&!n.classList.contains('briefEnd'))
  let i=0
  const controls=document.createElement('div')
  controls.className='presenter'
  controls.innerHTML='<button>← Previous</button><span></span><button>Next →</button><button>End</button>'
  panel.append(controls)
  function go(n){
   i=Math.max(0,Math.min(n,slides.length-1))
   controls.querySelector('span').textContent=(i+1)+' / '+slides.length
   slides[i].scrollIntoView({block:'start'})
  }
  controls.firstChild.onclick=()=>go(i-1)
  controls.children[2].onclick=()=>go(i+1)
  controls.lastChild.onclick=()=>controls.remove()
  go(0)
 }
 const byline=document.createElement('div')
 byline.className='byline'
 lead.querySelector('.briefTitle').prepend(byline)
 function brand(){
  byline.replaceChildren()
  for(const k of ['Logo','Portrait'])if(agency[k]){
   const img=new Image()
   img.src=agency[k];img.alt=k;byline.append(img)
  }
  byline.append(['Agent','Brokerage','Contact'].map(k=>agency[k]).filter(Boolean).join(' · '))
  lead.querySelector('.briefKicker').hidden=!!agency.Agent
 }
 for(const k of ['Agent','Brokerage','Contact','Logo','Portrait']){
  const label=document.createElement('label'),input=document.createElement('input')
  label.textContent=k
  if(k==='Logo'||k==='Portrait'){
   input.type='file';input.accept='image/jpeg,image/png,image/webp'
   input.onchange=()=>{
    const file=input.files[0]
    if(!file)return
    if(file.size>2500000||!['image/jpeg','image/png','image/webp'].includes(file.type)){alert('Choose a PNG, JPEG or WebP under 2.5 MB.');return}
    const reader=new FileReader()
    reader.onload=()=>{agency[k]=reader.result;brand()}
    reader.readAsDataURL(file)
   }
  }else{
   input.value=agency[k]||''
   input.oninput=()=>{agency[k]=input.value;brand()}
  }
  label.append(input);tool.querySelector('.brandInputs').append(label)
 }
 const reset=document.createElement('button')
 reset.textContent='Clear branding'
 reset.onclick=()=>{for(const k in agency)delete agency[k];tool.querySelectorAll('input:not([type=checkbox])').forEach(i=>i.value='');brand()}
 tool.querySelector('.brandInputs').append(reset)
 brand()
 for(const [label,selector] of Object.entries({'Property':'.houseFacts','Map':'.atlasGrid','Nearby':'.daily','Infrastructure':'.exposure','Crime':'.safetyFacts','Market':'.marketFacts','Construction':'.reportFilings, .plans','Budget':'.costPlan','Comparison':'.comparison'})){
  const item=document.createElement('label'),box=document.createElement('input')
  box.type='checkbox';box.checked=true
  box.onchange=()=>{
   panel.querySelectorAll(selector).forEach(n=>n.classList.toggle('omitBrief',!box.checked))
   if(selector==='.atlasGrid')window.dispatchEvent(new Event('resize'))
  }
  item.append(box,' '+label);tool.querySelector('.parts').append(item)
 }
 if(postal)return
 const dealNotes=document.createElement('div')
 own.append(dealNotes)
 function calculate(){
  rerun()
  const price=number(draft['Asking price']),original=number(draft['Original list price'])
  const comps=[1,2,3].map(i=>number(draft['Comparable sale '+i])).filter(n=>Number.isFinite(n)&&n>0).sort((a,b)=>a-b)
  const findings=[]
  if(price>0&&original>price)findings.push('Asking price reduced by '+dollars(original-price)+' ('+((1-price/original)*100).toFixed(1)+'%). Ask what changed.')
  if(comps.length){
   const mid=(comps[Math.floor(comps.length/2)]+comps[Math.ceil(comps.length/2)-1])/2
   findings.push('Median of '+comps.length+' supplied sales within 1 km · '+dollars(mid)+(price>0?' · Asking price is '+((price/mid-1)*100).toFixed(1)+'% relative to that median.':''))
  }
  const last=number(draft['Previous sale price'])
  if(last>0&&price>0)findings.push('Asking price versus prior sale · '+((price/last-1)*100).toFixed(1)+'%. This is not realized appreciation.')
  if(draft['Relisting history'])findings.push('Confirm cumulative days on market across all listing IDs.')
  dealNotes.innerHTML=findings.length?'<h4>Negotiation notes · reader inputs</h4>'+bulletList(findings)+'<small>Check sale dates, property condition and comparability with your agent.</small>':''
 }
 own.addEventListener('input',calculate);calculate()
 const shortlist=sheet.querySelector('.comparison')
 const action=document.createElement('button');action.disabled=true
 action.className='saveHouse'
 lead.querySelector('.sheetHead').lastElementChild.append(action)
 action.title='Save a property snapshot in this browser'
 const id=centre.join(',')
 const snapshot=()=>({id,address,name,price:draft['Asking price'],monthly:draft.monthly,school:groups[0].length,parks:groups[6].length,stop:items.find(p=>[2,3,4,5,8].includes(p[0]))?metres(dist(items.find(p=>[2,3,4,5,8].includes(p[0])))):'—',radius,zone:draft.zone,flood:draft.flood,refs:draft.refs})
 const notice=document.createElement('p')
 notice.className='changes';notice.hidden=true;lead.querySelector('.sheetHead').after(notice)
 function persist(list){
  try{localStorage.setItem(savedKey,JSON.stringify(list));draw()}catch{alert('Enable local storage to save comparisons.')}
 }
 function draw(){
  const list=readSaved()
  const existing=list.find(p=>p.id===id)
  action.textContent=existing?'Compare saved homes':'Save & compare'
  shortlist.innerHTML='<h3>Property comparison</h3><small>Up to five snapshots stored in this browser. Updating saves the current price, budget, local indicators and filing references. Use the same radius for each home.</small><button class="storeHouse">'+(existing?'Update snapshot':'Save this home')+'</button>'
  shortlist.querySelector('button').onclick=()=>{
   if(!existing&&list.length>=5){alert('Remove one saved property first.');return}
   persist([...list.filter(p=>p.id!==id),snapshot()])
  }
  if(list.length){
   const fields={name:'Area',radius:'Radius (m)',price:'Asking',monthly:'Monthly',school:'Schools',parks:'Parks',stop:'Transit',zone:'Zone',flood:'Floodplain'}
   shortlist.insertAdjacentHTML('beforeend','<div class="wideTable"><table><thead><tr><th>Home</th>'+list.map(p=>'<th>'+clean(p.address)+'</th>').join('')+'</tr></thead><tbody>'+Object.entries(fields).map(([key,title])=>'<tr><td>'+title+'</td>'+list.map(p=>'<td>'+clean(p[key]??'—')+'</td>').join('')+'</tr>').join('')+'<tr><td></td>'+list.map(()=>'<td><button>Remove</button></td>').join('')+'</tr></tbody></table></div>')
   shortlist.querySelectorAll('td button').forEach((b,i)=>b.onclick=()=>persist(list.filter((_,n)=>n!==i)))
  }
  const count=existing?.refs&&existing.radius===radius&&draft.refs?draft.refs.filter(k=>!existing.refs.includes(k)).length:0
  notice.hidden=!count
  notice.textContent=count+' new nearby filing references since your saved snapshot. Review construction and planning.'
 }
 draw()
 action.onclick=()=>{
  fullReport()
  if(!readSaved().some(p=>p.id===id))shortlist.querySelector('button').click()
  shortlist.scrollIntoView()
 }
 return ()=>{action.disabled=false;draw()}
}
