import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {parseRateCardCsv} from '../public/rate-card-csv.js';

test('imports the provided template',async()=>{
  const data=await readFile(new URL('../data/rate-card-template.csv',import.meta.url),'utf8');
  const card=parseRateCardCsv(data);
  assert.equal(card.bathroom.rate,175);
  assert.equal(card.electrical.unit,'fixed');
});
test('rejects duplicate keys',()=>{
  assert.throws(()=>parseRateCardCsv('key,label,unit,rate\nbathroom,Bath,sqft,10\nbathroom,Bath2,sqft,11\ndemolition,Demo,fixed,4\nplumbing,Plumb,fixed,3\nelectrical,Elec,fixed,2'),/duplicate/);
});
test('rejects negative rate and wrong units',()=>{
  const base='key,label,unit,rate\nbathroom,Bath,sqft,10\nkitchen,Kitchen,sqft,11\ndemolition,Demo,fixed,4\nplumbing,Plumb,fixed,3\nelectrical,Elec,fixed,2';
  assert.throws(()=>parseRateCardCsv(base.replace('sqft,10','sqft,-10')),/Rate/);
  assert.throws(()=>parseRateCardCsv(base.replace('sqft,10','hours,10')),/unit/);
});
