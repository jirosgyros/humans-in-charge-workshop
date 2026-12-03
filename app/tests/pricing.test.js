import test from 'node:test';
import assert from 'node:assert/strict';
import {calculateEstimate} from '../src/pricing.js';

test('calculates classroom example',()=>{
  assert.equal(calculateEstimate({project:'bathroom',area:100,demolition:true,plumbing:true}).total,21200);
});
test('supports uploaded rates without editing calculator',()=>{
  const card={
    bathroom:{label:'Bath',unit:'sqft',rate:100},
    kitchen:{label:'Kitchen',unit:'sqft',rate:110},
    demolition:{label:'Demo',unit:'fixed',rate:400},
    plumbing:{label:'Plumbing',unit:'fixed',rate:500},
    electrical:{label:'Electrical',unit:'fixed',rate:300}
  };
  assert.equal(calculateEstimate({project:'bathroom',area:100,demolition:true,rateCard:card}).total,10400);
});
test('rejects negative or invalid rates',()=>{
  const card={bathroom:{label:'Bad',unit:'sqft',rate:-1}};
  assert.throws(()=>calculateEstimate({project:'bathroom',area:100,rateCard:card}),/Rate card|rate|Invalid/);
});
test('rejects invalid area and discount',()=>{
  assert.throws(()=>calculateEstimate({project:'bathroom',area:-5}),/valid project area/);
  assert.throws(()=>calculateEstimate({project:'bathroom',area:100,discount:120}),/Discount/);
});
test('WORKSHOP TODO: discounts above policy need approval',()=>{
  assert.equal(calculateEstimate({project:'bathroom',area:100,discount:35}).requiresApproval,true);
});
