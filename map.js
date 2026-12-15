'use strict';
const PinMirror = (() => {
  const slots = ['A1','A2','A3','B1','B2','B3'];
  const rear = [2,1,0,5,4,3];
  function parse(raw) {
    if (typeof raw !== 'string' || !/^[1-6]{6}$/.test(raw) || new Set(raw).size !== 6) return null;
    return Array.from(raw);
  }
  function compare(target, sketch, face) {
    const expected = parse(target), observed = parse(sketch);
    if (!expected || !observed) return {state:'invalid', field:!expected?'target':'sketch'};
    if (!['front','rear','unknown'].includes(face)) throw new Error('Unknown view');
    const views = {};
    for (const side of ['front','rear']) {
      const rows = slots.map((slot,i) => {
        const k = side==='front'?i:rear[i];
        return {slot,source:slots[k],want:expected[i],got:observed[k],ok:expected[i]===observed[k]};
      });
      views[side] = {rows,count:rows.filter(x=>!x.ok).length};
    }
    if(face==='unknown') {
      // An individual label may be decidable even when the whole view isn't.
      const paths=expected.map((wire,i)=>{
        const front=views.front.rows.find(row=>row.got===wire);
        const rear=views.rear.rows.find(row=>row.got===wire);
        const status=front.ok && rear.ok ? 'both' : front.ok || rear.ok ? 'depends' : 'neither';
        return {wire,want:slots[i],source:front.source,front:front.slot,rear:rear.slot,status};
      });
      return {state:'unresolved',views,paths};
    }
    const selected=views[face];
    const wrong=selected.rows.filter(r=>!r.ok);
    return {state:wrong.length?'different':'aligned',views,...selected,
      swapped:wrong.length===2 ? wrong.map(r=>r.slot):null};
  }
  return {slots,compare,parse};
})();
if(typeof module!=='undefined') module.exports=PinMirror;
