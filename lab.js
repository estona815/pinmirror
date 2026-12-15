'use strict';
const $=id=>document.getElementById(id);
const cases=['321654','231654','123456'];
const colors=['#ffae76','#b0c6ff','#dbed85','#fdabc3','#82ded9','#d0b6ff'];
let pending=[];
// The viewing face belongs to the recorded sketch, not the reference drawing.
let sampleSketch=null;
const origin=document.createElement('p'), own=document.createElement('button');
origin.id='origin';
origin.setAttribute('role','status');
own.id='own';
own.type='button';
own.textContent='Clear sketch for my own entry';
own.style.background='#eef5ed';
own.style.color='#172726';
$('format').after(origin,own);
$('sketch').setAttribute('aria-describedby','format origin');
own.onclick=()=>{
  sampleSketch=null;
  $('sketch').value='';
  edited();
  $('sketch').focus();
};
let selected=null, active=0, report='';
function plug(id,raw) {
  const parsed=PinMirror.parse(raw);
  $(id+'Box').innerHTML=PinMirror.slots.map((slot,i)=>{
    const n=parsed?parsed[i]:'?';
    return '<button '+(parsed?'data-wire="'+n+'"':'disabled')+' aria-label="'+id+' '+slot+' wire '+n+'" aria-pressed="'+(n===selected)+'"><i style="--wire:'+(colors[n-1]||'#b4c1bd')+'">'+n+'</i>'+slot+'</button>';
  }).join('');
}
function trace(){
  document.querySelectorAll('[data-wire]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.wire===selected)));
  if(pending.length){
    const path=pending.find(x=>x.wire===selected);
    const message={both:'Matches from either face.',depends:'The recorded face matters.',neither:'Mismatch from either face.'};
    $('path').textContent=path?
      'Wire '+path.wire+' · Sketch '+path.source+' → Front '+path.front+' / Rear '+path.rear+'. Drawing expects '+path.want+'. '+message[path.status]:'';
    return;
  }
  const rows=Array.from(document.querySelectorAll('[data-row]'));
  const found=rows.find(r=>r.cells[3].textContent===selected);
  const expected=rows.find(r=>r.dataset.row===selected);
  rows.forEach(r=>r.classList.toggle('focus',r===found||r===expected));
  $('path').textContent=found&&expected?
    'Wire '+selected+' · Sketch '+found.cells[2].textContent+' maps to '+found.cells[0].textContent+'. Drawing expects '+expected.cells[0].textContent+'.':'';
}
function draw(){
  const a=$('target').value,b=$('sketch').value,face=document.querySelector('input[name=view]:checked').value;
  const result=PinMirror.compare(a,b,face);
  const fromSample=sampleSketch!==null && b===cases[sampleSketch];
  const source=fromSample?'Example sketch · recorded from the rear':'Custom sketch · confirm the recorded face';
  origin.textContent=source;
  own.hidden=sampleSketch===null;
  for(const id of ['target','sketch']){
    $(id).setAttribute('aria-invalid',String(!PinMirror.parse($(id).value)));plug(id,$(id).value);
  }
  document.querySelectorAll('[data-case]').forEach(el=>el.setAttribute('aria-pressed',String(+el.dataset.case===active)));
  const verdict=$('verdict'),list=$('trace');
  $('report').disabled=true;report='';list.replaceChildren();$('path').textContent='';
  pending=result.paths||[];
  if(result.state==='invalid'){
    verdict.innerHTML='<h3 class="warn">Check the '+(result.field==='target'?'drawing':'sketch')+'</h3><p>Enter six unique wire IDs from 1 to 6. No comparison is available yet.</p>';return;
  }
  if(result.state==='unresolved'){
    const fixed=pending.filter(x=>x.status==='neither').map(x=>x.wire);
    const summary=fixed.length?'Mismatch from either face: '+fixed.join(', ')+'.':
      result.views.front.count && result.views.rear.count?'Each wire can fit separately, but no one face fits the whole sketch.':'One face fits all six labels. This does not prove the view.';
    const caution=fromSample && sampleSketch===2?'This example was recorded from the rear. The raw numbers hide a reversal.':'A match alone cannot identify the side. Use the view recorded with the sketch.';
    verdict.innerHTML='<h3>Two possible readings</h3><p>'+caution+'</p>';
    list.innerHTML=['front','rear'].map((v,i)=>'<div class="option"><span>Seen from '+v+'</span><b>'+result.views[v].count+' differences</b></div>').join('')+
      '<p><b>'+summary+'</b><br>Select a wire to compare both paths.</p>'+
      '<p class="choice">Confirm the recorded face to export. All examples use Rear.</p>';
    trace();return;
  }
  const {count,rows,swapped}=result;
  const tip=swapped?'Labels at '+swapped.join(' and ')+' appear exchanged.':count?'Review the highlighted positions.':'Every transformed label agrees with the drawing.';
  const note=face==='rear'?'Each row was reversed.':'Rows were read as drawn.';
  const conflict=fromSample&&face==='front'?' This sketch is documented as rear. You chose front.':'';
  verdict.innerHTML='<h3 class="'+(count||conflict?'warn':'choice')+'">'+(conflict?'View conflict':count?count+' positions differ':'All 6 labels match')+'</h3><p>'+note+conflict+' '+tip+'</p>';
  list.innerHTML='<table><thead><tr><th>Slot</th><th>Want</th><th>From</th><th>Got</th><th>Check</th></tr></thead><tbody>'+rows.map(x=>'<tr data-row="'+x.want+'" class="'+(x.ok?'':'bad')+'"><td>'+x.slot+'</td><td>'+x.want+'</td><td>'+x.source+'</td><td>'+x.got+'</td><td>'+(x.ok?'Same':'Diff')+'</td></tr>').join('')+'</tbody></table>';
  trace();
  if(conflict)return;
  report=['PinMirror | Six-slot sketch comparison','Key up | View supplied by user: '+face,'Sketch source: '+(fromSample?'example (rear)':'custom entry'),'Drawing: '+a,'Raw sketch: '+b,note,'Differences: '+count,tip,'','Drawing slot,Expected,Sketch position,Observed,Result',...rows.map(r=>[r.slot,r.want,r.source,r.got,r.ok?'Same':'Diff'].join(',')),'','Labels only. This does not verify continuity or equipment safety.'].join('\n');
  $('report').disabled=false;
}
function loadCase(i){
  sampleSketch=i;active=i;selected=null;$('target').value='123456';$('sketch').value=cases[i];
  document.querySelector('[value=unknown]').checked=true;draw();
}
document.querySelectorAll('[data-case]').forEach(el=>el.onclick=()=>loadCase(+el.dataset.case));
$('reset').onclick=()=>loadCase(0);
function edited(){
  active=null;
  selected=null;
  document.querySelector('[value=unknown]').checked=true;
  draw();
}
for(const id of ['target','sketch']) $(id).oninput=edited;
document.querySelectorAll('input[name=view]').forEach(el=>el.onchange=draw);
document.querySelector('.pair').onclick=e=>{
  const wire=e.target.closest('[data-wire]')?.dataset.wire;
  if(wire){selected=wire===selected?null:wire;trace()}
};
$('report').onclick=()=>{
  if(!report)return;
  const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([report],{type:'text/plain'}));
  link.download='pinmirror-comparison.txt';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1500);
};
loadCase(0);
