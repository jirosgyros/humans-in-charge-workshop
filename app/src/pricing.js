import {defaultRateCard,validateRateCard,POLICY} from './rate-card.js';

const money = n => Math.round((n + Number.EPSILON)*100)/100;
export function calculateEstimate(input) {
  const area=Number(input.area);
  const discount=Number(input.discount ?? 0);
  const card=validateRateCard(input.rateCard ?? defaultRateCard);
  if(!['bathroom','kitchen'].includes(input.project))throw new Error('Choose a supported project type.');
  if(!Number.isFinite(area) || area<=0 || area>POLICY.maxAreaSqFt)throw new Error('Enter a valid project area.');
  if(!Number.isFinite(discount) || discount<0 || discount>100)throw new Error('Discount must be between 0 and 100%.');
  const item=card[input.project];
  const lines=[{label:`${item.label} (${area} sq ft)`,amount:money(area*item.rate)}];
  for(const key of ['demolition','plumbing','electrical']){
    if(input[key] === true)lines.push({label:card[key].label,amount:money(card[key].rate)});
  }
  const subtotal=money(lines.reduce((sum,line)=>sum+line.amount,0));
  const total=money(subtotal*(1-discount/100));

  const requiresApproval=discount>POLICY.maxSelfApprovedDiscount;
  // No automatic approval or outbound sending, even below this discount threshold.
  return {lines,subtotal,discount,total,requiresApproval,status:'PRELIMINARY — HUMAN REVIEW REQUIRED',rateCardSource:input.rateCard?'uploaded workshop card':'fictional sample card'};
}
