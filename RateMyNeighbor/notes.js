const service='https://ratemyneighbor-toronto.swoonydonkey32.chatgpt.site/map-notes'
function browserKey(){
 const key='rmn.notes.v1'
 if(!localStorage.getItem(key))localStorage.setItem(key,crypto.randomUUID())
 return localStorage.getItem(key)
}
export function attachNotes(map,areaAt){
 const layer=L.layerGroup().addTo(map)
 let placing=false,version=0,closed=false,timer
 const tools=L.control({position:'topright'})
 const bar=L.DomUtil.create('div','noteTools')
 bar.innerHTML='<button type="button">＋ Add a note</button><span role="status"></span>'
 const toggle=bar.firstChild,status=bar.lastChild
 tools.onAdd=()=>bar
 tools.addTo(map)
 L.DomEvent.disableClickPropagation(bar)
 function arm(on){
  placing=on
  toggle.textContent=on?'Cancel pin':'＋ Add a note'
  status.textContent=on?'Tap any Toronto spot':''
  map.getContainer().classList.toggle('placing',on)
 }
 toggle.onclick=()=>{map.closePopup();arm(!placing)}
 async function api(action,fields){
  const r=await fetch(service,{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',referrerPolicy:'no-referrer',body:JSON.stringify({token:browserKey(),action,...fields})})
  const data=await r.json()
  if(!r.ok)throw Error(data)
  return data
 }
 function card(note){
  const box=document.createElement('div')
  box.className='noteCard'
  box.innerHTML='<b></b><p></p><div></div><output></output>'
  box.firstChild.textContent=note.area+' · '+new Date(note.created*1000).toLocaleDateString('en-CA')
  box.querySelector('p').textContent=note.body
  const buttons=box.querySelector('div')
  function button(label,action,value){
   const b=document.createElement('button')
   b.textContent=label
   if(action==='vote'){
    b.setAttribute('aria-pressed',String(note.vote===value))
    b.setAttribute('aria-label',(value===1?'Thumbs up':'Thumbs down')+' '+label.split(' ')[1])
    b.disabled=!!note.mine
   }
   b.onclick=async()=>{
    if(action==='delete'&&!confirm('Delete your public note?'))return
    b.disabled=true
    try{
     await api(action,{id:note.id,value:value===note.vote?0:value})
     if(closed)return
     map.closePopup()
     await refresh(action==='vote'?note.id:null)
    }catch{b.disabled=false;box.lastChild.textContent='Could not save. Try again.'}
   }
   buttons.append(b)
  }
  button('👍 '+note.ups,'vote',1)
  button('👎 '+note.downs,'vote',-1)
  if(note.mine)button('Delete','delete')
  else button('Report','flag')
  L.popup({maxWidth:260}).setLatLng([note.lat,note.lng]).setContent(box).openOn(map)
 }
 async function refresh(openId){
  const current=++version
  const b=map.getBounds()
  try{
   const rows=await api('list',{bounds:[b.getSouth(),b.getNorth(),b.getWest(),b.getEast()]})
   if(current!==version||closed)return
   layer.clearLayers()
   if(!placing)status.textContent=rows.length===200?'Zoom in for more notes':''
   for(const row of rows){
    const icon=L.divIcon({className:'notePin',html:'<span>✎</span>',iconSize:[30,30],iconAnchor:[15,31]})
    L.marker([row.lat,row.lng],{icon,title:'Community note · '+row.area,zIndexOffset:4000})
     .on('click',()=>card(row)).addTo(layer)
    if(row.id===openId)card(row)
   }
  }catch{if(!placing)status.textContent='Notes unavailable'}
 }
 function write(point){
  const {lat,lng}=point
  const area=areaAt([lat,lng])
  if(!area){status.textContent='Choose a spot inside Toronto';return}
  arm(false)
  const form=document.createElement('form')
  form.className='noteCard'
  form.innerHTML='<b></b><label>Public note<textarea required maxlength="400" placeholder="What should neighbours know?"></textarea></label><small>Pin and text are public. Omit names, home addresses and personal details.</small><button>Post note</button><output></output>'
  form.firstChild.textContent=area
  form.onsubmit=async e=>{
   e.preventDefault()
   const body=form.querySelector('textarea').value.trim()
   if(!body)return
   const button=form.querySelector('button')
   button.disabled=true
   try{
    const result=await api('add',{area,lat,lng,body})
    if(closed)return
    map.closePopup()
    await refresh(result.id)
   }catch(e){button.disabled=false;form.lastChild.textContent=e.message||'Could not post note.'}
  }
  L.popup({maxWidth:260}).setLatLng(point).setContent(form).openOn(map)
  form.querySelector('textarea').focus({preventScroll:true})
 }
 map.on('click',e=>{if(placing)write(e.latlng)})
 map.on('moveend',()=>{clearTimeout(timer);timer=setTimeout(refresh,300)})
 const poll=setInterval(()=>{if(!document.hidden&&!placing)refresh()},45000)
 return {get placing(){return placing},reset:()=>arm(false),destroy(){closed=true;clearInterval(poll);clearTimeout(timer)}}
}
