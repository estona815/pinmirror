"""Playwright download and reimport check. Fictional sketch IDs. OpenAI Codex assisted."""
import os,sys
from pathlib import Path
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parent
url='https://estona815.github.io/pinmirror/' if '--live' in sys.argv else (root/'index.html').as_uri()
with sync_playwright() as pw:
 for engine,width in [(pw.chromium,320),(pw.webkit,1140)]:
    b=engine.launch(executable_path=os.getenv('PLAYWRIGHT_WEBKIT_PATH') if engine==pw.webkit else None)
    p=b.new_page(viewport=dict(width=width,height=840))
    p.set_default_timeout(5500)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    with p.expect_response(lambda r:r.url.endswith('/lab.js')) as resource:
        p.goto(url)
    assert resource.value.body()==(root/'lab.js').read_bytes()
    for scheme in ['http','https']:
        p.route(scheme+'://**',lambda r:r.abort())
    def view(face):
        p.locator('label').filter(has=p.locator('input[value='+face+']')).click()
    def export(drawing,sketch,face,source):
        view(face)
        expected=f'pinmirror-D{drawing}-S{sketch}-{face}-{source}.txt'
        assert expected in p.inner_text('#filename')
        with p.expect_download() as dl:p.click('#report')
        f=dl.value
        assert f.suggested_filename==expected
        text=f.path().read_text()
        lines=text.splitlines()
        assert lines[3:5]==['Drawing: '+drawing,'Raw sketch: '+sketch]
        assert lines[1].endswith(': '+face)
        return expected,text
    view('front')
    assert p.is_disabled('#report') and not p.inner_text('#filename')
    sample=export('123456','321654','rear','example')
    p.click('#own')
    p.fill('#sketch','321654')
    custom=export('123456','321654','rear','custom')
    assert custom[0]!=sample[0]
    p.fill('#sketch','213456')
    first=export('123456','213456','front','custom')
    p.fill('#sketch','132456')
    assert p.is_disabled('#report') and not p.inner_text('#filename')
    second=export('123456','132456','front','custom')
    assert first[0]!=second[0] and all('Differences: 2' in t for _,t in (first,second))
    p.get_by_text('Check a saved comparison',exact=True).click()
    p.locator('input[type=file]').set_input_files(dict(name=second[0],mimeType='text/plain',buffer=first[1].encode()))
    p.wait_for_selector('#comparedFiles')
    names=p.inner_text('#comparedFiles')
    assert names.index(first[0])<names.index(second[0])
    assert 'count is unchanged' in p.inner_text('#compareNote')
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    rear=export('123456','132456','rear','custom')
    p.fill('#target','213456')
    assert not p.locator('#comparedFiles').count()
    changed=export('213456','132456','rear','custom')
    assert len({first[0],second[0],rear[0],changed[0]})==4
    p.fill('#saved',first[1].replace('Differences: 2','Differences: 0'))
    assert not p.locator('#comparedFiles').count() and 'inconsistent' in p.inner_text('#compareNote')
    p.fill('#sketch','112345')
    assert p.is_disabled('#report') and not p.inner_text('#filename')
    assert not errors,errors
    print(engine.name,'6 exports, conflicting filename ignored, changed view, drawing and invalid records passed')
    b.close()
