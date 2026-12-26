// All layers share a 1500-unit horizontal coordinate system, including the hit map.
function surface(w,h){
 const c=document.createElement('canvas')
 c.width=Math.ceil(w);c.height=Math.ceil(h)
 return c
}
function bounds(path){
 const xs=[],ys=[]
 for(const [,op,args] of path.matchAll(/([MLHVQ])([\d. ]+)/g)){
  const a=args.trim().split(/ +/).map(Number)
  if(op==='V')ys.push(...a)
  else if(op==='H')xs.push(...a)
  else for(let i=0;i<a.length;i+=2){xs.push(a[i]);ys.push(a[i+1])}
 }
 const x=Math.floor(Math.min(...xs))-1,y=Math.floor(Math.min(...ys))-1
 return {x,y,w:Math.ceil(Math.max(...xs))-x+1,h:Math.ceil(Math.max(...ys))-y+1}
}

// Window interiors surveyed on the original 4500px photograph. Coordinates
// are local to each 1500px-wide crop, beginning at scanline 945.
// [left, top, width, height] restricts sampling to a specific glazed opening.
// The light mask uses the actual photograph, never a repeated floor pattern.
const glazing=[
 [0,'The Quay · West',102,[[169,441,4,5],[176,448,4,5],[191,463,4,4],[174,484,4,6],[198,492,5,5],[189,506,5,6],[189,514,4,5],[173,521,4,6]]],
 [0,'The Quay · East',102,[[460,441,3,6],[459,456,4,5],[466,463,3,5],[458,485,4,6],[464,492,5,6],[479,514,4,5],[478,528,4,6]]],
 [0,'Harbour View Estates I',100,[[273,322,6,5],[272,351,5,3],[281,365,3,5],[235,371,7,4],[236,378,6,3],[280,392,4,5]]],
 [0,'300 Front Street West',101,[[1110,268,4,6],[1118,269,3,5],[1100,276,7,4],[1118,282,5,5],[1099,290,4,4],[1117,296,5,5],[1110,303,3,4]]],
 [0,'Rogers Centre',-1,[[782,528,26,26],[815,529,26,26],[850,529,26,25]]],
 [1,'The Ritz-Carlton, Toronto',83,[[18,219,5,6],[46,221,5,3],[54,234,7,5],[81,248,7,5],[28,262,5,5],[27,269,6,5],[44,292,8,3],[90,298,6,5],[61,340,8,5],[61,347,8,5]]],
 [1,'The Riviera',85,[[115,423,6,5],[128,462,12,5],[115,470,5,5],[127,478,13,5],[115,486,6,5],[127,510,13,5],[127,534,12,4],[288,439,12,5],[288,478,12,5],[287,494,13,5],[287,518,14,5]]],
 [1,'TD Terrace',88,[[395,161,21,4],[422,161,27,4],[399,178,43,4],[451,187,18,3],[407,195,32,3],[468,203,26,3],[390,211,14,3],[419,220,18,3],[459,228,31,3],[390,244,13,4],[391,277,12,3],[390,310,14,4],[392,343,12,4]]],
 [1,'Queen’s Quay Terminal',-1,[[779,503,14,6],[816,503,15,6],[835,503,14,6],[891,503,14,6],[760,515,14,4],[779,515,14,4],[872,515,14,4],[891,515,14,4],[816,533,15,6],[835,533,14,6],[891,533,14,6],[873,544,13,5]]],
 [1,'First Canadian Place',124,[[996,83,28,2],[1044,83,20,2],[1010,90,32,2],[1052,97,18,2],[995,104,34,2],[1033,104,24,2],[1030,117,42,2],[996,124,18,2],[1043,131,25,2],[1002,138,36,2],[1015,145,32,2]]],
 [2,'Westin Harbour Castle',72,[[386,344,6,4],[367,359,7,3],[358,373,3,4],[356,387,8,4],[349,416,3,3],[350,458,4,4],[379,472,9,4],[351,480,3,3],[379,493,9,4],[623,333,3,3],[623,346,3,4],[624,382,4,4],[602,383,4,4],[604,397,3,4],[614,398,3,3],[625,404,4,4],[647,477,4,4]]],
 [2,'Residences of the World Trade Centre II',85,[[455,416,8,5],[488,424,4,5],[448,460,5,4],[457,473,7,4],[489,480,6,5],[511,494,5,3],[490,513,7,5]]],
 [2,'One Yonge Street',56,[[764,370,15,5],[783,379,15,6],[783,397,15,6],[748,415,15,3],[748,442,16,6],[768,470,15,5],[768,479,15,5]]]
]
const clamp=t=>Math.max(0,Math.min(1,t))
function twilight(photo){
 // Re-light the existing RGB channels before any buildings are separated.
 // A single transform retains the colour differences between concrete,
 // coloured glass and brick, including fine relief in the shadows.
 const c=surface(4500,1542),g=c.getContext('2d',{willReadFrequently:true})
 g.drawImage(photo,0,0)
 const pixels=g.getImageData(0,300,4500,1242),p=pixels.data
 for(let i=0;i<p.length;i+=4){
  const r=p[i],v=p[i+1],b=p[i+2]
  const y=300+Math.floor(i/18000)
  const west=1-(i%18000)/18000
  const light=(.27*r+.59*v+.14*b)/255
  const tone=.62+.075*west-.13*clamp((y-1170)/365)
  const rose=light*light*(.55+west)
  p[i]=r*tone+rose*44+3
  p[i+1]=v*tone+rose*7+5
  p[i+2]=b*tone+16+light*10
 }
 g.putImageData(pixels,0,300)
 return c
}
function glassMasks(photo){
 const masks=new Map()
 for(const [block,name,limit,regions] of glazing){
  const left=Math.min(...regions.map(r=>r[0])),top=Math.min(...regions.map(r=>r[1]))
  const w=Math.max(...regions.map(r=>r[0]+r[2]))-left
  const h=Math.max(...regions.map(r=>r[1]+r[3]))-top
  const x=block*1500+left,y=945+top
  const c=surface(w,h),g=c.getContext('2d',{willReadFrequently:true})
  g.drawImage(photo,-x,-y)
  const original=g.getImageData(0,0,w,h).data
  const lit=g.createImageData(w,h),out=lit.data
  for(const [a,b,width,height] of regions){
   for(let j=b-top;j<b-top+height;j++)for(let i=a-left;i<a-left+width;i++){
    const pos=4*(j*w+i),r=original[pos],v=original[pos+1],blue=original[pos+2]
    const lum=.24*r+.62*v+.14*blue
    // Dark pane interiors or blue-green glass. Frames and brighter
    // surrounds stay untouched, even inside the sampled bounds.
    const mask=limit<0?clamp((blue-r-5)/14)*clamp((v-r+4)/12):clamp((limit-lum)/28)
    const glow=clamp(lum/65)
    out[pos]=255
    out[pos+1]=148+glow*75
    out[pos+2]=64+glow*80
    out[pos+3]=mask*(name==='Rogers Centre'?95:160+glow*80)
   }
  }
  g.putImageData(lit,0,0)
  masks.set(name,{c,x:x/3,y:y/3})
 }
 return masks
}
function lighting(g,l,masks){
 const m=masks.get(l.name)
 if(!m&&l.name!=='CN Tower'&&l.name!=='Rogers Centre')return
 g.save()
 g.globalCompositeOperation='source-atop'
 if(m)g.drawImage(m.c,m.x,m.y,m.c.width/3,m.c.height/3)
 // Architectural lighting follows the antenna, observation deck and roof.
 if(l.name==='CN Tower'){
  for(const [a,b,c,d,color] of [[452,111,4,41,'#ff377d'],[450,154,6,34,'#318dff'],[450,189,3,47,'#12ccce'],[437,249,31,2,'#ff9a35'],[435,255,33,2,'#ffdf88'],[436,263,33,2,'#ff335c'],[439,268,25,2,'#709aff'],[451,271,1.6,220,'#ff284e'],[446,271,.65,220,'#9659ff']]){
   g.fillStyle=g.shadowColor=color
   g.shadowBlur=7
   g.fillRect(a,b,c,d)
  }
 }else if(l.name==='Rogers Centre'){
  g.shadowColor='#417bff';g.shadowBlur=9
  for(const [dy,width,color] of [[0,8,'#3355ed'],[3,2,'#a4ceff'],[7,2,'#667df1']]){
   g.beginPath();g.moveTo(195,478+dy);g.quadraticCurveTo(272,402+dy,358,464+dy)
   g.lineWidth=width;g.strokeStyle=color;g.stroke()
  }
 }
 g.restore()
}
function makeSprite(photo,l,k,dusk,masks){
 const {x,y,w,h}=l
 const c=surface(w*k,h*k),g=c.getContext('2d')
 g.scale(k,k);g.translate(-x,-y)
 g.save()
 g.clip(l.path)
 g.drawImage(photo,0,0,1500,photo.height/3)
 if(l.repeat){
  // Only infer floors behind a foreground silhouette. Exposed sections
  // keep their own photographed texture, all the way to the ground.
  const hidden=new Path2D()
  for(const front of landmarks.slice(landmarks.indexOf(l)+1)){
   if(front.x<x+w && front.x+front.w>x && front.y<y+h)hidden.addPath(front.path)
  }
  g.clip(hidden)
  const [a,b]=l.repeat
  for(let yy=b;yy<y+h;yy+=b-a)g.drawImage(photo,x*3,a*3,w*3,(b-a)*3,x,yy,w,b-a)
 }
 g.restore()
 if(dusk)lighting(g,l,masks)
 return c
}
function makeBase(photo,plate,k,dusk){
 const c=surface(1500*k,740*k),g=c.getContext('2d')
 g.scale(k,k)
 if(dusk){
  g.drawImage(plate,0,0,1500,626)
 }else{
  g.drawImage(plate,0,0,1500,624)
  // Retain the original cloud formations above the evolving roofline.
  g.drawImage(photo,0,0,4500,660,0,0,1500,220)
  for(let j=0;j<72;j++){
   g.globalAlpha=1-j/72
   g.drawImage(photo,0,(220+j)*3,3470,3,0,220+j,3470/3,1)
   g.drawImage(photo,3660,(220+j)*3,840,3,1220,220+j,280,1)
  }
  g.globalAlpha=1
  g.drawImage(photo,0,513*3,4500,339,0,513,1500,113)
 }
 g.save();g.translate(0,1252);g.scale(1,-1)
 g.drawImage(c,0,554*k,1500*k,72*k,0,512,1500,114)
 g.restore()
 return c
}
function waterfront(photo,k,dusk){
 const c=surface(1500*k,10*k),g=c.getContext('2d')
 g.scale(k,k)
 g.drawImage(photo,0,503*3,4500,30,0,0,1500,10)
 if(dusk){
  // The sunset plate already contains reflections in the lake.
  g.fillStyle='#07122b55';g.fillRect(0,0,1500,10)
 }
 return c
}
function renderer(photo,background,sunset,canvas){
 const g=canvas.getContext('2d'),k=canvas.width/1500
 g.scale(k,k)
 const bases=[],shores=[]
 for(const l of landmarks){
  l.path=new Path2D(l.shape)
  Object.assign(l,bounds(l.shape))
  l.textures=[]
 }
 function prepare(dusk){
  const i=+dusk
  if(bases[i])return
  bases[i]=makeBase(photo,dusk?sunset:background,k,dusk)
  const source=dusk?twilight(photo):photo
  const masks=dusk?glassMasks(photo):null
  shores[i]=waterfront(source,k,dusk)
  for(const l of landmarks)l.textures[i]=makeSprite(source,l,k,dusk,masks)
 }
 function draw(year,dusk,full=true,left=0,right=1500){
  prepare(dusk)
  const i=+dusk
  // Redraw only the region containing fading towers and overlapping façades.
  g.save()
  if(!full){g.beginPath();g.rect(left,205,right-left,309);g.clip()}
  if(full)g.drawImage(bases[i],0,0,1500,740)
  else g.drawImage(bases[i],0,100*k,1500*k,414*k,0,100,1500,414)
  for(const l of landmarks){
   const alpha=l.alpha??+(l.year<=year)
   if(alpha<=0||l.x>right||l.x+l.w<left)continue
   g.globalAlpha=alpha
   g.drawImage(l.textures[i],l.x,l.y,l.w,l.h)
  }
  g.globalAlpha=1
  g.drawImage(shores[i],0,503,1500,10)
  if(!dusk){
   g.globalAlpha=landmarks.find(l=>l.name==='SkyTower').alpha??+(year===2026)
   if(g.globalAlpha>0){
    // Keep the same sky and tower during the transition into the 2026 photograph.
    g.beginPath()
    g.rect(0,205,1500,309)
    g.clip()
    g.drawImage(photo,0,0,1500,photo.height/3)
   }
   g.globalAlpha=1
  }
  g.restore()
  // The CN Tower is present in every year. Sample its shaft and antenna
  // directly from the source without the extra texture resampling pass.
  if(!dusk && left<469 && right>430){
   g.save()
   g.clip(landmarks.find(l=>l.name==='CN Tower').path)
   g.drawImage(photo,0,0,1500,photo.height/3)
   g.restore()
  }
 }
 draw.prepare=prepare
 return draw
}
