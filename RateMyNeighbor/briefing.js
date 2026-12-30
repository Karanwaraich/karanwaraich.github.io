import {postalCentre} from './lookup.js'
const root='https://raw.githubusercontent.com/Karanwaraich/karanwaraich.github.io/main/RateMyNeighbor/'
const dates=['01-27','03-03','04-28','06-02','07-21','09-08','10-27','12-08'].map(d=>'2027-'+d)
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Toronto'}).format(new Date())
const pretty=d=>new Date(d).toLocaleDateString('en-CA',{timeZone:'UTC',month:'short',day:'numeric',year:'numeric'})
export async function data(file){
 async function get(path){
  const r=await fetch(path+file,{referrerPolicy:'no-referrer',signal:AbortSignal.timeout(9000)})
  if(!r.ok)throw Error('Missing feed')
  return file.endsWith('.bin')?new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json():r.json()
 }
 return get(root).catch(()=>get('./'))
}
function story(tag,title,href){
 const a=document.createElement('a')
 a.className='briefLink'
 a.href=href
 const meta=document.createElement('small')
 meta.textContent=tag
 const heading=document.createElement('h3')
 heading.textContent=title
 a.append(meta,heading)
 return a
}
export function briefing(panel,openMap){
 const $=s=>panel.querySelector(s)
 panel.innerHTML=`<div class="briefHead"><div><div class="eyeline">City desk</div><h2>What’s happening in Toronto</h2></div>
 <form id="localNews"><label for="postalNews">Find updates near you</label><div><input id="postalNews" type="text" placeholder="M5V 3A8" maxlength="8" autocomplete="postal-code" required><button>Show nearby</button></div></form></div>
 <div id="localResults" aria-live="polite"></div>
 <div class="briefHead"><b>Across the city</b><a href="https://www.toronto.ca/news/">All City releases →</a></div>
 <div class="briefGrid" id="cityNews">Loading headlines…</div>
 <div class="rateDesk"><div><div class="eyeline">Borrowing costs</div><h2>Rate watch</h2><p>Banks set their own prime rates. The Bank of Canada sets the overnight policy rate.</p><a href="#calculator">Calculate a mortgage →</a></div>
 <div id="observations">Loading rates…</div>
 <div id="outlook"><b>Next rate decisions</b><p></p><b>Is a hike expected?</b><p></p>
 <a href="https://www.bankofcanada.ca/core-functions/monetary-policy/key-interest-rate/">Decision calendar →</a> · <a href="https://economics.td.com/ca-forecast-tables">TD outlook →</a></div></div>`
 const days=dates.filter(d=>d>=today()).slice(0,3)
 $('#outlook p').textContent=days.map(pretty).join(' · ')||'Check the Bank’s calendar for upcoming dates.'
 // Forecasts expire after the next scheduled decision.
 $('#outlook p:last-of-type').textContent=today()<'2027-01-27'?'TD Economics’ December 2026 outlook projects 2.75% at each quarter-end in 2027. No hike is confirmed.':'Decision dates do not guarantee a rate change. Check the latest forecast below.'
 data('briefing.json').then(({articles,prime,policy})=>{
  $('#cityNews').replaceChildren(...articles.slice(0,3).map(a=>story(pretty(a.date),a.title,a.url)))
  $('#observations').replaceChildren()
  for(const [name,obs,series] of [['Bank prime',prime,'V80691311'],['Policy rate',policy,'V39079']]){
   const a=document.createElement('a')
   a.href='https://www.bankofcanada.ca/valet/observations/'+series+'/json?recent=1'
   a.innerHTML='<span></span><strong></strong><small></small>'
   a.querySelector('span').textContent=name
   a.querySelector('strong').textContent=obs.rate.toFixed(2)+'%'
   a.querySelector('small').textContent=pretty(obs.date)
   $('#observations').append(a)
  }
 }).catch(()=>{
  $('#cityNews').textContent='Headlines unavailable. Visit All City releases.'
  $('#observations').textContent='Rates unavailable. See the Bank of Canada.'
 })
 let version=0,feeds
 const input=$('#postalNews'),results=$('#localResults')
 input.oninput=()=>{version++;results.replaceChildren()}
 $('#localNews').onsubmit=async e=>{
  e.preventDefault()
  const id=++version,code=input.value.toUpperCase().replace(/[ -]/g,'')
  if(!/^M\d[ABCEGHJ-NPRSTVXY]\d[ABCEGHJ-NPRSTVXY]\d$/.test(code)){
   results.textContent='Enter a full Toronto postal code, such as M5V 3A8.'
   return
  }
  const label=code.slice(0,3)+' '+code.slice(3)
  input.value=label
  results.textContent='Finding nearby events and filings…'
  try{
   const centre=await postalCentre(code)
   if(id!==version)return
   if(!centre){results.textContent='This code is missing from our Toronto index. Try a nearby postal code.';return}
   const [y,x,info]=centre
   const distance=(lat,lon)=>Math.hypot((lat-y)*111.2,(lon-x)*111.2*Math.cos(y*Math.PI/180))
   feeds??=Promise.all([data('events.json'),data('activity.bin')]).catch(err=>{feeds=null;throw err})
   const [calendar,activity]=await feeds
   if(id!==version)return
   const day=today(),items=[]
   function add(tag,title,href,row){
    const card=story(tag,title,href)
    if(row)card.onclick=()=>openMap(row)
    items.push(card)
   }
   const events=calendar.events.map(v=>({...v,next:v.dates.find(d=>d>=day),km:distance(v.lat,v.lon)}))
    .filter(v=>v.next&&v.km<=2).sort((a,b)=>a.next.localeCompare(b.next)||a.km-b.km)
   for(const v of events.slice(0,2)){
    add('Event · '+pretty(v.next)+' · '+v.km.toFixed(1)+' km',v.title+' — '+(v.venue||v.address),v.link||'#events',v.link?null:{type:'postal',label,info,y,x})
   }
   for(const [k,rows] of activity.layers.entries()){
    const seen=new Set()
    for(const [lat,lon,address,date,state,ref,work] of rows){
     if(Date.parse(day)-Date.parse(date)>180*86400000)break
     const km=distance(lat,lon)
     if(km>2||seen.has(address))continue
     seen.add(address)
     add((k?'Planning':'Permit')+' · '+pretty(date)+' · '+km.toFixed(1)+' km',address+' — '+(k?'Development application':work)+' · '+state,'#map',{label:address,info:'Toronto',type:'home',y:lat,x:lon})
     if(seen.size===2)break
    }
   }
   results.innerHTML='<div class="briefHead"><b></b><button type="button">Clear</button></div><div class="briefGrid"></div><p></p>'
   results.querySelector('b').textContent='Within 2 km of '+label
   results.querySelector('button').onclick=()=>{input.value='';input.oninput();input.focus()}
   results.querySelector('.briefGrid').append(...(items.length?items:['No upcoming events or recent filings found nearby.']))
   results.querySelector('p').textContent='Approximate postal centre · Upcoming events as of '+pretty(calendar.updated)+' · Filings from the last 180 days, updated '+pretty(activity.updated)+'. Applications may not be approved.'
  }catch{if(id===version)results.textContent='Nearby updates unavailable. Please try again.'}
 }
}
