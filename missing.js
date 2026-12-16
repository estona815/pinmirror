// Synthetic paper exercise. Generated with OpenAI Codex.
(function(root){
'use strict';
const map=typeof module==='object'?require('./map.js'):PinMirror;
const slots=[...map.slots,'Face'];
function solve(raw,view='unknown'){
 const seen=raw.replaceAll('?','');
 if(!/^[1-6?]{6}$/.test(raw)||new Set(seen).size!==seen.length||!['unknown','front','rear'].includes(view))return null;
 const all=[];
 function visit(s){
  if(s.includes('?')){
   for(const digit of '123456')if(!s.includes(digit))visit(s.replace('?',digit));
   return;
  }
  const {views}=map.compare('123456',s,'unknown');
  for(const face of ['front','rear'])if(view==='unknown'||view===face)
   all.push({s,face,n:views[face].count});
 }
 visit(raw);
 const counts=list=>[...new Set(list.map(x=>x.n))].sort((a,b)=>a-b);
 const now=counts(all),questions=[];
 slots.forEach((label,i)=>{
  if(i===6?view!=='unknown':raw[i]!=='?')return;
  const groups={};
  for(const item of all)(groups[i===6?item.face:item.s[i]]??=[]).push(item);
  const results=Object.entries(groups).map(([answer,list])=>({answer,counts:counts(list)}));
  questions.push({label,i,results,worst:Math.max(...results.map(x=>x.counts.length))});
 });
 return {size:all.length,now,questions,best:Math.min(now.length,...questions.map(q=>q.worst))};
}
const api={solve,slots};
if(typeof module==='object')module.exports=api;else root.Missing=api;
})(globalThis);
