// Workshop training configuration. Illustrative figures, NOT real contractor rates.
export const defaultRateCard = Object.freeze({
  bathroom: {label:'Bathroom renovation', unit:'sqft', rate:175},
  kitchen: {label:'Kitchen renovation', unit:'sqft', rate:155},
  demolition: {label:'Demolition / disposal allowance', unit:'fixed', rate:1200},
  plumbing: {label:'Plumbing relocation allowance', unit:'fixed', rate:2500},
  electrical: {label:'Electrical allowance', unit:'fixed', rate:950}
});
export const POLICY = Object.freeze({maxSelfApprovedDiscount:10,maxAreaSqFt:2000});

export function validateRateCard(card){
  if(!card || typeof card !== 'object' || Array.isArray(card))throw new Error('Rate card must be an object.');
  const keys=['bathroom','kitchen','demolition','plumbing','electrical'];
  if(Object.keys(card).length !== keys.length)throw new Error('Rate card must contain exactly the five workshop service keys.');
  for(const key of keys){
    const item=card[key];
    if(!item || typeof item.label !== 'string' || !item.label.trim() || item.label.length>120)throw new Error(`Invalid label for ${key}.`);
    if(item.unit !== (['bathroom','kitchen'].includes(key)?'sqft':'fixed'))throw new Error(`Invalid unit for ${key}.`);
    if(typeof item.rate !== 'number' || !Number.isFinite(item.rate) || item.rate<0 || item.rate>1000000)throw new Error(`Invalid rate for ${key}.`);
  }
  return card;
}
