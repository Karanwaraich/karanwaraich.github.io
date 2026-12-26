// Photo coordinates are measured on 1250-wide proofs. Use one conversion
// for outlines, hit testing and the cropped layers on the timeline.
const params=new URLSearchParams(location.search)
const cities={
 'new-york':{
  name:'New York City',focus:515,shore:309,place:'Domino Park',water:'East River',
  file:'View_from_Domino_Park_028.jpg',by:'Kidfly182',date:'June 15, 2026',license:'by',
  view:'Look across the East River from Williamsburg toward Midtown Manhattan.',
  base:'M0 257H8V246H39V242H47V223H63V228H69V215H84V229H101V254H118V263H129V267H151V261H161V257H171V245H181V232H193V217H201L204 203L207 217H210V230H219V240H226V251H234V238H249V244H255V228H264V221H287V226H296V235H303L307 234L313 222L319 234H325V251H328V245H335V241H338L341 230H345L348 241H351V252H358V246H365V237H373V219H383V225H387V250H389V252H395V238L415 236V187H420L422 173L426 168L428.7 125L430 150L432 167L439 172L441 182H444V234H450V183H458V233H478V230H494V226H506V177H514L516 251H534L535 174H544L545 230H559V250H567V246H582V245H595V231H609V226H616V233H621V253H628V231H639V221H646V218H650V235H654V246H673V234H690V219H709V217H728V213H741V222H748V226H756V205L785 202V197H787V207H792V220H796V205L800 195L803 182L809 202V218H812V240H833V224H840V217H865V216H873V221H880V230H890V237H898V242H904V230H934V233H947V233H954V250H968V240H978V255H990V265H1003V277H1017V264H1021V252H1028V242H1035V220H1067V236H1083V245H1101V252H1104V244H1127V240H1147V239H1161V235H1171V263H1178V238H1182V233H1187V250H1197V244H1215V240H1223V229H1229V242H1235V249H1242V242H1250V323H0Z'
 },
 chicago:{
  name:'Chicago',focus:980,shore:393,place:'Adler Planetarium',water:'Lake Michigan',
  file:'Chicago_Skyline_in_September_2023_(cropped).jpg',by:'TheWxResearcher',date:'September 9, 2023',license:'by-sa',
  view:'Look across Lake Michigan from the Adler Planetarium toward the Loop and Lakeshore East.',
  base:'M0 297H16V312H49V295H87V317H103V320H113V332H124V260H130V214H135V180H141V175H143V148H143.8V175H149V143H150V175H154V178H158V214H167V260H173V299H176V322H187V331H190V326H194V319H200V317H220V325H240V340H250V338H266V352H298V325H307V319H314V323H315V267L332 264L368 268V328H392V261L430 257L432 275H441L448 283V297H451V286L469 284L510 287V297H520V339H532V343H543V340H552V338H560V338H567V325H577V339H588V321H591V309H596V304H602V312H605V337H623V337H632V339H634V343H646V312H659V317H665V342H669V364H697V295H726V293H752V299H765V357H785V364H793V321H800V204L821 198L839 203V369H850V368H929V369H972V363H995V318H1011V315H1040V313H1060V329H1067V312H1078V330H1080V366H1105V282H1111V277L1125 276L1143 281V372H1123V377H1159V371H1197V375H1219V343H1224V296L1237 291L1245 298V375H1250V405H0Z'
 }
}
const cityId=Object.hasOwn(cities,params.get('city'))?params.get('city'):'toronto'
const city=cities[cityId]
function mapShape(path){
 return path.replace(/([MLHV])([.0-9 ]+)/g,(_,op,coords)=>op+coords.trim().split(/ +/).map((n,j)=>
   +(n*1.2+(op==='V'||j%2?513-city.shore*1.2:0)).toFixed(2)).join(' '))
}
function building(name,year,path,page,detail='',milestone='Completed'){
 const list='List_of_tallest_buildings_in_'+(cityId==='chicago'?'Chicago':'New_York_City')
 add(name,year,path,page||list,null,milestone,detail)
 const l=landmarks.at(-1)
 l.shape=mapShape(l.shape)
}
if(city)landmarks.length=0
if(cityId==='new-york'){
 const b=building
 // Midtown and Hudson Yards, behind the East Side apartment complexes.
 b('15 Hudson Yards',2019,[95,212,110,255],'15_Hudson_Yards','Residential tower overlooking the High Line.')
 b('30 Hudson Yards',2019,'M110 257V212H114V197L120 184L133 197L137 265H119V255Z','30_Hudson_Yards','Home to the Edge observation deck.','Opened')
 b('Two Manhattan West',2024,'M137 267V213L155 211V262H151V267Z','Two_Manhattan_West')
 b('One Manhattan West',2019,'M168 260V204L184 205V218H190V234H181V245H171V260Z','One_Manhattan_West')
 b('Madison Square Park Tower',2017,'M156 261V190L161 186L168 190L172 245H171V257H164V263Z','Madison_Square_Park_Tower','Condominiums at 45 East 22nd Street.')
 b('Metropolitan Life Insurance Company Tower',1909,'M193 278V217H201L204 203L207 217H210V230H216V278Z','Metropolitan_Life_Insurance_Company_Tower','The clock tower on Madison Square.')
 b('One Penn Plaza',1972,'M264 232V221H287V226H296V254H289V232Z','One_Penn_Plaza')
 b('262 Fifth Avenue',2026,'M310 228V192L317 188L319 234L314 222Z',null,'Residential tower in NoMad.')
 b('New York Life Building',1928,'M303 256V235H307L313 222L320 235H325V256Z','New_York_Life_Building','The gilded pyramid on Madison Avenue.')
 b('277 Fifth Avenue',2019,[350,216,363,256],'277_Fifth_Avenue','Residential tower by Rafael Viñoly.')
 b('Madison House',2021,'M388 253V199L395 196L403 199L405 237L395 239V253Z',null,'Condominiums at 15 East 30th Street.')
 b('Empire State Building',1931,'M415 236V187H420L422 173L426 168L428.7 125L430 150L432 167L439 172L441 182H444V235Z','Empire_State_Building','Completed April 11, 1931. Opened May 1.')
 b('Bank of America Tower',2009,'M559 252V215L566 207L568 189L569 207L576 201L578 226H581V252Z','Bank_of_America_Tower_(Manhattan)','One Bryant Park.')
 b('520 Fifth Avenue',2026,'M658 246V209H660V198H664V187H668L671 246Z','520_Fifth_Avenue','Mixed-use tower near Bryant Park.')
 b('One Vanderbilt',2020,'M700 217L702 178H706V163H710V152L714 150L716 138L718 169H722L725 217Z','One_Vanderbilt','Opened September 14 beside Grand Central Terminal.','Opened')
 b('Central Park Tower',2020,'M748 225V165L752 163L758 165V204H756V226Z','Central_Park_Tower','Residential tower on West 57th Street.')
 b('MetLife Building',1963,'M756 222V205L785 202V197H787V207H792V225Z','MetLife_Building','Originally the Pan Am Building.')
 b('270 Park Avenue',2025,'M799 199V179H802V159H805V145H818V159H822V169H825L826 205H829V231H833V240H812V217H809V202L803 182Z','270_Park_Avenue_(2021–present)','JPMorgan Chase headquarters. Completed August 25.')
 b('Chrysler Building',1930,'M796 225V205L800 195L803 182L809 202V218H812V226Z','Chrysler_Building','The stainless steel crown rises above Lexington Avenue.')
 b('The Centrale',2019,[934,204,942,231],'The_Centrale','Condominiums on East 50th Street.')
 b('432 Park Avenue',2015,[947,157,960,233],'432_Park_Avenue','Residential tower. Completed December 23.')
 b('Citigroup Center',1977,'M978 224V209H981L989 197L1004 196L1006 226H996V232H988V264H979V254Z','Citigroup_Center','601 Lexington Avenue, with a sloping roof.')
 b('Trump World Tower',2001,'M1054 220V211H1059V185H1077V226H1082V278H1067V220Z','Trump_World_Tower','Residential tower at United Nations Plaza.')
 b('252 East 57th Street',2016,[1121,215,1135,246],'252_East_57th_Street','Residential tower at Second Avenue.','Opened')
 b('United Nations Secretariat',1951,[1035,220,1067,286],'United_Nations_Secretariat_Building','Completed in June 1951.')
 b('American Copper Buildings',2017,'M978 257L978 219H996V229L998 225H1023V282H1017V277H1003V265H990V257Z','American_Copper_Buildings','Two residential towers joined by a skybridge.')
 b('Waterside Plaza',1974,'M655 264V235H673V229H688V265H691V226H709V239H743V295H750V226H766V229H785V240H792V296H747V279H704V268H655Z','Waterside_Plaza','Four apartment towers on the East River. The first opened in 1973.')
 b('East River Generating Station',1926,'M395 259V239L450 234V183H458V234L506 231V177H514L516 251H534L535 174H544L545 230H559V253H581V259H612V297H517V278H484V264H424V259Z','East_River_Generating_Station','Con Edison’s waterfront power plant.','Commissioned')
 b('Stuyvesant Town–Peter Cooper Village',1947,'M7 306V251L118 255V282H198V289H218V258H298V277H309V257H365V259H391V251H423V257H435V282H471V304H7Z','Stuyvesant_Town–Peter_Cooper_Village','The first residents moved into Stuyvesant Town in 1947.','First occupied')
}
if(cityId==='chicago'){
 const b=building
 b('311 South Wacker Drive',1990,'M65 294V282H69V249H72V245H76V240H87V245H91V249H94V283H103V320H88V295Z','311_South_Wacker_Drive','The crown is a cylinder of glass surrounded by four smaller ones.')
 b('Willis Tower',1974,'M124 331V260H130V214H135V180H141V175H143V148H143.8V175H149V143H150V175H154V178H158V214H167V260H173V300H154V331Z','Willis_Tower','Originally Sears Tower. The first tenants moved in during 1973.')
 b('Chicago Board of Trade Building',1930,'M153 335V309H155V300L164 292V286H165V292L173 300L177 335Z','Chicago_Board_of_Trade_Building','The statue of Ceres crowns its Art Deco roof.')
 b('111 South Wacker Drive',2005,'M190 325V292L208 290L221 292V325H220V317H200L194 319V326H190Z','111_South_Wacker_Drive')
 b('Franklin Center',1989,'M225 326V294H228V270H232V261H236V244H237V261H248V243H250V261H254V266H259V293H250V334H245V326Z','Franklin_Center_(Chicago)','The taller tower was originally the AT&T Corporate Center.')
 b('One North Wacker',2002,'M250 338V294L295 288L297 293V351H266V338Z','One_North_Wacker','Also known as UBS Tower.')
 b('333 South Wabash',1972,'M315 353V267L332 264L368 268V329H339V354Z','333_South_Wabash','The red CNA Center opened in 1973.')
 b('Citadel Center',2003,[368,294,387,324],'Citadel_Center')
 b('Chase Tower',1969,'M392 326V261L430 257L432 260V337H420V309H399V326Z','Chase_Tower_(Chicago)')
 b('Mid-Continental Plaza',1972,'M451 334V286L469 284L510 287V333Z','Mid-Continental_Plaza','55 East Monroe Street.')
 b('The Legacy at Millennium Park',2009,'M520 341V279H522V249L542 247V253H546V346H532V341Z','Legacy_at_Millennium_Park','Condominiums on South Wabash Avenue.')
 b('77 West Wacker Drive',1992,'M560 326V303L567 299L575 301L580 299L586 303V340H577V326Z','77_West_Wacker_Drive')
 b('Leo Burnett Building',1989,'M594 307V298L607 297L625 299V339H605V312H602V304H596Z','Leo_Burnett_Building')
 b('The Heritage at Millennium Park',2005,'M626 339V295H632V289H649V363H635V339Z','The_Heritage_at_Millennium_Park','Residential high-rise on Garland Court.')
 b('Crain Communications Building',1983,'M669 365V315L681 298L683 310V298L697 315V366Z','Crain_Communications_Building','The diamond-shaped top faces the lake.')
 b('330 North Wabash',1972,[697,296,726,364],'330_North_Wabash','Originally the IBM Building.')
 b('Trump International Hotel and Tower',2009,'M737 293V235H748V231H752V208H753V231H756L759 299H752V293Z','Trump_International_Hotel_and_Tower_(Chicago)','Hotel and residences along the Chicago River.')
 b('One Prudential Plaza',1955,'M725 364V293H752V299H765V355H744V364Z','One_Prudential_Plaza')
 b('Two Prudential Plaza',1990,'M765 356V269L778 244L779 235L780 244L793 269V320H795V367H784V356Z','Two_Prudential_Plaza')
 b('Aon Center',1973,'M800 369V204L821 198L839 203V370Z','Aon_Center_(Chicago)','Originally the Standard Oil Building.')
 b('Aqua',2009,'M887 265V252L914 249L923 250V259H900V265Z',null,'The top of Jeanne Gang’s residential and hotel tower.')
 b('340 on the Park',2007,'M899 371V263L935 259L936 371Z','340_on_the_Park','Condominiums on East Randolph Street.')
 b('Blue Cross Blue Shield Tower',1997,[842,305,900,369],'Blue_Cross_Blue_Shield_Tower','The original building was later extended vertically.','First phase')
 b('Blue Cross Blue Shield Tower · addition',2010,'M842 305V282H845V260H848V252L886 249L899 252L900 305Z','Blue_Cross_Blue_Shield_Tower','The upper floors were added to the existing office building.','Expansion completed')
 b('The Buckingham',1982,'M938 369V311H944V307L960 306L973 309V369Z','The_Buckingham_(Chicago)','Condominiums facing Grant Park.')
 b('The Tides',2008,'M977 369V303H994V298H1009V302H1012V316H995V369Z',null,'Apartments at Lakeshore East.')
 b('St. Regis Chicago',2020,'M1017 191L1031 189L1036 191L1037 243L1050 244L1051 287H1064V331H1060V314H1053V315H1019Z','St._Regis_Chicago','Three connected towers designed by Studio Gang.')
 b('Outer Drive East',1963,'M995 370V318H1011V315H1040V313H1060V370Z','Outer_Drive_East','Residential tower at 400 East Randolph Street.')
 b('North Harbor Tower',1988,'M1080 370V294H1084V283L1094 280L1106 284V370Z','North_Harbor_Tower','Apartments at 175 North Harbor Drive.')
 b('The Parkshore',1991,'M1142 371V279H1158V282H1165V296H1168V371Z','The_Parkshore','Lakefront condominiums at 195 North Harbor Drive.')
 b('Harbor Point',1975,'M1105 372V282H1111V277L1125 276L1143 281V372Z','Harbor_Point_(Chicago)','The curved glass condominium at 155 North Harbor Drive.')
 b('One Bennett Park',2019,'M1185 373V261H1206L1211 347V369Z','One_Bennett_Park','Residential tower in Streeterville.','Opened')
}

