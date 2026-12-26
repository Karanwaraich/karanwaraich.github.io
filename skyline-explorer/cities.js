// Photo coordinates are measured on 1250-wide proofs. Use one conversion
// for outlines, hit testing and the cropped layers on the timeline.
const params=new URLSearchParams(location.search)
const cities={
 'new-york':{
  name:'New York City',focus:1015,shore:390,place:'Greenpoint',water:'East River',
  file:'Midtown_Manhattan_Skyline_2026_054.jpg',by:'Kidfly182',date:'February 13, 2026',license:'by',
  view:'Look across the East River from Greenpoint toward Midtown Manhattan.',
  base:'M0 306H9V310H21V245H36V244H62V249H70V242H78V251H93V265H165V259H246V274H251V299H260V286H280V274H291V258H317V307H341V333H444V301H452V297H460V288H471V307H478V230H493V239H514V259H535V247H552V259H562V287H568V295H575V306H583V298H589V254H596V265H603V342H623V369H657V259H669V246H687V268H704V327H739V362H782V335H798V307H842V260H855V235H886V230H906V304H966V302H984V259H1028V247H1047V239H1068V246H1097V278H1119V284H1139V256H1158V224H1181V212L1203 209H1228V272H1230V240H1250V403H0Z'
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
 // Greenpoint looking northwest across the East River.
 b('262 Fifth Avenue',2026,[49,187,58,245],null,'Residential tower in NoMad.')
 b('277 Fifth Avenue',2019,[99,231,117,265],'277_Fifth_Avenue')
 b('Madison House',2021,'M134 259V217H136V200L146 194L162 199L164 259Z',null,'Condominiums on East 30th Street.')
 b('Two Manhattan West',2024,[216,247,236,259],'Two_Manhattan_West')
 b('30 Hudson Yards',2019,'M255 287V249H258V233H261V212L279 223V265H270V286Z','30_Hudson_Yards','Home to the Edge observation deck.','Opened')
 b('50 Hudson Yards',2022,[292,249,314,269])
 b('Empire State Building',1931,'M318 240V193H319V172H323V156L326 147L330 109L331 76L332 109L337 148L342 156V171H345V193H347V235Z','Empire_State_Building','Completed April 11, 1931. Opened May 1.')
 b('Kimmel Pavilion',2018,'M319 303V240L342 235L441 239V262H447V334H342V307Z','NYU_Langone_Health','NYU Langone’s waterfront hospital pavilion.','Opened')
 b('Times Square Tower',2004,'M671 247V242L675 236H684L689 244V260H685V247Z','Times_Square_Tower')
 b('4 Times Square',1999,'M688 358V262H701V250L708 247H728V250H738V360Z','4_Times_Square','Formerly the Condé Nast Building.')
 b('The Corinthian',1988,'M736 366V222H739V212H744V203H752V199H756V193H763V200H773V208H783V216H793V229H785V332H762V365Z','The_Corinthian_(Manhattan)','The scalloped façade is formed by curved bay windows.')
 b('MetLife Building',1963,'M980 218V186L1014 184L1016 258H984Z','MetLife_Building','Originally the Pan Am Building.')
 b('Chrysler Building',1930,'M950 216V205H954V185L960 160L966 139L967 111L969 139L976 159L980 184V214Z','Chrysler_Building','The stainless steel Art Deco crown on Lexington Avenue.')
 b('One Vanderbilt',2020,'M852 229L858 144L866 142L867 117H873V95L878 89L882 88L884 63L885 87H888V118H892V127H894L898 230H888V219H867V229Z','One_Vanderbilt','Opened September 14 beside Grand Central Terminal.','Opened')
 b('383 Madison Avenue',2001,'M1069 240V217H1073V208L1105 206V214H1117V231H1097V245Z','383_Madison_Avenue','Former Bear Stearns headquarters.')
 b('270 Park Avenue',2025,'M1121 230V195H1125V139H1129V100H1134V70L1140 68H1165V97H1170V133H1174V175H1177V190H1180V221H1139V230Z','270_Park_Avenue_(2021–present)','JPMorgan Chase headquarters. Completed August 25.')
 b('277 Park Avenue',1964,'M1181 270V212L1203 209H1228V270H1206V263H1193V276H1181Z','277_Park_Avenue')
 b('Tudor City',1927,'M1006 328V282L1013 271H1027L1032 288L1040 272H1050L1054 283H1061L1066 272L1077 293H1087V287H1101V281H1148V351H1115L1081 332L1052 317Z','Tudor_City','The first two apartment buildings opened September 30.','First opened')
 b('Manhattan Place',1984,'M689 363V262H696V257H730L741 265V358Z','Manhattan_Place','Condominiums at 630 First Avenue.','Opened')
 b('The Horizon',1988,'M785 335V230H793V220H807V215H833V225H852V263H857V366H824V331Z','Manhattan_Place','Residential tower on East 37th Street.','Opened')
 b('685 First Avenue',2019,'M910 366V217L926 214H983V339L957 357L938 355Z','685_First_Avenue','One United Nations Park, clad in black glass.')
 b('American Copper Buildings',2017,'M601 344V314L604 278L600 214L610 209V198H616V194L628 189V179L634 177H648V188H658L660 277L659 373H610V344Z','American_Copper_Buildings','A skybridge connects the two copper-clad residential towers.')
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
   const water=clamp((row-(ny?395-9*u+clamp((u-.69)*13)*31:398-10*u))/3)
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
  // Water is continuous across time, including the East River ferry.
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
