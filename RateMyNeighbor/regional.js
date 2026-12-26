// Keep regional streets, park polygons and buildings off the initial citywide map.
export function regionLayers(map,region,data,notify){
 const cache=new Map()
 const group=L.layerGroup().addTo(map)
 map.createPane('regional').style.zIndex=310
 map.getPane('regional').style.pointerEvents='none'
 const renderer=L.canvas({pane:'regional',padding:.15})
 let seq=0
 return async (z,view,showParks,drawRoads,boxes)=>{
  const id=++seq
  group.clearLayers()
  if(z<11)return
  const keys=region.streets.filter(key=>{
   const [i,j]=key.split('-').map(Number)
   return view.pad(.1).intersects([[43+j*.08,-81+i*.08],[43+(j+1)*.08,-81+(i+1)*.08]])
  })
  for(const k of cache.keys())if(!keys.includes(k))cache.delete(k)
  try{
   const chunks=await Promise.all(keys.map(k=>{
    if(!cache.has(k))cache.set(k,data('street'+k))
    return cache.get(k)
   }))
   if(id!==seq||!map.getContainer().isConnected)return
   const roads=[],parks=[],water=[]
   for(const chunk of chunks)for(const row of chunk){
    const [kind,,line]=row
    if(kind<7)roads.push(row)
    else if(line.length>=3)(kind===8?parks:water).push([line])
   }
   const fill=(rings,colour)=>L.polygon(rings,{renderer,interactive:false,stroke:false,fillColor:colour,fillOpacity:.93}).addTo(group)
   if(showParks&&parks.length)fill(parks,'#b6e3ac')
   if(water.length)fill(water,'#b8def1')
   drawRoads(z,view,boxes,roads)
  }catch{cache.clear();notify()}
 }
}
