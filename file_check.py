"""Run python3 -B file_check.py with Playwright Chromium and WebKit installed.
Uses synthetic reports only. Created with OpenAI Codex.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,os

root=Path(__file__).resolve().parent
if not __debug__:
    raise RuntimeError('Run without -O')
with sync_playwright() as pw:
    for engine,width in [(pw.chromium,320),(pw.webkit,1100)]:
        browser=engine.launch(executable_path=os.getenv('PLAYWRIGHT_WEBKIT_PATH') if engine==pw.webkit else None)
        p=browser.new_page(viewport=dict(width=width,height=820))
        p.set_default_timeout(5000)
        errors=[]
        p.on('pageerror',lambda err:errors.append(str(err)))
        with p.expect_response(lambda r:r.url.endswith('/lab.js')) as res:
            p.goto('https://estona815.github.io/pinmirror/' if '--live' in sys.argv else (root/'index.html').as_uri())
        assert res.value.body()==(root/'lab.js').read_bytes()
        # WebKit offline emulation also blocks local Blob reads. Block HTTP directly.
        p.route('http://**',lambda r:r.abort())
        p.route('https://**',lambda r:r.abort())
        if engine==pw.chromium:p.context.set_offline(True)
        requests=[]
        p.on('request',lambda r:requests.append(r.url) if r.url.startswith(('https:', 'http:')) else None)
        p.click('#own')
        p.fill('#sketch','213456')
        p.get_by_text('Front',exact=True).last.click()
        with p.expect_download() as dl:
            p.click('#report')
        raw=dl.value.path().read_bytes()
        p.get_by_text('Check a saved comparison',exact=True).click()
        def load(data):
            with p.expect_file_chooser() as chooser:
                p.click('#openLocal')
            chooser.value.set_files(dict(name='example.txt',mimeType='text/plain',buffer=data))
            p.wait_for_function("document.querySelector('#fileStatus').textContent.length>0 && !document.querySelector('#fileStatus').textContent.startsWith('Reading')")
            return p.inner_text('#fileStatus')
        for data in [raw,b'\xef\xbb\xbf'+raw.replace(b'\n',b'\r\n')+b'\r\n']:
            assert 'Opened locally' in load(data)
            assert 'Report matches' in p.inner_text('#compareNote')
            assert p.is_disabled('#keepCurrent') and p.is_disabled('#openLocal')
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
            p.click('#emptySaved')
        for data,expected in [(b'x'*4097,'too large'),(b'\xff','Cannot read'),(b'', 'Not a complete'),
                              (raw[:155],'Not a complete'),(raw.replace(b'Differences: 2',b'Differences: 0'),'Inconsistent')]:
            assert expected in load(data)
            assert p.input_value('#saved')==''
        p.fill('#sketch','312456')
        assert 'Opened locally' in load(raw)
        assert 'preview only' in p.inner_text('#compareNote')
        assert p.is_disabled('#report') and p.input_value('#sketch')=='312456'
        p.click('#emptySaved')
        p.evaluate("""()=>{const read=File.prototype.arrayBuffer;
        File.prototype.arrayBuffer=function(){return new Promise(resolve=>window.finishRead=()=>resolve(read.call(this)))}}""")
        p.locator('input[type=file]').set_input_files(dict(name='slow.txt',mimeType='text/plain',buffer=raw))
        p.wait_for_function('typeof window.finishRead==="function"')
        p.fill('#saved','in progress')
        p.evaluate('window.finishRead()')
        p.wait_for_timeout(120)
        assert p.input_value('#saved')=='in progress'
        assert not errors and not requests,(errors,requests)
        print(engine.name,'PASS: export, import, rejection, uncertain face, pending edit, no HTTP requests')
        browser.close()
