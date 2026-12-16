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
// A row maps the expected ID to the ID shown at that same drawing slot.
// A validated pair of permutations decomposes into disjoint cycles.
function labelLoops(rows){
  const next=new Map(rows.map(r=>[r.want,r.got]));
  const groups=[];
  for(const {want} of rows){
    if(!next.has(want))continue;
    const loop=[];
    let id=want;
    while(next.has(id)){
      loop.push(id);
      const following=next.get(id);
      next.delete(id);
      id=following;
    }
    if(loop.length>1)groups.push(loop);
  }
  return groups;
}
const loops=document.createElement('div');
loops.id='loops';
loops.setAttribute('aria-live','polite');
$('path').after(loops);
function groupText(groups){
  return groups.length?groups.map(g=>[...g,g[0]].join(' → ')).join('  /  '):'No misplaced labels';
}
// Paper-only comparison. Preserve the raw sketch and the confirmed report.
const paper=document.createElement('details');
paper.id='paper';
paper.innerHTML='<summary>How many label swaps on paper?</summary>'+
 '<p>Read both rows from the front. One move exchanges two labels anywhere on the page. The changed positions are outlined. The drawing and report stay untouched.</p>'+
 '<div id="paperSteps"></div>'+
 '<small>A loop of k labels needs k − 1 exchanges. A swap can split one loop into two at most, counting matching labels as loops of one. Each step above fixes one slot and splits a loop. A shorter path cannot identify the actual view. Check the original sketch. This is a paper puzzle only.</small>';
loops.after(paper);
function paperRoute(rows){
 const labels=rows.map(row=>row.got);
 const route=[{labels:labels.slice(),positions:[]}];
 for(const [i,row] of rows.entries()){
  if(labels[i]===row.want)continue;
  const j=labels.indexOf(row.want);
  [labels[i],labels[j]]=[labels[j],labels[i]];
  route.push({labels:labels.slice(),positions:[i,j]});
 }
 return route;
}
function showPaper(result,face){
 const parent=$('paperSteps');
 parent.replaceChildren();
 paper.hidden=result.state==='invalid';
 if(paper.hidden)return;
 for(const side of face==='unknown'?['front','rear']:[face]){
  const {rows,count}=result.views[side],route=paperRoute(rows);
  const card=document.createElement('section');
  card.dataset.side=side;
  card.style.cssText='padding:10px;background:#f2f5ec;color:#172726;margin:10px 0;border-radius:10px';
  const title=document.createElement('b');
  title.textContent=(face==='unknown'?'If ':'Reading as ')+side+' · '+count+' different · '+(route.length-1)+(route.length===2?' swap minimum':' swaps minimum');
  const grid=document.createElement('div');
  grid.style.cssText='display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;margin:10px 0';
  const status=document.createElement('p');
  status.setAttribute('role','status');
  const controls=document.createElement('div');
  controls.style.cssText='display:flex;gap:6px;flex-wrap:wrap';
  const back=document.createElement('button'),next=document.createElement('button');
  back.type=next.type='button';
  back.textContent='Back';next.textContent='Next swap';
  back.setAttribute('aria-label','Back one swap, '+side+' view');
  next.setAttribute('aria-label','Next swap, '+side+' view');
  controls.append(back,next);
  controls.hidden=route.length===1;
  if(controls.hidden)controls.style.display='none';
  card.append(title,grid,status,controls);parent.append(card);
  let step=0;
  function paint(){
   const {labels,positions}=route[step];
   grid.replaceChildren();
   for(const [i,label] of labels.entries()){
    const cell=document.createElement('span');
    cell.style.cssText='display:grid;justify-items:center;padding:4px 0;border-radius:6px;border:2px solid '+(positions.includes(i)?'#8a440a':'transparent');
    cell.style.background=colors[Number(label)-1];
    const slot=document.createElement('small'),digit=document.createElement('b');
    slot.textContent=rows[i].slot;digit.textContent=label;
    cell.append(slot,digit);grid.append(cell);
   }
   const left=rows.filter((r,i)=>labels[i]!==r.want).length;
   const action=step?'Exchanged '+positions.map(i=>rows[i].slot).join(' and ')+'. ':'Original layout. ';
   status.textContent='Step '+step+' of '+(route.length-1)+' · '+action+(left?left+' still differ.':'All labels match on paper.');
   back.disabled=step===0;next.disabled=step===route.length-1;
   back.style.opacity=back.disabled?'0.55':'1';next.style.opacity=next.disabled?'0.55':'1';
  }
  back.onclick=()=>{if(step>0){step--;paint();if(back.disabled)next.focus()}};
  next.onclick=()=>{if(step<route.length-1){step++;paint();if(next.disabled)back.focus()}};
  paint();
 }
}
function explainLoops(result,face){
  showPaper(result,face);
  loops.replaceChildren();
  loops.hidden=result.state==='invalid';
  if(loops.hidden)return;
  const title=document.createElement('b');
  title.textContent='Follow the label loops';
  const intro=document.createElement('p');
  intro.textContent='At the same drawing slot, read expected → observed. Follow that ID to the next slot until it returns. Matching IDs are omitted.';
  loops.append(title,intro);
  for(const side of face==='unknown'?['front','rear']:[face]){
    const groups=labelLoops(result.views[side].rows);
    const head=document.createElement('b');
    head.textContent=(face==='unknown'?'If ':'Reading as ')+side+' · '+groups.length+(groups.length===1?' loop':' loops');
    loops.append(head);
    if(!groups.length){const p=document.createElement('p');p.textContent='No misplaced labels.';loops.append(p);}
    for(const g of groups){
      const line=document.createElement('div');
      line.dataset.members=g.join('');
      line.style.cssText='padding:7px 10px;margin:6px 0;border-left:4px solid #377461;overflow-wrap:anywhere;font-weight:600';
      line.textContent=groupText([g]);
      loops.append(line);
    }
  }
  const tip=document.createElement('small');
  tip.textContent='Select a label above to highlight its loop. Loop count cannot establish the viewing face or the cause.';
  loops.append(tip);
}
function markLoops(){
  for(const line of loops.querySelectorAll('[data-members]')){
    const active=!!selected&&line.dataset.members.includes(selected);
    line.style.background=active?'#ffe1b9':'#eef5ed';
    line.style.borderLeftColor=active?'#a4430c':'#377461';
    line.textContent=(active?'Selected · ':'')+groupText([[...line.dataset.members]]);
  }
}

