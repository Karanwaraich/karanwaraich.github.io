import {briefing} from './briefing.js'
import {calculator,news} from './buyer.js'
import {guides} from './guides.js'
import {bindSearch,directory,profiles} from './lookup.js'
import {explore} from './explore.js'
let dispose, pending=''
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
 <p>Toronto &amp; North York · <a href="#map">View the full GTA map →</a></p>
 <input id="filter" type="search" placeholder="Filter by name" aria-label="Filter neighbourhoods">
 <div id="directory"></div>`
 const filter=$('#filter')
 function render(){
  const matches=focus.filter(n=>n.toLowerCase().includes(filter.value.trim().toLowerCase()))
  $('#directory').innerHTML=matches.map(n=>`<a href="${link(n)}">${n} →</a>`).join('')||'No neighbourhoods found.'
 }
 filter.oninput=render
 render()
}
function guide(name){
 if(!Object.hasOwn(guides,name))return ''
 const [review,share,type,transit]=guides[name]
 return `<section class="guide"><b>Editorial review</b><p>${review}</p>
 <p>In 2021, ${share}% of occupied homes were ${type}. Public transit was the main way to work for ${transit}% of commuters.</p>
 <small>Local guide based on <a href="https://www.openstreetmap.org/search?query=${encodeURIComponent(name+', Toronto, Ontario')}">OpenStreetMap</a> and <a href="https://open.toronto.ca/dataset/neighbourhood-profiles/">City of Toronto neighbourhood profiles</a>. Commute figures reflect pandemic conditions.</small></section>`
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
   if(page==='#events')$('#festivals').click()
  }
  else cleanup?.()
 }else if(page==='#compare'){
  title.textContent='Compare neighbourhoods'
  const first=names.includes(sessionStorage.area)?sessionStorage.area:'Annex'
  const select=n=>`<select aria-label="Neighbourhood">${names.map(x=>`<option ${x===n?'selected':''}>${x}</option>`).join('')}</select>`
  panel.innerHTML=note+'<div class="pair">'+select(first)+select(first==='The Beaches'?'Annex':'The Beaches')+'</div><div id="results"></div>'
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
    out.innerHTML='<table><tr><th>Reviews</th>'+pair.map((n,i)=>`<th><a href="${link(n)}">${n} (${rows[i].length}) →</a></th>`).join('')+'</tr>'+metrics.map((m,i)=>`<tr><th>${m}</th>${rows.map(r=>'<td>'+average(r,i)+'</td>').join('')}</tr>`).join('')+'</table>'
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
  if(location.hash==='#browse')return browse()
  if(!name)return
  sessionStorage.area=name

  detail.innerHTML=`<a href="./">← Home</a><p>${directory[name]||'Toronto'} · Ontario</p><h1>${name}</h1><a id="local" href="#map">Explore on map →</a> · <a href="#compare">Compare with another neighbourhood →</a>${guide(name)}${note}<div id="reviews">Loading reviews…</div>`
  try{
    $('#local').onclick=()=>pending=name
    const rows=await reviews(name)
    if(id!==version)return
    const avg=i=>average(rows,i)
    $('#reviews').innerHTML=`<div class="grid">${metrics.map((m,i)=>`<div>${m}<strong>★ ${avg(i)} / 5</strong></div>`).join('')}</div>
    <div class="row"><h2>${rows.length} review${rows.length===1?'':'s'}</h2><button id="write">Write a review</button></div>
    ${rows.length?'':'<p>Be the first to share your experience here.</p>'}`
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
