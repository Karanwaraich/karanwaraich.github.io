const short={street:'st',road:'rd',avenue:'ave',av:'ave',boulevard:'blvd',drive:'dr',place:'pl',court:'crt',ct:'crt',crescent:'cres',terrace:'ter',parkway:'pkwy',highway:'hwy',square:'sq',circle:'cir',gardens:'gdns',east:'e',west:'w',north:'n',south:'s',saint:'st'}
const clean=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'')
function street(s){
 return clean(s.toLowerCase().replace(/\b[a-z]+\b/g,w=>short[w]||w))
}
let digit,addresses,postal
async function load(key){
 const r=await fetch('./geo/'+key+'.bin')
 if(!r.ok)throw Error('Could not load addresses')
 return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()
}
async function lookup(raw,names){
 const q=raw.trim().replace(/^(?:(?:apt|unit|suite)\.?\s*|#)\w+[,\s-]+/i,'').replace(/^\d+\s*-\s*(?=\d)/,'')
 const code=clean(q).toUpperCase()
 if(/^M\d[A-Z]?(?:\d[A-Z]?\d?)?$/.test(code)){
  postal??=load('postal').catch(e=>{postal=null;throw e})
  const index=await postal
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
  const key=number[0]
  if(key!==digit){
   digit=key
   addresses=load(key).then(rows=>{
    const index=new Map()
    for(const [label,info,y,x] of rows){
     const num=label.match(/^\d+/)[0]
     if(!index.has(num))index.set(num,[])
     index.get(num).push({label,info,y,x,type:'home',value:street(label)})
    }
    return index
   }).catch(e=>{if(digit===key)digit=null;throw e})
  }
  const term=street(q.split(',')[0].replace(/\s+(?:apt\.?|unit|suite|#|toronto|etobicoke|scarborough|north york|east york|ontario|on\b|canada|M\d[A-Z]\s?\d[A-Z]\d).*$/i,''))
  const matches=(await addresses).get(number)||[]
  return matches.filter(r=>r.value.startsWith(term)).map(r=>({...r,exact:r.value===term})).sort((a,b)=>b.exact-a.exact).slice(0,12)
 }
 const term=clean(q)
 return names.map(label=>({label,info:'Neighbourhood',type:'area',exact:clean(label)===term||clean('the '+label)===term}))
  .filter(r=>r.exact||clean(r.label).includes(term)).sort((a,b)=>b.exact-a.exact).slice(0,12)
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
  list.textContent='Searching Toronto…'
  try{
   const rows=await lookup(raw,names)
   if(id!==seq)return
   function go(row){hide();pick(row)}
   if(submit&&rows.length&&(rows.length===1||rows[0].exact&&!rows[1].exact))return go(rows[0])
   list.textContent=rows.length?'':/^m\d/i.test(raw)?'Postal code unavailable. Try a Toronto street address.':'No match. Try a house number and street, e.g. 100 Queen St W.'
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