// Grade the photograph itself, including its own shoreline and water.
// Only existing highlights in the glass and water catch the warm sky.
function eveningPhoto(photo){
 const c=surface(photo.width,photo.height),g=c.getContext('2d')
 g.drawImage(photo,0,0)
 const im=g.getImageData(0,0,c.width,c.height),p=im.data
 for(let y=0,i=0;y<c.height;y++){
  const row=y*1250/c.width
  for(let x=0;x<c.width;x++,i+=4){
   const u=x/c.width,ny=cityId==='new-york'
   const r=p[i],v=p[i+1],b=p[i+2],lum=(r*.27+v*.59+b*.14)/255
   const water=clamp((row-(ny?322-35*u:398-10*u))/3)
   const sun=1/(1+65*(u-.055)**2)
   const light=lum*lum*(.9+.55*(1-u))
   const sparkle=water*sun*clamp((lum-.23)*3.2)**2
   const exposure=.65-.09*u-.19*water
   p[i]=r*exposure+light*61+sparkle*218+7+water*sun*39
   p[i+1]=v*exposure+light*14+sparkle*83+4
   p[i+2]=b*exposure+18+lum*9+water*8
  }
 }
 g.putImageData(im,0,0)
 return c
}
// A hit area stops where a nearer façade begins. The photograph below
// that roof still needs to reach the waterfront, even mid-transition.
// Project each edge toward the ground with a consistent winding order.
function toShore(shape){
 const result=new Path2D()
 let x,y
 for(const [,op,args] of shape.matchAll(/([MLHV])([0-9. ]+)/g)){
  const a=args.trim().split(/ +/).map(Number)
  const u=op==='V'?x:a[0],v=op==='H'?y:a.at(-1)
  if(op!=='M'&&u!==x){
   const [left,top,right,end]=x<u?[x,y,u,v]:[u,v,x,y]
   result.moveTo(left,top);result.lineTo(right,end)
   result.lineTo(right,520);result.lineTo(left,520);result.closePath()
  }
  x=u;y=v
 }
 return result
}
function waterfrontRenderer(photo,background,sunset,canvas){
 const k=canvas.width/1500,ctx=canvas.getContext('2d'),offset=513-city.shore*1.2
 const bases=[],height=1500*photo.height/photo.width,basePath=new Path2D(mapShape(city.base))
 ctx.scale(k,k)
 for(const l of landmarks){
  l.path=new Path2D(l.shape)
  l.cover=toShore(l.shape)
  Object.assign(l,bounds(l.shape))
  l.h=521-l.y
  l.textures=[]
 }
 function prepare(dusk){
  const index=+dusk
  if(bases[index])return
  const source=dusk?eveningPhoto(photo):photo
  const bg=surface(canvas.width,canvas.height),g=bg.getContext('2d')
  g.scale(k,k)
  if(dusk){
   g.drawImage(sunset,0,0,1500,643)
  }else{
   // Use only sky above the distant shore of the clear background plate.
   g.drawImage(background,0,0,1500,661)
  }
  const permanent=new Path2D()
  permanent.addPath(basePath)
  for(const l of landmarks)if(l.year<=1975)permanent.addPath(l.cover)
  g.save()
  g.clip(permanent)
  g.drawImage(source,0,offset,1500,height)
  g.restore()
  // Water is continuous across time, including the pier at Domino Park.
  const edge=cityId==='chicago'?524:528
  g.drawImage(source,0,(edge-offset)*photo.width/1500,photo.width,photo.height-(edge-offset)*photo.width/1500,0,edge,1500,offset+height-edge)
  if(offset+height<740){
   g.save();g.translate(0,2*(offset+height)-.4);g.scale(1,-1)
   g.drawImage(source,0,offset,1500,height)
   g.restore()
  }
  for(const l of landmarks){
   if(l.year>1975){
    const tile=surface(l.w*k,l.h*k),a=tile.getContext('2d')
    a.scale(k,k);a.translate(-l.x,-l.y)
    a.clip(l.cover)
    const ratio=source.width/1500
    a.drawImage(source,l.x*ratio,(l.y-offset)*ratio,l.w*ratio,l.h*ratio,l.x,l.y,l.w,l.h)
    l.textures[index]=tile
   }
  }
  bases[index]=bg
 }
 function draw(year,dusk,full=true,left=0,right=1500){
  prepare(dusk)
  const top=full?0:130,bottom=full?740:535
  left=Math.floor(left);right=Math.ceil(right)
  ctx.save()
  ctx.beginPath();ctx.rect(left,top,right-left,bottom-top);ctx.clip()
  ctx.drawImage(bases[+dusk],0,0,1500,740)
  for(const l of landmarks){
   if(l.year<=1975||l.x>right||l.x+l.w<left)continue
   ctx.globalAlpha=l.alpha??+(year>=l.year)
   if(ctx.globalAlpha)ctx.drawImage(l.textures[+dusk],l.x,l.y,l.w,l.h)
  }
  ctx.restore()
 }
 draw.prepare=prepare
 return draw
}
