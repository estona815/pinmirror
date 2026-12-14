'use strict';
const assert=require('node:assert/strict');
const {compare}=require('./map.js');
function* permutations(s,prefix=''){
  if(!s)yield prefix;
  for(const c of s)yield*permutations(s.replace(c,''),prefix+c);
}
const rowFlip=s=>s.match(/.../g).map(row=>[...row].reverse().join('')).join('');
for(const drawing of ['123456','612435']){
  const totals={pairs:0,baselineFalseMismatch:0,baselineFalseMatch:0,wrongVerdicts:0,wrongRows:0};
  for(const actual of permutations('123456')){
    for(const side of ['front','rear']){
      const sketch=side==='front'?actual:rowFlip(actual);
      const r=compare(drawing,sketch,side);
      totals.pairs++;
      if(sketch!==drawing&&actual===drawing)totals.baselineFalseMismatch++;
      if(sketch===drawing&&actual!==drawing)totals.baselineFalseMatch++;
      if((r.state==='aligned')!==(actual===drawing))totals.wrongVerdicts++;
      if(r.rows.map(x=>x.got).join('')!==actual)totals.wrongRows++;
      assert.equal(compare(drawing,sketch,'unknown').state,'unresolved');
    }
  }
  assert.deepEqual(Object.values(totals),[1440,1,1,0,0]);console.log(drawing,totals);
}
for(const x of ['','111111','1234567','12345','12345a','123450','12345 ','123456\n','1e3456',null]){
  assert.equal(compare('123456',x,'front').state,'invalid');
  assert.equal(compare(x,'123456','rear').state,'invalid');
}
assert.deepEqual(compare('123456','231654','rear').swapped,['A2','A3']);
