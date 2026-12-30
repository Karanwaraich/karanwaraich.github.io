import {finder} from './discover.js'
import {safetyData,population} from './safety.js'
import {access} from './access.js'
import {reviewsByArea} from './areaReviews.js'
import {briefing} from './briefing.js'
import {calculator,news} from './buyer.js'
import {guides} from './guides.js'
import {bindSearch,directory,profiles} from './lookup.js'
import {explore} from './explore.js'
let dispose, pending='', savedPair
const $ = s=>document.querySelector(s)
const areas=await fetch('./areas.json').then(r=>r.json())
Object.assign(areas,profiles)
const names=Object.keys(areas).sort()
const metrics=['Overall','Walkability','Public transit','Parks & green space','Safety','Affordability']
const link=name=>'#area/'+encodeURIComponent(name)
const focus=Object.keys(guides).sort()
const photos=[
 [5,'Annex','The Annex','Tree canopy and downtown skyline above the Annex'],
 [2,'North Riverdale','Riverdale Park East','The skyline across Riverdale Park East'],
 [17,'Willowdale West','Mel Lastman Square','Mel Lastman Square in North York'],
 [6,'Annex','Annex houses','Brick homes along a street in the Annex'],
 [0,'Avondale','Yonge & Sheppard','Looking north on Yonge at Sheppard']
]
let slide=0
function showPhoto(delta){
 slide=(slide+delta+photos.length)%photos.length
 const [file,name,label,alt]=photos[slide]
 $('#view').src='./images/local-'+file+'.jpg'
 $('#view').alt=alt
 $('#caption').textContent=label+' →'
 $('#caption').href=link(name)
}
$('#prev').onclick=()=>showPhoto(-1)
$('#next').onclick=()=>showPhoto(1)
showPhoto(0)
const desk=document.createElement('section')
desk.id='briefing'
$('#home').append(desk)
briefing(desk,row=>pending=row)
function browse(){
 $('#home').hidden=true
 detail.hidden=false
 detail.innerHTML=`<a href="./">← Home</a><h1>Neighbourhoods</h1>
 <p>Toronto &amp; North York · <a href="#finder">Find a match &amp; view shortlist →</a> · <a href="#map">View the full GTA map →</a></p>
 <input id="filter" type="search" placeholder="Filter by name" aria-label="Filter neighbourhoods">
 <div id="directory"></div>`
 const filter=$('#filter')
 function render(){
  const matches=focus.filter(n=>n.toLowerCase().includes(filter.value.trim().toLowerCase()))
  $('#directory').innerHTML=matches.map(n=>`<a href="${link(n)}">${n} <small>★ ${access[n][0].toFixed(1)} →</small></a>`).join('')||'No neighbourhoods found.'
 }
 filter.oninput=render
 render()
}
function rating(name){
 const [score,count]=access[name]
 return '★ '+score.toFixed(1)+' / 5'+(count<10?' · limited data':'')
}
function guide(name){
 const [,count,...shares]=access[name]
 const [review,share,type,transit]=guides[name]||[reviewsByArea[name]]
 const categories=['Transit · 400 m','Park · 500 m','School · 800 m','Groceries · 1 km']
 const coverage=count?count.toLocaleString('en-CA')+' mapped postal centres':'One map centre only · no postal samples'
 return `<section class="guide">
 <div class="scoreline"><b>Editorial review · December 2026</b><span>Local access <strong>${rating(name)}</strong></span></div>
 <p>${review}</p>
 ${share?`<p>In 2021, ${share}% of occupied homes were ${type}. Public transit was the main way to work for ${transit}% of commuters.</p>`:''}
 <small>${coverage}. ${count<10?'Limited coverage makes this estimate unsuitable for comparing communities. ':''}${count?'Share within each distance of a mapped location.':'These results describe the centre point alone.'}</small>
 <div class="accessStats">${categories.map((c,i)=>`<div>${c}<strong>${count?shares[i]+'%':shares[i]?'Mapped nearby':'No match'}</strong></div>`).join('')}</div>
 <details><summary>How we rated local access</summary>
 <p>We start at 1 out of 5. Each category adds up to one point. Half comes from the share of sampled points within the distance shown and half from the share within half that distance. We round the final score to one decimal.</p>
 <p>Distances are straight lines from approximate postal centres. Stops count regardless of frequency. Park points can differ from entrances. Grocery and regional listings are incomplete. Postal centres have equal weight regardless of population. This measures mapped convenience only. Resident opinions, safety and affordability are separate.</p>
 <small>December 2026 map data · <a href="https://open.toronto.ca/">Toronto Open Data</a> (TTC, schools, parks and DineSafe) · <a href="https://www.openstreetmap.org/search?query=${encodeURIComponent(name+', Ontario')}">OpenStreetMap</a> · Statistics Canada National Address Register${share?' · <a href="https://open.toronto.ca/dataset/neighbourhood-profiles/">Toronto neighbourhood profiles</a> (pandemic-era commuting)':''}</small>
 </details></section>`
}
const input=$('#search input'), list=$('#matches')
const closeSearch=bindSearch($('#search'),list,focus,row=>{
 if(row.type==='area')location.hash=link(row.label)
 else{
  pending=row
  location.hash='#map'
 }
})
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#search'))closeSearch()})
const detail=$('#detail')
const portal='https://ratemyneighbor-toronto.swoonydonkey32.chatgpt.site/'
function openPortal(){
 location.href=portal+(names.some(n=>link(n)===location.hash)?location.hash:'')
}
const login=$('#login')
$('#cancelLogin').onclick=()=>login.close()
$('#continue').href=portal+'#login'
$('#account').onclick=()=>login.showModal()
async function reviews(name){
 const response=await fetch(portal+'reviews?area='+encodeURIComponent(name),{credentials:'omit',referrerPolicy:'no-referrer'})
 if(!response.ok)throw Error('Reviews unavailable')
 return response.json()
}
function average(rows,i){
 const values=rows.map(r=>r.scores[i]).filter(Number.isFinite)
 return values.length?(values.reduce((a,b)=>a+b,0)/values.length).toFixed(1):'—'
}
const note='<p>Community ratings out of 5. Safety and affordability reflect personal impressions. A dash means no ratings yet.</p>'
async function toolsPage(page,id){
 detail.innerHTML='<a href="./">← Home</a><h1></h1><div id="panel"></div>'
 const panel=$('#panel')
 const title=$('#detail h1')
 try{
 if(page==='#calculator'){
  title.textContent='Mortgage & ownership costs'
  dispose=calculator(panel,row=>pending=row)
 }else if(page==='#news'){
  title.textContent='Market news'
  news(panel)
 }else if(page==='#map'||page==='#events'){
  title.remove()
  const query=pending
  pending=''
  const cleanup=await explore(panel,query,link)
  if(id===version){
   dispose=cleanup
   if(page==='#events')$('[data-mode="calendar"]').click()
  }
  else cleanup?.()
 }else if(page==='#compare'){
  title.textContent='Compare neighbourhoods'
  const first=savedPair?.[0]||(names.includes(sessionStorage.area)?sessionStorage.area:'Annex')
  const second=savedPair?.[1]||(first==='The Beaches'?'Annex':'The Beaches')
  savedPair=null
  const select=n=>`<select aria-label="Neighbourhood">${names.map(x=>`<option ${x===n?'selected':''}>${x}</option>`).join('')}</select>`
  panel.innerHTML='<p>Percentages show the share of sampled points near each amenity. See each profile for coverage limits.</p>'+note+'<div class="pair">'+select(first)+select(second)+'</div><div id="results"></div>'
  let request=0
  panel.onchange=async()=>{
   const seq=++request
   const pair=Array.from(panel.querySelectorAll('select'),s=>s.value)
   const out=panel.querySelector('#results')
   if(pair[0]===pair[1])return out.textContent='Choose two different neighbourhoods.'
   out.textContent='Loading…'
   try{
    const rows=await Promise.all(pair.map(reviews))
    if(seq!==request)return
    out.innerHTML='<table><tr><th>Neighbourhood</th>'+pair.map((n,i)=>`<th><a href="${link(n)}">${n} →</a></th>`).join('')+'</tr><tr><th>Editorial access</th>'+pair.map(n=>'<td>'+rating(n)+'</td>').join('')+'</tr>'+['Transit · 400 m','Parks · 500 m','Schools · 800 m','Groceries · 1 km'].map((label,i)=>'<tr><th>'+label+'</th>'+pair.map(n=>'<td>'+access[n][2+i]+'%</td>').join('')+'</tr>').join('')+'<tr><th>Resident reviews</th>'+rows.map(r=>'<td>'+r.length+'</td>').join('')+'</tr>'+metrics.map((m,i)=>`<tr><th>${m}</th>${rows.map(r=>'<td>'+average(r,i)+'</td>').join('')}</tr>`).join('')+'</table>'
   }catch{out.textContent='Could not load ratings.'}
  }
  panel.onchange()
 }
 }catch{panel.textContent='Could not load this page. Please refresh.'}
}

