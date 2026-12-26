import {bindSearch,directory,profiles} from './lookup.js'
import {explore} from './explore.js'
let dispose, pending=''
const $ = s=>document.querySelector(s)
const areas=await fetch('./areas.json').then(r=>r.json())
Object.assign(areas,profiles)
const names=Object.keys(areas).sort()
const featured=['Annex','The Beaches','Trinity-Bellwoods','High Park North','Kensington-Chinatown','South Riverdale']
const metrics=['Overall','Walkability','Public transit','Parks & green space','Safety','Affordability']
const link=name=>'#area/'+encodeURIComponent(name)
const silhouette=name=>`<svg viewBox="0 0 100 100" aria-hidden="true"><polygon points="${areas[name]}"/></svg>`
function card(name){
 const i=featured.indexOf(name)
 if(i<0)return `<a href="${link(name)}">${silhouette(name)}${name}<i>→</i></a>`
 return `<a class="scene" href="${link(name)}"><span class="picture" style="--x:${i%2*100}%;--y:${[3,50,97][Math.floor(i/2)]}%"></span><span class="caption">${name}<i>→</i></span></a>`
}
function cards(all,region=''){
 const subset=names.filter(n=>!region||(directory[n]||'Toronto')===region)
 $('#cards').innerHTML=(all?subset:featured).map(card).join('')
 $('#more').textContent=all?'Featured ↑':'View all '+names.length+' →'
 $('#more').dataset.all=String(all)
 for(const b of document.querySelectorAll('.regions button'))b.setAttribute('aria-pressed',String(region===b.textContent))
}
$('#more').onclick=()=>cards($('#more').dataset.all!=='true')
for(const b of document.querySelectorAll('.regions button'))b.onclick=()=>cards(true,b.textContent)
const input=$('#search input'), list=$('#matches')
const closeSearch=bindSearch($('#search'),list,names,row=>{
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
 detail.innerHTML='<a href="./">← Search the GTA</a><h1></h1><div id="panel"></div>'
 const panel=$('#panel')
 const title=$('#detail h1')
 try{
 if(page==='#map'){
  title.remove()
  const query=pending
  pending=''
  const cleanup=await explore(panel,query,link)
  if(id===version)dispose=cleanup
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
  if(['#compare','#map'].includes(location.hash)){
    $('#home').hidden=true
    detail.hidden=false
    return toolsPage(location.hash,id)
  }
  if(!name){
    cards(location.hash==='#browse')
    if(location.hash==='#browse') $('.row').scrollIntoView()
    return
  }
  sessionStorage.area=name

  detail.innerHTML=`<a href="./">← Search the GTA</a><p>${directory[name]||'Toronto'} · Ontario</p><h1>${name}</h1><a id="local" href="#map">Explore on map →</a> · <a href="#compare">Compare with another neighbourhood →</a>${note}<div id="reviews">Loading reviews…</div>`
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
