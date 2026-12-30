import {access} from './access.js'
import {guides} from './guides.js'
import {reviewsByArea} from './areaReviews.js'
import {population} from './safety.js'

const measures=['Transit · 400 m','Parks · 500 m','Schools · 800 m','Groceries · 1 km']
export function finder(panel,focus,link,compare){
 panel.innerHTML=`<div class="eyeline">Toronto &amp; North York</div><h1>What matters near home?</h1>
 <p>Choose your priorities to rank ${focus.length} neighbourhoods. Each percentage shows how many sampled postal centres have a mapped destination within the distance shown.</p>
 <div id="priority">${measures.map((m,i)=>`<label><input type="checkbox" ${i<2?'checked':''}>${m}</label>`).join('')}</div>
 <p class="fine">Match is the average of your selected percentages. Distances are straight lines. School proximity does not establish eligibility.</p>
 <div class="shortline"><label><input type="checkbox" id="onlySaved"> Shortlist only</label><a id="compareSaved" href="#compare" hidden>Compare top two saved →</a><span role="status"></span></div>
 <div id="ranked"></div><button id="expandList">Show more</button>`
 let saved=new Set()
 try{saved=new Set(JSON.parse(localStorage.getItem('rmn.saved')||'[]').filter(n=>focus.includes(n)))}catch{}
 const $=s=>panel.querySelector(s)
 const boxes=[...panel.querySelectorAll('#priority input')]
 let limit=9,stored=true
 function render(){
  const selected=boxes.map((b,i)=>b.checked?i:-1).filter(i=>i>=0)
  const score=n=>selected.reduce((v,i)=>v+access[n][2+i],0)/selected.length
  const rows=focus.filter(n=>!$('#onlySaved').checked||saved.has(n))
  rows.sort((a,b)=>score(b)-score(a)||access[b][0]-access[a][0]||a.localeCompare(b))
  $('.shortline span').textContent=saved.size+' saved '+(stored?'on this device':'for this visit')
  const shortlist=rows.filter(n=>saved.has(n)).slice(0,2)
  $('#compareSaved').hidden=shortlist.length<2||!selected.length
  $('#compareSaved').onclick=()=>compare(shortlist)
  $('#expandList').hidden=!selected.length||rows.length<=limit
  $('#ranked').innerHTML=!selected.length?'Choose at least one priority.':rows.slice(0,limit).map(n=>`<section>
   <div class="match">${Math.round(score(n))}% match</div>
   <h2><a href="${link(n)}">${n} →</a></h2>
   ${selected.map(i=>`<div class="measure"><span>${measures[i]}</span><b>${access[n][2+i]}%</b></div>`).join('')}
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
export function report(address,name,items,dist,radius,tps){
 const modal=document.createElement('dialog')
 modal.id='homeReport'
 modal.setAttribute('aria-label','Address report')
 modal.innerHTML=`<div class="reportActions"><button>Print / Save PDF</button><button>Close</button></div>
 <h2></h2><p class="reportArea"></p><p class="reportReview"></p>
 <h3>Nearby within ${radius} m</h3><div id="proximity"></div>
 <p class="fine">Straight-line distances to mapped locations. Stops may serve multiple directions. Check school catchments with the school board. Missing listings do not imply no services.</p>
 <div id="reportCrime"></div>
 <p class="fine">Sources · Toronto Open Data, TTC, OpenStreetMap and Toronto Police Service. Population projections by Environics Analytics. Prepared ${new Date().toLocaleDateString('en-CA')}.</p>`
 modal.querySelector('h2').textContent=address
 modal.querySelector('.reportArea').textContent=[name,population(tps,name)].filter(Boolean).join(' · ')
 modal.querySelector('.reportReview').textContent=guides[name]?.[0]||reviewsByArea[name]||''
 const add=(target,label,value)=>{
  const row=document.createElement('div'),b=document.createElement('b'),span=document.createElement('span')
  row.className='measure'
  b.textContent=label
  span.textContent=value
  row.append(b,span)
  modal.querySelector(target).append(row)
 }
 for(const [title,kinds] of [['Transit',[2,3,4,5,8]],['School',[0]],['Park',[6]],['Groceries',[1]],['Recreation',[7]]]){
  const matches=items.filter(p=>kinds.includes(p[0]))
  const p=matches[0]
  add('#proximity',title+' ('+matches.length+')',p?p[3]+' · '+Math.round(dist(p))+' m':'No mapped match')
 }
 const area=tps?.areas[name]
 if(area){
  const title=document.createElement('h3')
  title.textContent='Neighbourhood reports · '+tps.start+' to '+tps.end
  modal.querySelector('#reportCrime').append(title,'TPS counts for the whole neighbourhood, independent of your radius.')
  for(const [type,count] of Object.entries(area.counts))add('#reportCrime',type,count)
 }
 modal.querySelector('button').onclick=()=>window.print()
 modal.querySelector('button:last-child').onclick=()=>modal.close()
 modal.onclose=()=>modal.remove()
 document.body.append(modal)
 modal.showModal()
}
