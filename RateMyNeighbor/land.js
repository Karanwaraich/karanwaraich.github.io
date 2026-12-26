// Decode one local building tile at a time, retaining only the visible blocks.
async function readTile(name){
 const outer=name.startsWith('block'),scale=outer?80000:40000
 const [i,j]=name.slice(outer?5:1).split('-').map(Number)
 const response=await fetch('./geo/'+name+'.bin')
 if(!response.ok)throw Error('Building layer unavailable')
 const view=new DataView(await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()),rings=[]
 let pos=0
 while(pos<view.byteLength){
  const count=view.getUint16(pos,true)
  pos+=2
  const ring=[]
  for(let n=0;n<count;n++,pos+=8){
   ring.push([43+(j*scale+view.getInt32(pos+4,true))/1e6,(outer?-81:-80)+(i*scale+view.getInt32(pos,true))/1e6])
  }
  rings.push(ring)
 }
 return rings
}
export function landscape(map,greens,water,tiles,failed){
 for(const [name,z] of [['land',300],['buildings',320]]){
  const pane=map.createPane(name)
  pane.style.zIndex=z
  pane.style.pointerEvents='none'
 }
 const canvas=L.canvas({pane:'land',padding:.15})
 const blocks=L.canvas({pane:'buildings',padding:.12})
 const polygon=(rings,fillColor)=>L.polygon(rings,{interactive:false,renderer:canvas,stroke:false,fillColor,fillOpacity:1})
 polygon(water,'#b8def1').addTo(map)
 const parks=polygon(greens,'#b6e3ac').addTo(map)
 const cache=new Map(),buildings=L.layerGroup().addTo(map)
 let generation=0
 return async showParks=>{
  if(showParks)parks.addTo(map)
  else parks.remove()
  const id=++generation
  buildings.clearLayers()
  if(map.getZoom()<15.5)return
  const box=map.getBounds().pad(.25)
  const keys=tiles.filter(key=>{
   const outer=key.startsWith('block'),d=outer?.08:.04,west=outer?-81:-80
   const [i,j]=key.slice(outer?5:1).split('-').map(Number)
   return box.intersects([[43+j*d,west+i*d],[43+(j+1)*d,west+(i+1)*d]])
  })
  for(const key of cache.keys())if(!keys.includes(key))cache.delete(key)
  try{
   const chunks=await Promise.all(keys.map(k=>{
    if(!cache.has(k))cache.set(k,readTile(k))
    return cache.get(k)
   }))
   if(id!==generation||!map.getContainer().isConnected)return
   const rings=chunks.flat().filter(r=>box.contains(r[0])).map(r=>[r])
   if(rings.length)L.polygon(rings,{renderer:blocks,interactive:false,color:'#aaa69e',weight:.65,fillColor:'#d6d2c9',fillOpacity:.93}).addTo(buildings)
  }catch{cache.clear();failed()}
 }
}