let version=0
async function route(){
  for(const a of document.querySelectorAll('nav a')){
    if(a.hash===location.hash)a.setAttribute('aria-current','page')
    else a.removeAttribute('aria-current')
  }
  dispose?.()
  dispose=null
  const id=++version
  const name=names.find(n=>link(n)===location.hash)
  $('#home').hidden=!!name
  detail.hidden=!name
  closeSearch()
  input.value=''
  list.hidden=true
  window.scrollTo(0,0)
  if(['#calculator','#news','#events','#compare','#map'].includes(location.hash)){
    $('#home').hidden=true
    detail.hidden=false
    return toolsPage(location.hash,id)
  }
  if(location.hash==='#finder'){
    $('#home').hidden=true
    detail.hidden=false
    detail.innerHTML='<a href="#browse">← All neighbourhoods</a><div id="finder"></div>'
    return finder($('#finder'),focus,link,pair=>savedPair=pair)
  }
  if(location.hash==='#browse')return browse()
  if(!name)return
  sessionStorage.area=name

  detail.innerHTML=`<a href="./">← Home</a><p>${directory[name]||'Toronto'} · Ontario</p><h1>${name}</h1><a id="local" href="#map">Explore on map →</a> · <a href="#compare">Compare with another neighbourhood →</a>${guide(name)}<div id="reviews">Loading reviews…</div>`
  try{
    safetyData().then(data=>{
     if(id!==version||!population(data,name))return
     const pop=document.createElement('p')
     pop.className='popLine'
     pop.innerHTML=population(data,name)+' · <a href="https://www.arcgis.com/home/item.html?id=ea0cfecdb1de416884e6b0bf08a9e195">TPS / Environics projection</a>'
     $('#detail h1').after(pop)
    })
    $('#local').onclick=()=>pending=name
    const rows=await reviews(name)
    if(id!==version)return
    const avg=i=>average(rows,i)
    $('#reviews').innerHTML=`
    ${rows.length?note+`<div class="grid">${metrics.map((m,i)=>`<div>${m}<strong>★ ${avg(i)} / 5</strong></div>`).join('')}</div>`:''}
    <div class="row"><h2>1 editorial review${rows.length?' · '+rows.length+' resident review'+(rows.length===1?'':'s'):''}</h2><button id="write">Write a review</button></div>
    ${rows.length?'':'<p>Live here? Add your experience and rate the neighbourhood.</p>'}`
    $('#write').onclick=openPortal
    for(const row of rows){
      const article=document.createElement('article')
      article.innerHTML=`<b>★ ${row.scores[0]} / 5</b> · ${row.posted.slice(0,10)}<p></p>`
      article.querySelector('p').textContent=row.comment
      article.prepend((row.author||'Anonymous')+' · ')
      const report=document.createElement('button')
      report.textContent='Report'
      report.onclick=openPortal
      article.append(report)
      $('#reviews').append(article)
    }
  }catch{if(id===version)$('#reviews').innerHTML='<p>Reviews are unavailable here. <a href="'+portal+link(name)+'">Open the review portal →</a></p>'}
}
window.onhashchange=route
route()
