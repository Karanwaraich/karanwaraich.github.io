const source='https://raw.githubusercontent.com/Karanwaraich/karanwaraich.github.io/main/RateMyNeighbor/safety.json'
let snapshot
export function safetyData(){
 async function read(path){
  const r=await fetch(path,{signal:AbortSignal.timeout(4500),referrerPolicy:'no-referrer'})
  if(!r.ok)throw Error('Unavailable')
  return r.json()
 }
 return snapshot??=read(source).catch(()=>read('./safety.json')).catch(()=>null)
}
export function population(data,name){
 const area=data?.areas[name]
 return area?'Population · '+area.population.toLocaleString('en-CA')+' ('+data.year+' est.)':''
}
export function policeLayer(data,bar){
 if(!data){
  bar.textContent='Toronto Police data unavailable. Reload to retry.'
  return null
 }
 const select=document.createElement('select')
 select.setAttribute('aria-label','Reported crime category')
 const types=new Set(Object.values(data.areas).flatMap(a=>Object.keys(a.counts)))
 for(const t of [...types].sort())select.add(new Option(t,t))
 select.value='Auto Theft'
 const palette=['#faf3df','#f6d296','#e68d56','#b64544','#642654']
 bar.innerHTML=`<span>Reports per 1,000 residents</span><div class="key">${['0','<1','1–2.9','3–5.9','6+'].map((s,i)=>`<span><i style="background:${palette[i]}"></i>${s}</span>`).join('')}</div>
 <details><summary>TPS · ${data.start} to ${data.end}</summary>
 Preliminary Toronto Police Service counts by report date. Areas outside Toronto have no coverage. Unassigned reports excluded. Rates use ${data.year} Environics Analytics population projections. Visitors and reporting patterns affect rates. These figures cannot measure personal risk.
 <a href="https://www.arcgis.com/home/item.html?id=cd594c082591479887f54eef41394b36">TPS reports</a> · <a href="https://www.arcgis.com/home/item.html?id=ea0cfecdb1de416884e6b0bf08a9e195">Population source</a> · <a href="https://www.ontario.ca/page/open-government-licence-ontario">Open Government Licence – Ontario</a></details>`
 bar.prepend(select)
 function stats(n){
  const a=data.areas[n]
  if(!a)return null
  const total=a.counts[select.value]||0,rate=total*1000/a.population
  const rounded=Math.round(rate*10)/10
  return {total,rate:rate&&rounded===0?'&lt;0.1':rounded.toFixed(1),color:palette[!total?0:rounded<1?1:rounded<3?2:rounded<6?3:4]}
 }
 return {select,stats,description(n){
  const s=stats(n)
  return s?`<b>${select.value} · ${s.total.toLocaleString('en-CA')}</b><br>${s.rate} per 1,000 residents<br>${data.start} to ${data.end}`:'Outside Toronto Police coverage'
 }}
}
