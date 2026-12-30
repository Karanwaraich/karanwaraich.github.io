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
// Bounded prefix edit distance, including transposed letters. Never change a house number.
function typo(term,value){
 if(term.length<4)return Infinity
 const limit=term.length<6?1:term.length<10?2:3
 if(value.length<term.length-limit)return Infinity
 const width=Math.min(value.length,term.length+limit)
 let older,prev=Array.from({length:width+1},(_,j)=>j)
 for(let i=1;i<=term.length;i++){
  const row=[i]
  for(let j=1;j<=width;j++){
   row[j]=Math.min(row[j-1]+1,prev[j]+1,prev[j-1]+Number(term[i-1]!==value[j-1]))
   if(i>1&&j>1&&term[i-1]===value[j-2]&&term[i-2]===value[j-1])row[j]=Math.min(row[j],older[j-2]+1)
  }
  if(Math.min(...row)>limit)return Infinity
  older=prev
  prev=row
 }
 const score=Math.min(...prev)
 return score<=limit?score:Infinity
}
function suggestions(rows,term,value){
 return rows.map(row=>({...row,edits:typo(term,value(row))})).filter(row=>Number.isFinite(row.edits))
  .sort((a,b)=>a.edits-b.edits||a.label.length-b.label.length||a.label.localeCompare(b.label)).slice(0,5)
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
  const matches=[],others=[]
  for(const rows of await Promise.all(jobs)){
   for(const [label,info,y,x,postcode] of rows){
    if(local&&!['former Toronto','North York','East York','Toronto'].includes(info))continue
    if(!label.startsWith(number)||/\d/.test(label[number.length]||''))continue
    if(city&&city!=='Toronto'&&info!==city)continue
    const value=street(label)
    const row={label,info,y,x,postcode,type:'home',exact:value===term}
    if(value.startsWith(term))matches.push(row)
    else if(term.length>=number.length+4)others.push(row)
   }
  }
  if(!matches.length)return suggestions(others,term.slice(number.length),r=>street(r.label).slice(number.length))
  return matches.sort((a,b)=>b.exact-a.exact||a.label.localeCompare(b.label)).slice(0,12)
 }
 const term=clean(q)
 const rows=names.map(label=>({label,info:directory[label]||'Toronto',type:'area',exact:clean(label)===term||clean('the '+label)===term}))
 for(const [label,info,y,x] of local?[]:villages){
  if(clean(label).includes(term)||clean(label+info)===term)rows.push({label,info,y,x,type:'community',exact:clean(label)===term||clean(label+info)===term})
 }
 if('northyork'.startsWith(term))rows.push({label:'North York',info:'North York Centre',type:'community',y:43.7674,x:-79.4139,exact:term==='northyork'})
 if('toronto'.startsWith(term))rows.push({label:'Toronto',info:'City map',type:'city',exact:term==='toronto'})
 const found=rows.filter(r=>r.exact||clean(r.label).includes(term)).sort((a,b)=>b.exact-a.exact||Number(b.type==='area')-Number(a.type==='area')).slice(0,12)
 return found.length?found:suggestions(rows,term,r=>clean(r.label))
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
   function go(row){hide();input.value=[row.label,row.postcode].filter(Boolean).join(", ");pick(row)}
   if(submit&&rows.length&&!rows[0].edits&&(rows.length===1||rows[0].exact&&!rows[1].exact))return go(rows[0])
   list.textContent=rows.length?'':/^[ml]\d/i.test(raw)?'Postal code unavailable. Try a GTA street address.':'No match. Try a house number and street, e.g. 100 Queen St W.'
   if(!rows.length&&form.id==='search')list.innerHTML='No local match. <a href="#map">Search the full GTA map →</a>'
   if(rows[0]?.edits){
    const header=document.createElement('div')
    header.className='suggestHeader'
    header.textContent='Did you mean…'
    list.append(header)
   }
   for(const row of rows){
    const b=document.createElement('button')
    b.type='button'
    const title=document.createElement('span')
    title.textContent=row.label
    b.append(title)
    const hint=document.createElement('small')
    const location=row.info==='former Toronto'?'Toronto':row.info
    hint.textContent=row.type==='postal'?'Postal centre · '+location:location
    title.append(hint)
    const tag=document.createElement('span')
    tag.textContent=row.postcode||({home:'Address',postal:'Postal code',area:'Area',community:'Community',city:'Map'})[row.type]
    b.append(tag)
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
