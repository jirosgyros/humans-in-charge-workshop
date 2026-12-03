// Fixed-format CSV import for the classroom. This is an intentionally SMALL
// adapter—not a general-purpose Excel reader or construction estimating engine.
const KEYS=['bathroom','kitchen','demolition','plumbing','electrical'];
const UNITS={bathroom:'sqft',kitchen:'sqft',demolition:'fixed',plumbing:'fixed',electrical:'fixed'};

function csvRows(text){
  if(typeof text!=='string' || text.length>100000)throw new Error('CSV must be text below 100 KB.');
  const result=[];let row=[];let cell='';let quoted=false;
  for(let i=0;i<text.length;i++){
    const ch=text[i];
    if(ch==='"'){
      if(quoted && text[i+1]==='"'){cell+='"';i++;}else if(!quoted && cell.trim()!==''){throw new Error('Invalid CSV quoting.');}else{quoted=!quoted;}
    }else if(ch===',' && !quoted){row.push(cell.trim());cell='';}
    else if((ch==='\n'||ch==='\r')&&!quoted){if(ch==='\r'&&text[i+1]==='\n')i++;row.push(cell.trim());if(row.some(v=>v!==''))result.push(row);row=[];cell='';}
    else{cell+=ch;}
  }
  if(quoted)throw new Error('Unclosed quote in CSV.');
  row.push(cell.trim());if(row.some(v=>v!==''))result.push(row);
  return result;
}
export function parseRateCardCsv(text){
  const rows=csvRows(text);if(rows.length!==6)throw new Error('Expected header and exactly five service rows.');
  const header=rows.shift().map(s=>s.replace(/^\uFEFF/,'').toLowerCase());
  if(header.join(',')!=='key,label,unit,rate')throw new Error('Headers must be key,label,unit,rate.');
  const card={};
  for(const cells of rows){
    if(cells.length!==4)throw new Error('Each row must have four columns.');
    const [key,label,unit,rawRate]=cells;
    if(!KEYS.includes(key)||card[key])throw new Error(`Unknown or duplicate key: ${key}`);
    if(unit!==UNITS[key])throw new Error(`Expected ${UNITS[key]} unit for ${key}.`);
    if(!label || label.length>120)throw new Error(`Invalid label for ${key}.`);
    if(!/^(?:\d+)(?:\.\d{1,2})?$/.test(rawRate))throw new Error(`Rate for ${key} must be a nonnegative number without $ or commas.`);
    const rate=Number(rawRate);if(!Number.isFinite(rate)||rate>1000000)throw new Error(`Rate for ${key} is out of range.`);
    card[key]={label,unit,rate};
  }
  if(KEYS.some(k=>!card[k]))throw new Error('Rate card is missing a service key.');
  return card;
}
