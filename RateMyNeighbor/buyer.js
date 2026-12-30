import {quote,transfer} from './mortgage.js'
import {bindSearch,directory} from './lookup.js'
const cad=n=>n.toLocaleString('en-CA',{style:'currency',currency:'CAD',maximumFractionDigits:0})
const cityRate=.00767311
let address=null
export function rememberHome(row){address=row}
const field=(id,label,value='',unit='$')=>`<label>${label}<span class="entry"><input id="${id}" inputmode="decimal" autocomplete="off" value="${value}"><small>${unit}</small></span></label>`
export function calculator(panel,openMap){
 const $=id=>panel.querySelector('#'+id)
 panel.innerHTML=`<div class="budget">
 <div class="inputs">
 <div class="eyeline">Property</div>
 <form id="findHome"><label for="street">Street address</label><input id="street" type="search" autocomplete="off" placeholder="Search a GTA address"><div id="homes" hidden></div></form>
 <div id="locationInfo"></div>
 <div class="pairFields">
 ${field('price','Purchase price',address?'':'800,000')}
 ${field('down','Down payment','20','<select aria-label="Down payment unit" id="unit"><option>%</option><option>$</option></select>')}
 ${field('rate','Fixed interest rate','4.5','%')}
 ${field('years','Amortization','25','years')}
 </div>
 <div class="eyeline">Property tax</div>
 <label>Calculate using<select id="basis"><option value="price">Purchase price · rough estimate</option><option value="assessment">Assessed value</option><option value="bill">Actual annual tax bill</option></select></label>
 <div id="taxInput">${field('assessment','Assessed value')}${field('bill','Annual property tax')}</div>
 <p id="taxHint"></p>
 <div class="eyeline">Monthly expenses</div>
 <div class="pairFields">${field('fees','Condo fees','0')}${field('insurance','Home insurance','100')}${field('utilities','Utilities','200')}${field('repairs','Maintenance reserve','150')}</div>
 <div class="eyeline">Closing & improvements</div>
 <div class="pairFields">${field('legal','Legal & inspection','2500')}${field('reno','Renovation budget','0')}</div>
 <label><input id="firstTime" type="checkbox" style="width:auto"> Eligible for full first-time buyer rebates</label>
 <p>One or two residential units. Verify eligibility and closing adjustments with your lawyer. Excludes new-build HST and non-resident taxes.</p>
 <p>Starting values are examples. Adjust them for your property and exclude utilities already covered by condo fees.</p>
 </div>
 <div class="summaryBox" aria-live="polite"></div></div>
 <details class="assumptions"><summary>How we calculate your costs</summary>
 <p>All figures are in Canadian dollars. Monthly payments use a Canadian fixed rate compounded twice a year. Your rate may change at renewal. The rate shown is illustrative. This tool estimates cash flow for an owner-occupied Ontario home, not mortgage approval.</p>
 <p>Below 20% down, we add standard mortgage default insurance to the loan for eligible purchases under $1.5 million. This assumes a traditional down payment and up to 25 years for insured loans. Ontario’s 8% tax on the premium is due separately. Cash to close includes estimated transfer taxes and the entered legal and inspection costs.</p>
 <a href="https://www.canada.ca/en/financial-consumer-agency/services/mortgages/down-payment.html">Down payment rules</a> · <a href="https://www.cmhc-schl.gc.ca/consumers/home-buying/mortgage-loan-insurance-for-consumers/cmhc-mortgage-loan-insurance-cost">CMHC premiums</a> · <a href="https://www.toronto.ca/services-payments/property-taxes-utilities/property-tax/property-tax-rates-and-fees/">Toronto tax rates</a></details>`
 const box=panel.querySelector('.summaryBox')
 function number(id){
  const value=$(id).value.trim().replace(/^\$\s*/,'')
  if(!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(value)||Number(value.replaceAll(',',''))>1e10)
   throw Error('Enter a valid amount for '+$(id).closest('label').firstChild.textContent.toLowerCase()+'.')
  return Number(value.replaceAll(',',''))
 }
 function update(){
  const basis=$('basis').value
  for(const k of ['assessment','bill'])$(k).closest('label').hidden=basis!==k
  $('taxHint').textContent=basis==='bill'?'Your annual tax bill replaces the estimate.': 'Toronto residential rate · 0.767311% (2026). '+(basis==='price'?'The city taxes assessed value. Using the purchase price can overstate or understate your bill.':'Excludes rebates and property-specific adjustments.')
  try{
   const price=number('price'), down=Math.round(number('down')*($('unit').value==='%'?price:100))/100
   const q=quote(price,down,number('rate'),number('years'))
   const first=$('firstTime').checked
   const ont=Math.max(0,transfer(price)-(first?4000:0))
   const city=address&&Object.hasOwn(directory,address.info)?0:Math.max(0,transfer(price,true)-(first?4475:0))
   const cash=down+ont+city+q.premiumTax+number('legal')
   const tax=basis==='bill'?number('bill'):number(basis)*cityRate
   const parts=[['Mortgage',q.monthly],['Property tax',tax/12],['Condo fees',number('fees')],['Insurance',number('insurance')],['Utilities',number('utilities')],['Maintenance',number('repairs')]]
   const total=parts.reduce((sum,p)=>sum+p[1],0)
   const line=([key,value])=>`<div class="amount"><span>${key}</span><strong>${cad(value)}</strong></div>`
   box.innerHTML=`<div class="eyeline">Estimated monthly cost</div><output>${cad(total)}</output><span>${cad(total*12)} per year</span>
   <div class="costBar">${parts.map(([,v])=>`<i style="flex:${v}"></i>`).join('')}</div>
   ${parts.map(line).join('')}
   <div class="loanInfo">${[['Annual property tax',tax],['Down payment',down],['Default insurance financed',q.premium],['Mortgage principal',q.loan],['Premium tax at closing',q.premiumTax]].map(line).join('')}</div>
   <div class="loanInfo">${[['Ontario transfer tax',ont],['Toronto transfer tax',city],['Cash to close',cash],['Including renovations',cash+number('reno')]].map(line).join('')}</div>
   <p>At one percentage point higher, your mortgage payment would increase by <b>${cad(q.higher-q.monthly)}</b> a month on the same loan.</p>
   <a href="#news">Read the market news →</a>`
  }catch(e){box.textContent=e.message}
 }
 function setHome(row){
  address=row
  const city=row?(Object.hasOwn(directory,row.info)?row.info:'Toronto'):'Toronto'
  $('street').value=row?[row.label,city,row.postcode].filter(Boolean).join(', '):''
  const info=$('locationInfo')
  info.textContent=row?'Enter the asking price or your offer. ':'Example for Toronto. Select an address to change location.'
  if(row){
   const link=document.createElement('a')
   const params=new URLSearchParams({ZoomLevel:18,Center:row.y+','+row.x,GeoName:row.label+', '+city+', ON',TransactionTypeId:2,PropertyTypeGroupID:1})
   link.href='https://www.realtor.ca/map#'+params
   link.target='_blank'
   link.rel='noopener noreferrer'
   link.textContent='Nearby listings on REALTOR.ca ↗'
   const back=document.createElement('a')
   back.href='#map'
   back.onclick=()=>openMap(row)
   back.textContent='View map →'
   info.append(link,' · ',back)
   if(city!=='Toronto')info.append(' Enter the local annual tax bill for '+city+'.')
  }
  $('basis').disabled=city!=='Toronto'
  $('basis').value=city==='Toronto'?'price':'bill'
  for(const id of ['bill','assessment'])$(id).value=''
  update()
 }
 const hide=bindSearch($('findHome'),$('homes'),[],row=>{
  if(row.type!=='home')return
  $('price').value=''
  setHome(row)
  $('price').focus()
 })
 $('street').addEventListener('input',()=>{
  address=null
  $('locationInfo').textContent='Select a street address from the matches.'
  if(!$('street').value)setHome(null)
  else box.textContent='Select an address to confirm the tax location.'
 })
 panel.oninput=e=>{
  if(e.target.id==='street'||(!address&&$('street').value))return
  if(e.target.id==='unit'){
   try{
    const price=number('price'),value=number('down')
    $('down').value=price?Number(($('unit').value==='$'?value*price/100:value*100/price).toFixed(2)):''
   }catch{$('down').value=''}
  }
  update()
 }
 setHome(address)
 return hide
}

