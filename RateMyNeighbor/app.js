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
const link=name=>'#area/'+encodeURIComponent(name)
const focus=Object.keys(guides).sort()
const photos=[
 [
  "waterfront",
  "Harbourfront-CityPlace",
  "Toronto waterfront",
  "Golden light over the CN Tower and Lake Ontario"
 ],
 [
  "cabbagetown",
  "Cabbagetown-South St.James Town",
  "Cabbagetown",
  "Victorian homes beneath mature trees in Cabbagetown"
 ],
 [
  "square",
  "Yonge-Bay Corridor",
  "Nathan Phillips Square",
  "Skaters at dusk in Nathan Phillips Square"
 ],
 [
  "college",
  "University",
  "University College",
  "University College framed by autumn foliage"
 ],
 [
  "humber",
  "Humber Bay Shores",
  "Humber Bay",
  "Humber Bay Arch Bridge beside Lake Ontario"
 ],
 [
  "islands",
  "St Lawrence-East Bayfront-The Islands",
  "Toronto Islands",
  "The Toronto skyline across the water at sunset"
 ]
]
const toggle=$('#menuToggle')
function closeNav(){toggle.setAttribute('aria-expanded','false')}
toggle.onclick=()=>toggle.setAttribute('aria-expanded',String(toggle.getAttribute('aria-expanded')!=='true'))
$('#siteNav').addEventListener('click',closeNav)
document.addEventListener('pointerdown',e=>{if(!e.target.closest('header'))closeNav()})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&toggle.getAttribute('aria-expanded')==='true'){closeNav();toggle.focus()}})
$('#search input').addEventListener('focus',()=>{
 if(matchMedia('(max-width:650px)').matches)$('#search').scrollIntoView({block:'start'})
})
let slide=0
function showPhoto(delta){
 slide=(slide+delta+photos.length)%photos.length
 const [file,name,label,alt]=photos[slide]
 $('#view').src='./images/local-'+file+'.jpg'
 $('#view').dataset.scene=file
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
 <div class="photoGuides">${photos.slice(1,4).map(([file,name,label,alt])=>`<a href="${link(name)}"><img src="./images/local-${file}.jpg" alt="${alt}"><span>${label} ↗</span></a>`).join('')}</div>
 <input id="filter" type="search" placeholder="Filter by name" aria-label="Filter neighbourhoods">
 <div id="directory"></div>`
 const filter=$('#filter')
 filter.addEventListener('input',()=>{$('.photoGuides').hidden=!!filter.value.trim()})
 function render(){
  const matches=focus.filter(n=>n.toLowerCase().includes(filter.value.trim().toLowerCase()))
  $('#directory').innerHTML=matches.map(n=>`<a href="${link(n)}">${n} <small>→</small></a>`).join('')||'No neighbourhoods found.'
 }
 filter.oninput=render
 render()
}
function guide(name){
 const [count,...shares]=access[name]
 const [review,share,type,transit]=guides[name]||[reviewsByArea[name]]
 const categories=['Transit · 400 m','Park · 500 m','School · 800 m','Groceries · 1 km']
 const coverage=count?count.toLocaleString('en-CA')+' mapped postal centres':'One map centre only · no postal samples'
 return `<section class="guide">
 <b>Neighbourhood guide · December 2026</b>
 <p>${review}</p>
 ${share?`<p>In 2021, ${share}% of occupied homes were ${type}. Public transit was the main way to work for ${transit}% of commuters.</p>`:''}
 <small>${coverage}. ${count<10?'Limited coverage makes this estimate unsuitable for comparing communities. ':''}${count?'Share within each distance of a mapped location.':'These results describe the centre point alone.'}</small>
 <div class="accessStats">${categories.map((c,i)=>`<div>${c}<strong>${count?shares[i]+'%':shares[i]?'Mapped nearby':'No match'}</strong></div>`).join('')}</div>
 <details><summary>About the local access data</summary>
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
  panel.innerHTML='<p>Percentages show the share of sampled points near each amenity. See each profile for coverage limits.</p><div class="pair">'+select(first)+select(second)+'</div><div id="results"></div>'
  panel.onchange=()=>{
   const pair=Array.from(panel.querySelectorAll('select'),s=>s.value)
   const out=panel.querySelector('#results')
   if(pair[0]===pair[1])return out.textContent='Choose two different neighbourhoods.'
   const row=(label,value)=>`<tr><th>${label}</th>${pair.map(n=>`<td>${value(n)}</td>`).join('')}</tr>`
   const fields=['Transit · 400 m','Parks · 500 m','Schools · 800 m','Groceries · 1 km']
   out.innerHTML='<table><tr><th>Neighbourhood</th>'+pair.map(n=>`<th><a href="${link(n)}">${n} →</a></th>`).join('')+'</tr>'+
    row('Postal centres',n=>access[n][0]<10?'Limited data':access[n][0])+
    fields.map((m,i)=>row(m,n=>access[n][0]?access[n][1+i]+'%':'—')).join('')+'</table>'
  }
  panel.onchange()
 }
 }catch{panel.textContent='Could not load this page. Please refresh.'}
}

let version=0
async function route(){
  const page=location.hash.split('/')[0]
  detail.dataset.page=page.slice(1)
  const scene=photos.find(([,name])=>link(name)===location.hash)?.[0]||({'#compare':'islands','#news':'square','#calculator':'cabbagetown','#finder':'humber'})[page]
  if(scene)detail.style.setProperty('--scene','url("./images/local-'+scene+'.jpg")')
  else detail.style.removeProperty('--scene')
  detail.classList.toggle('photographic',!!scene)
  for(const a of document.querySelectorAll('nav a')){
    if(a.hash===location.hash)a.setAttribute('aria-current','page')
    else a.removeAttribute('aria-current')
  }
  dispose?.()
  dispose=null
  detail.replaceChildren()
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

  detail.innerHTML=`<a href="./">← Home</a><p>${directory[name]||'Toronto'} · Ontario</p><h1>${name}</h1><a id="local" href="#map">Explore on map →</a> · <a href="#compare">Compare with another neighbourhood →</a>${guide(name)}<div id="reviews">Loading local perspectives…</div>`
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
    $('#reviews').innerHTML=`
    <div class="row"><h2>Local perspectives</h2><button id="write">Share a perspective</button></div>
    ${rows.length?'':'<p>What would you tell someone moving here?</p>'}`
    $('#write').onclick=openPortal
    for(const row of rows){
      const article=document.createElement('article')
      article.innerHTML=`${row.posted.slice(0,10)}<p></p>`
      article.querySelector('p').textContent=row.comment
      article.prepend((row.author||'Anonymous')+' · ')
      const report=document.createElement('button')
      report.textContent='Report'
      report.onclick=openPortal
      article.append(report)
      $('#reviews').append(article)
    }
  }catch{if(id===version)$('#reviews').innerHTML='<p>Local perspectives are unavailable here. <a href="'+portal+link(name)+'">Open the community portal →</a></p>'}
}
window.onhashchange=route
route()
