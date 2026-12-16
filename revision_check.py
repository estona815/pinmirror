from playwright.sync_api import sync_playwright
from pathlib import Path
import itertools,sys,os
ps=[''.join(s) for s in itertools.permutations('123456')]
def flip(s):return s[:3][::-1]+s[3:][::-1]
slots='A1 A2 A3 B1 B2 B3'.split()
with sync_playwright() as w:
 for e,width in [(w.chromium,320),(w.webkit,1180)]:
  b=e.launch(executable_path=os.getenv('PLAYWRIGHT_WEBKIT_PATH') if e==w.webkit else None)
  p=b.new_page(viewport=dict(width=width,height=880));p.set_default_timeout(4200)
  errors=[];p.on('pageerror',lambda exc:errors.append(str(exc)))
  with p.expect_response(lambda r:r.url.endswith('/lab.js')) as res:
   p.goto('https://estona815.github.io/pinmirror/' if 'live' in sys.argv else Path('index.html').resolve().as_uri())
  if 'live' in sys.argv:assert res.value.body()==Path('lab.js').read_bytes()
  p.context.set_offline(True)
  p.get_by_text('Check a saved comparison',exact=True).click()
  p.click('#own');p.fill('#sketch','213456');p.get_by_text('Front',exact=True).last.click();p.click('#keepCurrent')
  saved=p.input_value('#saved')
  p.fill('#sketch','312456')
  t=p.inner_text('#slotChanges')
  assert 'no single view' in t and 'Depends on the view: A1, A3, B1, B3' in t,t
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
  p.fill('#saved',saved.replace('Differences: 2','Differences: 0'))
  assert not p.inner_text('#slotChanges') and 'inconsistent' in p.inner_text('#compareNote')
  p.fill('#saved',saved[:-4]);assert 'Cannot compare' in p.inner_text('#compareNote')
  p.fill('#saved',saved);p.fill('#sketch','111111');assert not p.inner_text('#slotChanges')
  for face,prior in [('front','213456'),('rear','612435')]:
   rows=p.evaluate("""([ps,v,raw])=>{
    $('saved').value=reportText('123456',raw,v,false,PinMirror.compare('123456',raw,v))
    return ps.map(s=>{
      $('sketch').value=s;draw()
      if(!$('report').disabled||!$('keepCurrent').disabled||report)throw Error('export')
      return [...changes.firstChild.children].slice(1,5).map(x=>x.textContent)
    })
   }""",[ps,face,prior])
   aligned=prior if face=='front' else flip(prior)
   for s,line in zip(ps,rows):
    f=flip(s)
    for k in range(3):
     group=[slot for i,slot in enumerate(slots) if int(s[i]==aligned[i])+int(f[i]==aligned[i])==k]
     assert line[k].split(': ')[1]==(', '.join(group) or 'none')
    assert ('Only the front' in line[3])==(s==aligned)
    assert ('Only the rear' in line[3])==(f==aligned)
  assert not errors,errors
  print(e.name,'1440 unknown views, malformed and inconsistent reports, withheld exports PASS',flush=True)
  b.close()