export function news(panel){
 panel.innerHTML=`<div class="newsDesk">
 <div class="leadStory"><div class="eyeline">Interest rates · December 9, 2026</div>
 <h2>Two rate hikes put renewal payments back in focus</h2>
 <p>The Bank of Canada raised its policy rate by a quarter point to 2.75% in December, following October’s move to 2.50%. That’s half a percentage point since early October.</p>
 <p>Variable borrowers may see a higher payment or less of each payment going toward principal. Existing fixed payments generally stay the same until renewal. A lender’s mortgage quote can differ substantially from the policy rate.</p>
 <a href="https://www.bankofcanada.ca/2026/12/fad-press-release-2026-12-09/">Bank of Canada decision ↗</a>
 <a class="tryCost" href="#calculator">Test your payment →</a></div>
 <div class="marketStory"><div class="eyeline">Condo market · November 2026</div>
 <h2>GTA condos averaged $612,726</h2>
 <p>Across 1,163 sales, the average condo apartment price was down 7.6% from November 2025. The average for all housing types fell 4.6% over the same period.</p>
 <p>That gap gives buyers a reason to look closer. A lower price in one building can be offset by higher fees or upcoming repairs. Ask for the status certificate and compare recent sales in the same building.</p>
 <a href="https://wowa.ca/toronto-housing-market">WOWA market report ↗</a></div>
 <div class="localStory"><div class="eyeline">Neighbourhood demand · December 2026</div>
 <h2>Where did homes sell faster?</h2>
 <p>Among these three areas, homes in The Beaches moved fastest. Median days on market gives a sense of buyer competition, though pricing, the mix of condos and houses, and the number of sales also affect the result.</p>
 ${[['The Beaches','the-beaches',25,24,'The Beaches'],['The Annex','annex',31,25,'Annex'],['Willowdale East','willowdale-east',40,24,'East Willowdale']].map(([name,slug,days,end,profile])=>`<div class="demand"><a href="#area/${encodeURIComponent(profile)}">${name}</a><div><i style="width:${days*2}%"></i></div><b>${days} days</b><a href="https://www.zolo.ca/toronto-real-estate/${slug}/trends">Zolo · Dec ${end} ↗</a></div>`).join('')}
 <p>Each figure covers a 56-day period ending on the date shown. Zolo’s neighbourhood boundaries may differ from the city’s. These are dated snapshots and the linked reports update over time.</p></div></div>`
}
