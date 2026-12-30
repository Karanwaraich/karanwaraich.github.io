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
  near.sort((a,b)=>a.d-b.d)
  return `<h4>${i?'Development applications':'Building permits'}</h4>
  ${postal?'':'<strong>Address matches · '+exact.length+'</strong>'+bulletList(exact)}
  <strong>Nearby · ${near.length}</strong>${bulletList(near.slice(0,3).map(({line,d})=>metres(d)+' · '+line))}`
 })
 return `<h3>Construction & planning</h3><small>City of Toronto · ${clean(snapshot.since)} to ${clean(snapshot.updated)} · Up to three closest nearby records per type. Street text can miss alternate names or units. Confirm status with the City before relying on a match.</small>${lines.join('')}`
}
// Listing information stays in this map session. Values are rendered as text only.
const listingFields=['Asking price','Bedrooms','Bathrooms','Interior area','Lot dimensions','Year built','Parking','Annual tax']
function listingEditor(container,draft){
 const details=document.createElement('details')
 details.className='listingFields'
 details.innerHTML='<summary>Add or edit listing details</summary><p>Use the listing sheet or seller disclosure. Include units and currency. Entries stay in this tab until you leave the map and appear in the PDF.</p><div></div>'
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
 const [ward,roof,permit,rental]=record
 const rows=[]
 if(ward)rows.push(['Toronto ward',ward])
 if(roof)rows.push(['Mapped roof outline',roof.toLocaleString('en-CA')+' m²'])
 if(permit)rows.push(['Structure in permit',permit[1]],['Application reference',permit[2]+' · '+permit[0]])
 if(rental)for(const [i,title] of ['Registered year built','Confirmed storeys','Confirmed units'].entries()){
  if(Number(rental[i])>0)rows.push([title,rental[i]])
 }
 return (rows.length?factGrid(rows):'<p>No building characteristics verified at this address.</p>')+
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
 const [samples,...shares]=access[name]||[]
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
  try{slot.innerHTML=propertyFacts(regional?null:await propertyAt(address,centre),regional)}
  catch{slot.textContent='Building records unavailable. Reload to retry.'}
 }
 const sheet=document.createElement('div')
 body.replaceChildren(sheet)
 sheet.innerHTML=`<section class="daily"><h3>What’s nearby</h3>
 <p>Closest mapped locations within ${metres(radius)}. Select a place to see it on the map. Verify school eligibility with the board and transit times with the operator.</p>
 ${[0,6,1,7,2,4,5,3,8].map(k=>{
  const rows=groups[k]
  return `<div class="placeRow"><strong>${labels[k]} · ${rows.length}</strong><div>${rows.slice(0,3).map(p=>{
   const details=(p[6]||[]).map(id=>id+' '+(routes[id]?.[1]||'')).join(' · ')||p[4]
   return `<button data-place="${items.indexOf(p)}"><span>${clean(p[3])}${details?'<small>'+clean(details)+'</small>':''}</span><b>${metres(dist(p))}</b></button>`
  }).join('')||'No mapped match'}</div></div>`
 }).join('')}</section>
 <div class="reportColumns"><div>
 <section><h3>${clean(name||'Neighbourhood')}</h3><p>${clean(guide)}</p>
 ${share?`<p>In 2021, ${share}% of occupied homes were ${clean(type)}. ${transit}% of commuters used public transit.</p>`:''}
 ${samples?`<small>Share of ${samples} postal centres near each service</small>${measures.map((m,i)=>`<div class="statRow" style="--share:${shares[i]}%">${m}<b>${shares[i]}%</b></div>`).join('')}`:''}
 ${name?`<a href="${clean(link(name))}">Local guide & community perspectives →</a>`:''}</section>
 <section class="safetyFacts"><h3>Reported crime</h3>${area?`<p>${clean(name)} · Toronto Police Service · ${tps.start} to ${tps.end}</p>
 <small>Whole neighbourhood counts. Reports may overlap and do not measure the risk at this home.</small>
 ${Object.entries(area.counts).map(([label,count])=>`<div class="statRow">${clean(label)}<b>${count}</b></div>`).join('')}`:'Toronto Police neighbourhood data unavailable for this search.'}</section>
 <section class="marketFacts">${marketHistory(name,regional)}</section></div>
 <div><section class="reportFilings">Loading City filings…</section><section class="whatsOn">Checking the events calendar…</section><section class="updates">Loading rates and headlines…</section></div></div>`
 sheet.insertAdjacentHTML('beforeend',`<section class="briefEnd"><h3>Before making an offer</h3><ol>
 <li>Ask for the listing history, survey and current tax bill. Compare the stated floor area with measured plans.</li>
 <li>Check permits against the work you see. Request final inspection records for alterations.</li>
 <li>Walk the route to transit at commute time and confirm attendance boundaries with the school board.</li>
 </ol><h4>Sources & limitations</h4><p>Toronto Open Data · Address Points, building outlines and apartment registration (November 2026 building snapshots), active permits (December 2026), neighbourhood profiles and events. Police counts come from Toronto Police Service. Population estimates are from Environics Analytics.</p><p>Records can be incomplete. Distances are straight lines. Verify physical condition, title and value independently.</p></section>`)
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
 const print=lead.querySelector('.sheetHead button:last-child')
 const barPrint=bar.lastElementChild
 barPrint.disabled=true
 Promise.all([
  loadHouse(),
  fill('.reportFilings','activity.bin',s=>filings(s,distance,address,postal,radius)),
  fill('.whatsOn','events.json',s=>{
   const day=today()
   const events=s.events.map(v=>({...v,next:v.dates.find(d=>d>=day),d:distance(v.lat,v.lon)})).filter(v=>v.next&&v.d<=radius).sort((a,b)=>a.next.localeCompare(b.next)||a.d-b.d)
   return '<h3>Upcoming events</h3><small>Toronto calendar · '+clean(s.updated)+'</small>'+(events.slice(0,3).map(v=>`<p>${external(v.link,v.title)}<br>${clean(v.next)} · ${clean(v.venue||v.address)} · ${metres(v.d)}</p>`).join('')||'<p>No upcoming listings within this radius.</p>')
  }),
  fill('.updates','briefing.json',s=>`<h3>Financing & city news</h3><p>Prime · ${clean(s.prime.rate)}% (${clean(s.prime.date)})<br>Bank of Canada policy rate · ${clean(s.policy.rate)}% (${clean(s.policy.date)})</p>${s.articles.slice(0,2).map(v=>'<p>'+external(v.url,v.title)+' · '+clean(v.date)+'</p>').join('')}`)
 ]).then(()=>{if(sheet.isConnected)print.disabled=barPrint.disabled=false})
 print.onclick=()=>{fullReport();requestAnimationFrame(()=>requestAnimationFrame(()=>window.print()))}
}
