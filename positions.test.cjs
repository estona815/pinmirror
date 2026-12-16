// Independent masked-record replay. Generated with OpenAI Codex.
const {solve}=require('./missing.js'),assert=require('node:assert/strict')
const groups=new Map()
function visit(word){
 if(word.length<6){for(const c of '123456')if(!word.includes(c))visit(word+c);return}
 for(const face of ['front','rear']){
  const expected=face==='rear'?'321654':'123456';
  const score=[...word].filter((x,i)=>expected[i]!==x).length;
  for(let mask=0;mask<64;mask++){
   const raw=[...word].map((x,i)=>mask&(1<<i)?'?':x).join('');
   if(!groups.has(raw))groups.set(raw,[]);
   groups.get(raw).push({word,face,score})
  }
 }
}
visit('')
// Independent front-coordinate check from complete paper sketches.
function classify(rows){
 return [...'123456'].map((digit,i)=>{
  const yes=rows.filter(r=>r.word[r.face==='front'?i:2-i%3+3*Math.floor(i/3)]===digit).length
  return yes===0?'Different':yes===rows.length?'Match':'Unclear'
 })
}
let split=0,answers=0
let improved=0,beatsFirst=0,beatsFace=0;
const counts=rows=>[...new Set(rows.map(r=>r.score))].sort()
for(const [raw,all] of groups)for(const face of ['front','rear','unknown']){
 const rows=all.filter(r=>face==='unknown'||r.face===face);
 const s=solve(raw,face);
 assert.equal(s.size,rows.length);assert.deepEqual(s.positions,classify(rows))
 assert.deepEqual(s.now,counts(rows))
 const questions=[]
 for(let i=0;i<7;i++){
  if(i===6?face!=='unknown':raw[i]!=='?')continue
  const read=r=>i===6?r.face:r.word[i]
  const choices=[...new Set(rows.map(read))].sort()
  const q=s.questions[questions.length]
  assert.equal(q.i,i)
  const expected=choices.map(answer=>({answer,counts:counts(rows.filter(r=>read(r)===answer))}))
  assert.deepEqual(q.results,expected)
  const sets=choices.map(answer=>classify(rows.filter(r=>read(r)===answer)))
  assert.deepEqual(q.byAnswer,Object.fromEntries(choices.map((a,j)=>[a,sets[j]])))
  answers+=choices.length
  assert.equal(q.left,Math.max(...sets.map(row=>row.filter(x=>x==='Unclear').length)))
  const worst=Math.max(...expected.map(o=>o.counts.length))
  assert.equal(q.worst,worst);questions.push(worst)
 }
 assert.equal(s.questions.length,questions.length)
 assert.equal(s.best,Math.min(s.now.length,...questions))
 if(face==='unknown'&&raw.split('?').length===4){
  const fewest=Math.min(...s.questions.map(q=>q.left))
  if(!s.questions.some(q=>q.worst===s.best&&q.left===fewest))split++
  improved+=s.best<s.now.length
  beatsFirst+=s.best<questions[0]
  beatsFace+=s.best<questions.at(-1)
 }
}
for(const bad of ['123','112???','1234567','1?0???'])assert.equal(solve(bad),null)
console.log(groups.size,'partial or complete patterns x 3 views')
console.log('Three blanks, unknown face, 2400 cases:',{improved,beatsFirst,beatsFace})

assert.equal(split,96)
console.log({split,answers})
