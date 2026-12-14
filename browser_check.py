from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
with sync_playwright() as w:
 b=w.chromium.launch(channel='chrome')
 for width in [320,390,1024,1360]:
  p=b.new_page(viewport={'width':width,'height':950},offline=True)
  p.set_default_timeout(3000)
  errors=[];p.on('pageerror',lambda x:errors.append(str(x)))
  p.goto(Path('index.html').resolve().as_uri())
  def shot(name):
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
   if '--capture' in sys.argv and width in [390,1360]:
    Path('../'+name+str(width)+'.png').open('xb').write(p.screenshot(full_page=True))
  def choose(side):p.get_by_text(side,exact=True).last.click()
  assert p.is_disabled('#report') and '4 differences' in p.inner_text('#trace')
  shot('unknown')
  choose('Rear');assert 'All 6' in p.inner_text('#verdict')
  shot('rear')
  p.click('[data-case="1"]');choose('Rear');assert 'A2 and A3' in p.inner_text('#verdict')
  p.click('#sketchBox [data-wire="2"]');assert p.locator('tr.focus').count()==2
  assert p.inner_text('#path')=='Wire 2 · Sketch A1 maps to A3. Drawing expects A2.'
  shot('cross')
  with p.expect_download() as d:p.click('#report')
  body=d.value.path().read_text();assert 'A2,2,A2,3,Diff' in body and 'Raw sketch: 231654' in body
  p.click('[data-case="2"]');choose('Front');assert 'View conflict' in p.inner_text('#verdict') and p.is_disabled('#report')
  choose('Rear');assert '4 positions differ' in p.inner_text('#verdict')
  p.fill('#sketch','612345');assert p.is_disabled('#report')
  p.fill('#target','216543');choose('Rear');assert 'All 6' in p.inner_text('#verdict')
  p.fill('#target','111111');assert not p.locator('tr').count() and p.is_disabled('#report')
  p.click('#reset');assert p.input_value('#target')=='123456' and p.is_disabled('#report')
  assert not errors,errors
  print(width,'PASS');p.close()
 b.close()
