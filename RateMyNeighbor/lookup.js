const short={street:'st',road:'rd',avenue:'ave',av:'ave',boulevard:'blvd',drive:'dr',place:'pl',court:'crt',ct:'crt',crescent:'cres',terrace:'ter',parkway:'pkwy',highway:'hwy',square:'sq',circle:'cir',gardens:'gdns',east:'e',west:'w',north:'n',south:'s',saint:'st'}
const clean=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'')
function street(s){
 return clean(s.toLowerCase().replace(/\b[a-z]+\b/g,w=>short[w]||w))
}
export const {directory,villages,profiles,lakes}=await fetch('./directory.json').then(r=>r.json())
const cache=new Map()
function cached(key){
 if(!cache.has(key)){
  if(cache.size>=6)cache.delete(cache.keys().next().value)
  cache.set(key,load(key).catch(e=>{cache.delete(key);throw e}))
 }
 return cache.get(key)
}
async function load(key){
 const r=await fetch('./geo/'+key+'.bin')
 if(!r.ok)throw Error('Could not load addresses')
 return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()
}
async function lookup(raw,names,local){
 const q=raw.trim().replace(/^(?:(?:apt|unit|suite)\.?\s*|#)\w+[,\s-]+/i,'').replace(/^\d+\s*-\s*(?=\d)/,'')
 const code=clean(q).toUpperCase()
 if(/^[ML]\d[A-Z]?(?:\d[A-Z]?\d?)?$/.test(code)){
  const index=await cached(code.startsWith('L')?'codes':'postal')
  const results=[]
  for(const key in index){
   if(!key.startsWith(code))continue
   const [y,x,info]=index[key]
   results.push({label:key.slice(0,3)+' '+key.slice(3),info,type:'postal',y,x,exact:key===code})
   if(results.length===12)break
  }
  return results
 }
 const number=q.match(/^\d+/)?.[0]
 if(number){
  const muni=[...Object.keys(directory),'Toronto','Etobicoke','Scarborough','North York','East York'].sort((a,b)=>b.length-a.length)
  const input=q.replace(/\s+(unit\b|apt\b|suite\b|#).*$/i,'').replace(/[,\s]+(?:canada|ontario|on\b|[LM]\d[A-Z]\s?\d[A-Z]\d).*$/i,'').trim()
  const city=muni.find(n=>input.toLowerCase().endsWith(' '+n.toLowerCase())||input.toLowerCase().endsWith(','+n.toLowerCase()))
  const term=street((city?input.slice(0,-city.length):input).split(',')[0])
  const jobs=[]
  if(!city||!directory[city])jobs.push(cached(number[0]))
  if(!local&&(!city||directory[city]))jobs.push(cached('addr'+Number(number)%64))
  const matches=[]
  for(const rows of await Promise.all(jobs)){
   for(const [label,info,y,x] of rows){
    if(local&&!['former Toronto','North York','East York','Toronto'].includes(info))continue
    if(!label.startsWith(number)||/\d/.test(label[number.length]||''))continue
    if(city&&city!=='Toronto'&&info!==city)continue
    const value=street(label)
    if(value.startsWith(term))matches.push({label,info,y,x,type:'home',exact:value===term})
   }
  }
  return matches.sort((a,b)=>b.exact-a.exact||a.label.localeCompare(b.label)).slice(0,12)
 }
 const term=clean(q)
 const rows=names.map(label=>({label,info:directory[label]||'Toronto',type:'area',exact:clean(label)===term||clean('the '+label)===term}))
 for(const [label,info,y,x] of local?[]:villages){
  if(clean(label).includes(term)||clean(label+info)===term)rows.push({label,info,y,x,type:'community',exact:clean(label)===term||clean(label+info)===term})
 }
 if('northyork'.startsWith(term))rows.push({label:'North York',info:'North York Centre',type:'community',y:43.7674,x:-79.4139,exact:term==='northyork'})
 if('toronto'.startsWith(term))rows.push({label:'Toronto',info:'City map',type:'city',exact:term==='toronto'})
 return rows.filter(r=>r.exact||clean(r.label).includes(term)).sort((a,b)=>b.exact-a.exact||Number(b.type==='area')-Number(a.type==='area')).slice(0,12)
}
export function bindSearch(form,list,names,pick){
 const input=form.querySelector('input')
 let seq=0,timer
 function hide(){
  clearTimeout(timer)
  seq++
  list.hidden=true
 }
 async function run(submit){
  const id=++seq
  const raw=input.value.trim()
  if(!raw)return hide()
  list.hidden=false
  list.textContent='Searching…'
  try{
   const matches=await lookup(raw,names,form.id==='search')
   const rows=form.id==='findHome'?matches.filter(r=>r.type==='home'):matches
   if(id!==seq)return
   function go(row){hide();pick(row)}
   if(submit&&rows.length&&(rows.length===1||rows[0].exact&&!rows[1].exact))return go(rows[0])
   list.textContent=rows.length?'':/^[ml]\d/i.test(raw)?'Postal code unavailable. Try a GTA street address.':'No match. Try a house number and street, e.g. 100 Queen St W.'
   if(!rows.length&&form.id==='search')list.innerHTML='No local match. <a href="#map">Search the full GTA map →</a>'
   for(const row of rows){
    const b=document.createElement('button')
    b.type='button'
    b.textContent=row.label
    const hint=document.createElement('small')
    hint.textContent=row.type==='postal'?'Postal area · '+row.info:row.info
    b.append(hint)
    b.onclick=()=>go(row)
    list.append(b)
   }
  }catch(err){if(id===seq)list.textContent='Unable to search right now. Please retry.'}
 }
 form.onsubmit=e=>{e.preventDefault();hide();run(true)}
 input.oninput=()=>{hide();timer=setTimeout(()=>run(false),90)}
 form.onkeydown=e=>{
  if(e.key==='Escape'){hide();input.focus()}
  if(list.hidden)return
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
   e.preventDefault()
   const next=e.key==='ArrowDown'?e.target.nextElementSibling:e.target.previousElementSibling
   if(e.target===input)list.querySelector('button')?.focus()
   else (next||input).focus()
  }
 }
 return hide
}

export async function postalCentre(code){return (await cached('postal'))[code]}