function trace(){
  markLoops();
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
// Identify ambiguous positions on the source sheet, without choosing a replacement.
function inspectIDs(raw){
  const positions=Array.from({length:6},()=>[]);
  const invalid=[];
  if(raw.length===6){
    for(let i=0;i<6;i++){
      if(/^[1-6]$/.test(raw[i])) positions[Number(raw[i])-1].push(i);
      else invalid.push(i);
    }
  }
  return {positions,invalid};
}
function explainEntry(id){
  const field=$(id), box=$(id+'Note'), raw=field.value;
  box.replaceChildren();
  box.hidden=!!PinMirror.parse(raw);
  if(box.hidden)return;
  function note(msg){
    const p=document.createElement('p');
    p.textContent=msg;box.append(p);
  }
  if(!/^[0-9]*$/.test(raw)){
    note('Use only digits 1–6. Check for spaces, separators or hidden characters. No slots assigned.');
    return;
  }
  if(raw.length!==6){
    note('Expected 6 digits. Found '+raw.length+'. Check the original before assigning positions.');
    return;
  }
  const {positions,invalid}=inspectIDs(raw);
  const slot=i=>PinMirror.slots[i];
  const label=id==='target'?'Drawing':'Raw sketch';
  const focus=[];
  if(invalid.length){
    note('Outside 1–6 at '+invalid.map(slot).join(', ')+'.');
    focus.push(...invalid);
  }
  positions.forEach((items,i)=>{
    if(items.length<2)return;
    note('ID '+(i+1)+' repeats at '+items.map(slot).join(', ')+'.');
    focus.push(...items);
  });
  note('Missing: '+positions.flatMap((items,i)=>items.length?[]:[i+1]).join(', ')+'. Check the original. Select a position to review its digit.');
  focus.sort((a,b)=>a-b).forEach(i=>{
    const button=document.createElement('button');
    button.type='button';
    button.textContent='Select '+slot(i);
    button.setAttribute('aria-label',label+' · Select '+slot(i)+' · digit '+raw[i]);
    button.style.cssText='margin:2px;padding:8px;min-height:44px;background:#fbe7c0;color:#352c1c;border:1px solid #8b6227;border-radius:6px';
    button.onclick=()=>{field.focus();field.setSelectionRange(i,i+1)};
    box.append(button);
  });
}
for(const id of ['target','sketch']){
  const box=document.createElement('div');
  box.id=id+'Note';
  box.setAttribute('role','status');
  $(id).after(box);
  $(id).setAttribute('aria-describedby',$(id).getAttribute('aria-describedby')+' '+box.id);
}
// Compare locally with the active export. Never treat pasted text as markup.
const comparison=document.createElement('details');
comparison.style.cssText='margin-top:16px;border-top:1px solid #899991;padding:12px 0;overflow-wrap:anywhere';
comparison.innerHTML='<summary style="cursor:pointer;font-weight:700;padding:8px 0">Check a saved comparison</summary><p>Keep this comparison here, open a downloaded report or paste its text. Clear the box before keeping a different one. Reset changes the example and leaves the box alone. Download a copy before leaving the page. The app checks the saved drawing, sketch and view against their own result before comparing revisions. Text stays in this tab. Names are reconstructed from report contents. A renamed file still works. Matching text cannot establish which face was actually seen.</p><button type="button" id="keepCurrent">Keep current report</button><label for="saved">Saved report</label><textarea autocomplete="off" spellcheck="false" id="saved" rows="5" style="display:block;width:100%;min-width:0;font:14px/1.4 monospace;margin:6px 0;padding:8px;color:#172726;background:white;border:1px solid #809285;border-radius:8px"></textarea><button type="button" id="emptySaved">Clear saved text</button><p id="compareNote" role="status"></p>';
$('report').after(comparison);
function explanation({swapped,count},face){
  const tip=swapped?'Labels at '+swapped.join(' and ')+' appear exchanged.':count?'Review the highlighted positions.':'Every transformed label agrees with the drawing.';
  const note=face==='rear'?'Each row was reversed.':'Rows were read as drawn.';
  return {note,tip};
}
function reportText(a,b,face,fromSample,result){
  const {rows,count}=result,{note,tip}=explanation(result,face);
  return ['PinMirror | Six-slot sketch comparison','Key up | View supplied by user: '+face,'Sketch source: '+(fromSample?'example (rear)':'custom entry'),'Drawing: '+a,'Raw sketch: '+b,note,'Differences: '+count,'Label loops (expected to observed): '+groupText(labelLoops(rows)),tip,'','Drawing slot,Expected,Sketch position,Observed,Result',...rows.map(r=>[r.slot,r.want,r.source,r.got,r.ok?'Same':'Diff'].join(',')),'','Labels only. This does not verify continuity or equipment safety.'].join('\n');
}
// Check the saved sketch on its own terms before comparing revisions.
function inconsistent(lines){
 const face=lines[1].endsWith('rear')?'rear':'front';
 const sample=lines[2]==='Sketch source: example (rear)';
 const a=lines[3].slice(9),b=lines[4].slice(12);
 if(sample&&(face!=='rear'||!cases.includes(b)))
  return 'The stated example source conflicts with the saved view or sketch.';
 const result=PinMirror.compare(a,b,face);
 const expected=reportText(a,b,face,sample,result).split('\n');
 const bad=[];
 if(lines[5]!==expected[5])bad.push('row direction');
 if(lines[6]!==expected[6])bad.push('difference count (saved '+lines[6].slice(13)+', recalculated '+result.count+')');
 if(lines[7]!==expected[7])bad.push('label loops');
 if(lines[8]!==expected[8])bad.push('summary');
 const slots=PinMirror.slots.filter((_,i)=>lines[11+i]!==expected[11+i]);
 if(slots.length)bad.push('slot rows '+slots.join(', '));
 return bad.length?'Recheck '+bad.join(' · ')+'.':'';
}
const changes=document.createElement('div');
changes.id='slotChanges';
changes.setAttribute('aria-live','polite');
comparison.append(changes);
function revisionRows(old,now){
 if(old[3]===now[3] && old[1]!==now[1]){
  const heading=document.createElement('strong');
  heading.textContent='Same drawing · different sketch views';
  const card=document.createElement('div');
  card.style.cssText='padding:10px;background:#eef5ed;color:#172726;border-left:4px solid #28755f;overflow-wrap:anywhere';
  card.append(heading);
  const aligned=[old,now].map((record,i)=>{
   const face=record[1].split(': ')[1];
   const raw=record[4].slice(12);
   const ids=record.slice(11,17).map(row=>row.split(',')[3]).join('');
   const line=document.createElement('p');
   line.textContent=(i?'Current':'Saved')+' ('+face+') · raw '+raw+' → front '+ids;
   card.append(line);
   return ids;
  });
  const delta=PinMirror.slots.filter((_,i)=>aligned[0][i]!==aligned[1][i]);
  const note=document.createElement('p');
  note.textContent=delta.length?'After alignment, the records differ at '+delta.join(', ')+'.':'After alignment, all six recorded labels agree with each other.';
  const caution=document.createElement('small');
  caution.textContent='Check both recorded views against the original notes. Agreement between records does not establish a match to the drawing.';
  card.append(note,caution);
  changes.append(card);
 }
 if(old[3]!==now[3]){
  // Both reports already passed the consistency check. Compare like coordinates.
  const panel=document.createElement('div');
  panel.style.cssText='background:#fff4df;padding:12px;color:#172726;border-left:4px solid #a45323;overflow-wrap:anywhere';
  const heading=document.createElement('strong');
  heading.textContent='Different drawing · check the reference first';
  panel.append(heading);
  const deltas=column=>PinMirror.slots.flatMap((slot,i)=>{
   const [a,b]=[old,now].map(lines=>lines[11+i].split(',')[column]);
   return a===b?[]:[slot+' ('+a+' → '+b+')'];
  });
  for(const [name,column] of [['Drawing',1],['Aligned sketch',3]]){
   const values=deltas(column);
   const line=document.createElement('p');
   line.textContent=name+(values.length?' changed at '+values.join(', ')+'.':' stayed the same.');
   panel.append(line);
  }
  const warning=document.createElement('small');
  warning.textContent='The two counts use different references. Confirm the drawing revision before deciding whether any label was corrected.';
  panel.append(warning);
  changes.append(panel);
  return;
 }
 const head=document.createElement('strong');
 head.textContent='Against the drawing · saved → current in front view';
 const rows=document.createElement('ul');
 rows.style.cssText='list-style:none;padding:0;margin:6px 0';
 for(let i=0;i<6;i++){
  const [slot,want,,before]=old[11+i].split(',');
  const after=now[11+i].split(',')[3];
  if(before===want&&after===want)continue;
  const item=document.createElement('li');
  const status=after===want?'Now matches':before===want?'New difference':'Still differs';
  item.style.cssText='margin:5px 0;padding:8px;border-left:4px solid '+(after===want?'#28755f':'#a45323')+';background:#f4f5ef;color:#172726;overflow-wrap:anywhere';
  const title=document.createElement('b');
  title.textContent=slot+' · '+status;
  item.append(title,document.createElement('br'),before+' → '+after+' · Expected '+want);
  rows.append(item);
 }
 if(rows.childElementCount)changes.append(head,rows);
 else if(old[1]!==now[1])changes.append('Both records match the drawing at all six slots after alignment.');
}
$('keepCurrent').onclick=()=>{
 if(!report||$('saved').value)return;
 cancelRead();
 $('saved').value=report;
 compareSaved();
 $('saved').focus();
 $('saved').setSelectionRange(0,0);
};
// No current report exists in this mode. Compare only with the saved sketch,
// and never infer that the face with fewer discrepancies was the recorded one.
function previewRevision(old,sketch){
 const saved=old.slice(11,17).map(row=>row.split(',')[3]).join('');
 const {views}=PinMirror.compare(saved,sketch,'unknown');
 const panel=document.createElement('div');
 panel.style.cssText='padding:12px;background:#eef5ed;color:#172726;border-left:4px solid #28755f;overflow-wrap:anywhere';
 function line(tag,text){
  const node=document.createElement(tag);
  node.textContent=text;
  panel.append(node);
 }
 line('strong','Compared with the saved sketch · '+saved+' in front view');
 const both=[],either=[],same=[];
 PinMirror.slots.forEach((slot,i)=>{
  const hits=Number(views.front.rows[i].ok)+Number(views.rear.rows[i].ok);
  [both,either,same][hits].push(slot);
 });
 const show=slots=>slots.join(', ')||'none';
 line('p','Different in both views: '+show(both));
 line('p','Depends on the view: '+show(either));
 line('p','Same in both views: '+show(same));
 const possible=['front','rear'].filter(v=>views[v].count===0);
 line('strong',possible.length?'Only the '+possible[0]+' interpretation repeats the saved sketch.':
  both.length?'Neither view repeats the saved sketch.':'Each slot can agree separately, but no single view matches all six.');
 // A slot can agree in one view even though no single view matches the whole record.
 const front=views.front.rows.filter(r=>!r.ok).map(r=>r.slot);
 const rear=views.rear.rows.filter(r=>!r.ok).map(r=>r.slot);
 const lower=Math.min(front.length,rear.length);
 const proof=document.createElement('section');
 proof.id='revisionBound';
 proof.style.cssText='background:white;border:1px solid #adccbf;border-radius:10px;padding:12px;margin:12px 0;line-height:1.5';
 const note=(tag,text)=>{
  const el=document.createElement(tag);
  el.textContent=text;
  proof.append(el);
 };
 note('strong',lower===0?'A complete match is possible.':
  lower===6?'All six slots differ either way.':
  front.length===rear.length?lower+' slots differ in either reading.':'At least '+lower+' slots differ.');
 for(const [face,slots] of [['Front',front],['Rear',rear]]){
  const row=document.createElement('div');
  row.dataset.reading=face;
  row.style.cssText='padding:7px 0;border-bottom:1px solid #dceae4';
  const title=document.createElement('b');
  title.textContent=face+' · '+slots.length+' different';
  row.append(title,document.createElement('br'),show(slots));
  proof.append(row);
 }
 const extra=lower-both.length;
 if(extra){
  const rearOnly=front.find(slot=>!rear.includes(slot));
  const frontOnly=rear.find(slot=>!front.includes(slot));
  note('p',rearOnly+' matches only from the rear. '+frontOnly+' matches only from the front. One sketch cannot use both views.');
  note('div',both.length?both.length+' fixed, plus at least '+extra+' more depending on the view.':'No individual slot is certain to differ.');
 }
 note('p','These counts compare sketches. They cannot identify the recorded face.');
 panel.append(proof);
 line('p','Confirm the recorded face from the notes before exporting.');
 changes.append(panel);
}
function invalidFormat(old){
 return old.length!==19||old[0]!=='PinMirror | Six-slot sketch comparison'||
     old[9]!==''||old[10]!=='Drawing slot,Expected,Sketch position,Observed,Result'||
     old[17]!==''||old[18]!=='Labels only. This does not verify continuity or equipment safety.' ||
     !/^Key up \| View supplied by user: (front|rear)$/.test(old[1])||
     !/^Sketch source: (custom entry|example \(rear\))$/.test(old[2])||
     !old[3].startsWith('Drawing: ')||!PinMirror.parse(old[3].slice(9))||
     !old[4].startsWith('Raw sketch: ')||!PinMirror.parse(old[4].slice(12))||
     !/^Differences: [0-6]$/.test(old[6])||
     PinMirror.slots.some((slot,i)=>!old[11+i].startsWith(slot+',')||!/^([AB][123]),[1-6],[AB][123],[1-6],(Same|Diff)$/.test(old[11+i]));
}
function normalizeReport(raw){
 return raw.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').replace(/\n$/,'');
}
const openLocal=document.createElement('button');
openLocal.type='button';
openLocal.id='openLocal';
openLocal.textContent='Open local report';
const fileStatus=document.createElement('p');
fileStatus.id='fileStatus';
fileStatus.setAttribute('role','status');
const picker=document.createElement('input');
picker.type='file';
picker.accept='.txt,text/plain';
picker.hidden=true;
picker.style.display='none';
$('keepCurrent').after(openLocal,picker,fileStatus);
openLocal.style.margin='6px 0';
let readVersion=0;
function cancelRead(){
 readVersion++;
 fileStatus.textContent='';
}
openLocal.onclick=()=>{
 if(!$('saved').value)picker.click();
};
picker.onchange=async()=>{
 const file=picker.files[0];
 picker.value='';
 if(!file||$('saved').value)return;
 const version=++readVersion;
 if(file.size>4096){
  fileStatus.textContent='File too large. Choose a PinMirror text report up to 4 KB.';
  return;
 }
 fileStatus.textContent='Reading locally…';
 try{
  const bytes=await file.arrayBuffer();
  if(version!==readVersion||$('saved').value)return;
  const text=normalizeReport(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
  const lines=text.split('\n');
  if(invalidFormat(lines)){
   fileStatus.textContent='Not a complete PinMirror report. Nothing was loaded.';
   return;
  }
  const problem=inconsistent(lines);
  if(problem){
   fileStatus.textContent='Inconsistent report. '+problem+' Nothing was loaded.';
   return;
  }
  $('saved').value=text;
  compareSaved();
  fileStatus.textContent='Opened locally. The saved view belongs to the old sketch only.';
  $('saved').focus();
  $('saved').setSelectionRange(0,0);
 }catch{
  if(version===readVersion)fileStatus.textContent='Cannot read this file. Choose a UTF-8 PinMirror text report or paste the report into Saved report.';
 }
};
// Use only validated fields in local filenames. A name is never proof of a match.
function reportName(text){
 const lines=text.split('\n');
 const source=lines[2]==='Sketch source: example (rear)'?'example':'custom';
 const face=lines[1].endsWith('rear')?'rear':'front';
 return 'pinmirror-D'+lines[3].slice(9)+'-S'+lines[4].slice(12)+'-'+face+'-'+source+'.txt';
}
const filename=document.createElement('small');
filename.id='filename';
filename.style.cssText='display:block;overflow-wrap:anywhere;margin-top:6px';
$('report').after(filename);
$('report').setAttribute('aria-describedby','filename');
function compareSaved(){
 filename.textContent=report?'Suggested file: '+reportName(report)+' · D = drawing, S = raw sketch. The name includes both label orders.':'';

 openLocal.disabled=Boolean($('saved').value);
 $('keepCurrent').disabled=!report||Boolean($('saved').value);
 changes.replaceChildren();
 const text=normalizeReport($('saved').value);
 let msg='';
 const preview=!report && text && document.querySelector('input[name=view]:checked').value==='unknown' &&
  PinMirror.parse($('target').value) && PinMirror.parse($('sketch').value);
 if(!report&&!preview)msg='Confirm a valid sketch and view first. No comparison yet.';
 else if(!text)msg='Paste the whole report to compare it with the current export.';
 else if(text===report)msg='Report matches the current export. All six slot rows agree with the screen.';
 else{
  const old=text.split('\n'),now=report.split('\n');
  if(invalidFormat(old))
   msg='Cannot compare this format. Paste a complete current-format PinMirror report.';
  else{
   const issue=inconsistent(old);
   if(issue){
    $('compareNote').textContent='Saved report is internally inconsistent. '+issue+' Compare with the original notes before comparing revisions.';
    return;
   }
   if(preview){
    const sameDrawing=old[3].slice(9)===$('target').value;
    $('compareNote').textContent=sameDrawing?'Unconfirmed view · preview only.':'Drawing changed. Confirm the view to compare revisions.';
    if(sameDrawing)previewRevision(old,$('sketch').value);
    return;
   }
   const names=document.createElement('p');
   names.id='comparedFiles';
   names.append('Saved inputs · '+reportName(text),document.createElement('br'),'Current inputs · '+reportName(report));
   changes.append(names);
   revisionRows(old,now);
   const changed=['view','source','drawing','raw sketch','row direction','difference count','label loops','summary'].filter((_,i)=>old[i+1]!==now[i+1]);
   const slots=PinMirror.slots.filter((_,i)=>old[11+i]!==now[11+i]);
   // Source columns change with the view even when the aligned labels agree.
   const sameDrawing=old[3]===now[3];
   const rowNote=!sameDrawing?' Compare the drawings first.':old[1]!==now[1]?
    ' The original slot coordinates use different views. See the aligned labels below.':
    (slots.length?' Changed rows: '+slots.join(', ')+'.':' Slot rows are unchanged.');
   msg='Report differs.'+(changed.length?' Changed fields: '+changed.join(', ')+'.':'')+
     rowNote+
     (old[6]===now[6]?' The difference count is unchanged.':'');
  }
 }
 $('compareNote').textContent=msg;
}
$('saved').oninput=()=>{cancelRead();compareSaved()};
$('emptySaved').onclick=()=>{cancelRead();$('saved').value='';compareSaved();$('saved').focus()};
let displayedView;
function draw(){
 try{
  const a=$('target').value,b=$('sketch').value,face=document.querySelector('input[name=view]:checked').value;
  displayedView={a,b,face};
  const result=PinMirror.compare(a,b,face);
  explainLoops(result,face);
  const fromSample=sampleSketch!==null && b===cases[sampleSketch];
  const source=fromSample?'Example sketch · recorded from the rear':'Custom sketch · confirm the recorded face';
  origin.textContent=source;
  own.hidden=sampleSketch===null;
  for(const id of ['target','sketch']){
    explainEntry(id);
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
  const {tip,note}=explanation(result,face);
  const conflict=fromSample&&face==='front'?' This sketch is documented as rear. You chose front.':'';
  verdict.innerHTML='<h3 class="'+(count||conflict?'warn':'choice')+'">'+(conflict?'View conflict':count?count+' positions differ':'All 6 labels match')+'</h3><p>'+note+conflict+' '+tip+'</p>';
  list.innerHTML='<table><thead><tr><th>Slot</th><th>Want</th><th>From</th><th>Got</th><th>Check</th></tr></thead><tbody>'+rows.map(x=>'<tr data-row="'+x.want+'" class="'+(x.ok?'':'bad')+'"><td>'+x.slot+'</td><td>'+x.want+'</td><td>'+x.source+'</td><td>'+x.got+'</td><td>'+(x.ok?'Same':'Diff')+'</td></tr>').join('')+'</tbody></table>';
  trace();
  if(conflict)return;
  report=reportText(a,b,face,fromSample,result);
  $('report').disabled=false;
 }finally{compareSaved()}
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
  link.download=reportName(report);link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1500);
};
// A viewing face belongs to the pair of sketches shown together.
for(const radio of document.querySelectorAll('input[name=view]'))radio.autocomplete='off';
$('saved').autocomplete='off';
loadCase(0);
window.addEventListener('pageshow',()=>{
  setTimeout(()=>{
    const same=displayedView.a===$('target').value && displayedView.b===$('sketch').value;
    if(!same){edited();return}
    for(const radio of document.querySelectorAll('input[name=view]')){
      radio.checked=radio.value===displayedView.face;
    }
    compareSaved();
  },0);
});
