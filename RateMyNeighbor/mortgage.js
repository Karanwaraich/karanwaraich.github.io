// CAD, standard owner-occupied purchase, traditional down payment.
export function quote(price,down,rate,years){
 if(![price,down,rate,years].every(Number.isFinite)||price<=0||down<0||down>price||rate<0||rate>100||!Number.isInteger(years)||years<1||years>30)
  throw Error('Check the price, down payment, interest rate and amortization.')
 const min=Math.ceil((price>=1500000?price*20:Math.min(500000,price)*5+Math.max(0,price-500000)*10)-1e-7)/100
 if(down<min)throw Error('Minimum down payment for this price is $'+min.toLocaleString('en-CA')+'.')
 const insured=down*100<price*20
 if(insured&&years>25)throw Error('Use 25 years or less for this insured estimate. Extended insured terms require separate eligibility and premiums.')
 const premiumRate=!insured?0:down*100>=price*15?.028:down*100>=price*10?.031:.04
 const premium=Math.round((price-down)*premiumRate*100)/100
 const loan=price-down+premium
 // Canadian fixed rate quoted nominally with semi-annual compounding.
 function payment(r){
  const monthly=Math.expm1(Math.log1p(r/200)/6)
  return monthly?loan*monthly/-Math.expm1(-12*years*Math.log1p(monthly)):loan/(12*years)
 }
 return {premium,loan,monthly:payment(rate),higher:payment(rate+1),premiumTax:premium*.08}
}
