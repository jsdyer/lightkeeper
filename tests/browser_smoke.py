"""Exercise the built starter at a project subpath in Chromium."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os
import shutil
import tempfile
import threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check_history(page,base):
    page.goto(base+'history/')
    page.wait_for_selector('#workbench:visible')
    assert 'Never use for navigation' in page.text_content('.warning')
    assert page.locator('#lights option').count()==3509
    assert page.input_value('#lights')=='486'
    assert page.inner_text('#start .sign')=='F G' and page.inner_text('#end .sign')=='Fl G 3s'
    assert page.locator('#start .source a').get_attribute('href').endswith('Fs151-9-2009-eng.pdf#page=68')
    assert page.locator('#runs button').count()==3
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    page.fill('#query','H3632')
    assert page.inner_text('#name')=='Sambro' and 'fields match' in page.inner_text('#differences')
    page.click('#profile')
    assert page.url.endswith('records/atl-507/')
    page.click('a[href="../../history/#ll=507"]')
    page.wait_for_selector('#comparison:visible')
    assert page.input_value('#lights')=='507'
    page.click('button[data-ll="523"]')
    page.locator('#runs button').last.click()
    assert page.url.endswith('#ll=523&from=2024-12&to=2025-01')
    page.reload()
    page.wait_for_selector('#comparison:visible')
    assert page.inner_text('#start .sign')=='Fl G 4s' and page.inner_text('#end .sign')=='Q G 1s'
    page.click('#timeline summary')
    assert page.locator('#observations li').count()==33
    page.click('#editions summary')
    assert page.locator('#directory li').count()==33
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    page.fill('#query','Harbour Smart Buoy')
    assert page.input_value('#lights')=='98.8'
    assert 'ODAS' in page.inner_text('#name')
    page.fill('#query','<img onerror=alert(1)>')
    assert page.is_hidden('#comparison') and page.is_visible('#notice')
    assert '<img' not in page.url
    page.click('#reset')
    page.select_option('#filter','signal')
    assert page.locator('#lights option').count()==71
    page.click('button[data-ll="545"]')
    with page.expect_download() as event:
        page.click('#save')
    import csv
    with event.value.path().open(encoding='utf-8',newline='') as stream:
        rows=list(csv.DictReader(stream))
    assert len(rows)==33 and rows[1]['rhythm']=='Fl' and rows[-1]['rhythm']=='LFl'
    assert rows[2]['coverage']=='front matter' and all(r['ll_number']=='545' for r in rows)
    page.fill('#query','LL 501')
    assert page.is_hidden('#end') and 'Only one' in page.inner_text('#differences')
    page.goto(base+'history/#ll=__proto__')
    page.wait_for_selector('#notice:visible')
    assert page.input_value('#lights')=='486'
    page.goto(base+'history/#ll=486&from=2013&to=2009')
    assert page.is_visible('#notice') and page.input_value('#lights')=='486'


def check_tap(page,base):
    page.goto(base+'tap/')
    page.wait_for_selector('#total:visible')
    assert 'interval 4 (dark)' in page.inner_text('#reason')
    assert '2, 5' in page.inner_text('#reason') and 'or 8' in page.inner_text('#reason')
    assert page.locator('#matches article').count() >= 3
    assert 'Never use for navigation' in page.text_content('.tag')
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    page.fill('#seconds','1, 2, 1')
    assert 'Next dark interval · 2 or 5 s' in page.inner_text('#matches')
    page.select_option('#margin','0')
    page.click('[data-sample="1.5, 3.5"]')
    assert 'same timing' in page.inner_text('#reason')
    page.locator('#matches summary').first.press('Enter')
    page.wait_for_selector('#matches details[open] li')
    assert "Peggy's Point" in page.inner_text('#matches')
    assert 'Chatham Point' in page.inner_text('#matches')
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    page.click('[data-sample="1, 2, 1, 8"]')
    page.click('#share')
    page.reload()
    page.wait_for_selector('#total:visible')
    assert page.input_value('#seconds')=='1, 2, 1, 8'
    assert page.input_value('#margin')=='0'
    page.locator('#matches summary').first.click()
    page.get_by_role('link',name='Black Rock · Atlantic LL 193').click()
    assert page.url.endswith('/records/atl-193/')
    page.goto(base+'tap/#t=-1,5&m=99')
    page.wait_for_selector('#total:visible')
    assert 'Invalid' in page.inner_text('#counter')
    page.fill('#seconds','1,,2')
    assert page.is_hidden('#share') and page.locator('#matches article').count()==0
    page.fill('#seconds','58,59')
    assert '0 rhythms' in page.inner_text('#total')
    page.click('#clear')
    assert page.is_hidden('#share')
    # Replay a known pattern with a controlled monotonic clock, including Stop
    # during the next flash. Stop must discard that unfinished interval.
    page.evaluate("""() => {
      const old = performance.now;
      try {
        let tick = 0;
        performance.now = () => tick;
        for (tick of [0, 1000, 3000]) document.querySelector('#tap').click();
        tick = 3300;
        document.querySelector('#stop').click();
      } finally { performance.now = old; }
    }""")
    assert page.input_value('#seconds')=='1, 2'
    assert 'interval 4 (dark)' in page.inner_text('#reason')
    page.locator('#tap').press('Space')
    assert page.locator('#seconds').get_attribute('readonly') is not None
    page.click('#stop')
    assert page.input_value('#seconds')==''
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')


def check_fees(page,base):
    page.goto(base+'records/atl-487/')
    page.get_by_role('link',name='Ship fees',exact=True).click()
    page.wait_for_selector('#answer .coast')
    assert '$5,543.13' in page.inner_text('#answer')
    assert '$19,441.75' in page.inner_text('#answer')
    page.click('[data-n="13"]')
    assert page.locator('.coast .paid').count()==15
    page.fill('#gt','500')
    assert 'Optional annual rate' in page.inner_text('#answer')
    page.goto(page.locator('#share').get_attribute('href'))
    page.reload()
    page.wait_for_selector('#answer .coast')
    assert page.input_value('#gt')=='500'
    assert page.input_value('#visits')=='13'
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    page.fill('#gt','101')
    assert page.is_hidden('#share')
    page.click('[data-gt="22510"]')
    assert '$5,543.13' in page.inner_text('#answer')
    page.get_by_role('link',name='Play Point Atkinson in B.C.').click()
    assert page.locator('h1').inner_text()=='Point Atkinson'
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')


def main():
    screenshots = ROOT / "browser-checks"
    screenshots.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as temporary:
        shutil.copytree(ROOT / "dist", Path(temporary) / "example-tool")
        server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=temporary))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as p:
                browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"))
                page = browser.new_page(viewport={"width": 1280, "height": 1000})
                errors = []
                page.on("pageerror", lambda error: errors.append(str(error)))
                page.route("https://tile.openstreetmap.org/**", lambda route: route.abort())
                page.goto(f"http://127.0.0.1:{server.server_port}/example-tool/")
                page.get_by_role("heading", name="Peggy's Point", exact=True).first.wait_for()
                assert page.locator("#map-light").inner_text() == "Peggy's Point"
                assert "Red · Flashing · 5-second cycle" in page.locator("#map-pattern").inner_text()
                page.get_by_role("button", name="See signal").click()
                assert page.locator("#name").evaluate("el => el === document.activeElement")
                assert "1.5 s" in page.locator("#preview").inner_text()
                assert "5 flashes start" in page.locator("#time-ruler").inner_text()
                page.locator("#time-ruler input").fill("1.2")
                assert "Point lit" in page.locator("#time-ruler output").inner_text()
                assert "Wharf dark" in page.locator("#time-ruler output").inner_text()
                assert "photo_place=peggys-cove" in page.locator("#photo-window").get_attribute("href")
                assert "Chatham Point" in page.inner_text("#twins")
                page.locator("#twins button").click()
                assert page.input_value("#near") == "pac-518"
                assert page.is_hidden("#twins button") and 'Showing Chatham Point.' in page.inner_text('#twins')
                assert page.url.endswith("compare=pac-518")
                page.locator("#time-ruler button").click()
                page.wait_for_function("Number(document.querySelector('#time-ruler input').value)>0")
                page.locator("#time-ruler input").fill("1.6")
                assert page.inner_text("#time-ruler button") == "Play clock"
                assert page.inner_text("#time-ruler output").count("dark")==2
                page.select_option("#time-ruler select","30")
                assert "6 flashes start" in page.inner_text("#time-ruler")
                page.select_option("#colour","G")
                assert page.locator("#rows button").count()>0
                assert "Green" in page.inner_text("#map-pattern")
                page.click("#reset")
                page.fill("#query","LL 881")
                page.locator("#query").press("ArrowDown")
                page.keyboard.press("Enter")
                assert page.inner_text("#name") == "Henry Island"
                assert page.is_hidden("#suggestions")
                page.locator('[data-light="nl-1"]').click()
                assert "Cape Race" in page.inner_text("#name")
                assert page.input_value("#query")==page.input_value("#colour")==page.input_value("#coast")==""
                page.click("#reset")
                page.locator("#preview button").click()
                assert page.locator("#preview button").inner_text() == "Pause signal"
                page.locator("#query").fill("Point Atkinson")
                page.locator("#rows button").filter(has_text="Point Atkinson").first.click()
                assert page.locator("#map-light").inner_text() == "Point Atkinson"
                assert "Fl(2)" in page.locator("#signal").inner_text()
                assert "0.25 s" in page.locator("#preview").inner_text()
                page.locator("#near").select_option(index=1)
                assert page.locator("#comparison article").count() == 2
                assert page.locator("#options button").count() == 3
                for b in page.locator("#options button").all():
                    if b.is_enabled(): b.click()
                assert "Correct" in page.locator("#answer").inner_text()
                page.locator("#query").fill("no matches 123456789")
                assert "No matches" in page.locator("#listcount").inner_text()
                page.locator("#query").fill("")
                page.screenshot(path=str(screenshots / "desktop.png"), full_page=True)
                page.set_viewport_size({"width": 390, "height": 844})
                assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
                page.screenshot(path=str(screenshots / "mobile.png"), full_page=True)
                page.locator('#profile').click()
                assert page.locator('h1').inner_text() == 'Point Atkinson'
                assert page.url.endswith('/records/pac-386/')
                assert 'Lit 0.25 s' in page.locator('main').inner_text()
                assert page.locator('.cycle-strip').is_visible()
                page.locator('.section-match').click()
                group = page.locator('.signal-chart details:target')
                group.locator('summary').click()
                assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
                group.locator('a[href="../pac-386/"]').click()
                page.get_by_role('link', name='Open signal player', exact=True).click()
                page.locator('#preview button').wait_for()
                assert page.locator('#map-light').inner_text() == 'Point Atkinson'
                assert page.locator('#preview button').inner_text() == 'Play signal'
                page.locator('#profile').click()
                pair = page.get_by_role('link', name='Compare both signals').last
                pair.click()
                page.locator('#near option:checked').wait_for(state='attached')
                assert page.evaluate("document.querySelector('#near').value === new URLSearchParams(location.hash.slice(1)).get('compare')")
                page.locator('#near').select_option(index=1)
                other = page.locator('#near').input_value()
                assert page.locator('#pair-link').evaluate('a => a.href') == page.url
                page.reload()
                page.wait_for_function("id => document.querySelector('#near').value === id", arg=other)
                for key, title in [('pac-302','International Boundary light A'),('pac-576-d-4','Allan Rocks light and whistle buoy N33')]:
                    page.goto(f'http://127.0.0.1:{server.server_port}/example-tool/records/{key}/')
                    assert page.locator('h1').inner_text() == title
                    assert '1 seconds' not in page.locator('.record-signal').inner_text()
                    assert 'mlat=' in page.locator('.position-link a').get_attribute('href')
                    page.get_by_role('link',name='Locate on the map').click()
                    page.wait_for_function("name => document.querySelector('#map-light').textContent === name",arg=title)
                    page.locator('#profile').click()
                    assert page.url.endswith('/records/'+key+'/')
                js_off=browser.new_context(java_script_enabled=False,viewport={'width':360,'height':800})
                static=js_off.new_page()
                static.goto(f'http://127.0.0.1:{server.server_port}/example-tool/')
                static.get_by_role('link', name='Browse light profiles by area').click()
                static.get_by_role('link', name="Peggy's Point", exact=True).click()
                assert 'Dark 3.5 s' in static.locator('main').inner_text()
                static.locator('.record-list li > a').first.click()
                assert static.locator('h1').inner_text() != "Peggy's Point"
                assert static.evaluate('document.documentElement.scrollWidth <= innerWidth')
                static.get_by_role('link',name='Ship fees',exact=True).click()
                assert '$5,543.13' in static.inner_text('#rates')
                js_off.close()
                for width in [320,1200]:
                    page.set_viewport_size(dict(width=width,height=850))
                    page.goto(f'http://127.0.0.1:{server.server_port}/example-tool/')
                    page.get_by_role('link', name='Does Canada still have lighthouse keepers?').click()
                    page.locator('summary').first.press('Enter')
                    assert page.locator('details[open]').count() == 1
                    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
                    slider = page.locator('#time')
                    slider.press('Home')
                    assert page.inner_text('#reading').count('is lit') == 2
                    slider.press('ArrowRight')
                    assert 'Carmanah Point is dark · Peggy’s Point is lit' in page.inner_text('#reading')
                    slider.press('End')
                    assert page.inner_text('#reading').count('is dark') == 2
                    page.get_by_role('link', name='Carmanah Point, B.C.').click()
                    assert page.locator('h1').inner_text() == 'Carmanah Point'
                    page.get_by_role('link', name='Keepers today').click()
                    assert page.url.endswith('/keepers/')
                    check_fees(page,f'http://127.0.0.1:{server.server_port}/example-tool/')
                    check_tap(page,f'http://127.0.0.1:{server.server_port}/example-tool/')
                    check_history(page,f'http://127.0.0.1:{server.server_port}/example-tool/')

                assert not errors, errors
                browser.close()
            print("Browser checks passed: project subpath, station lookup, timing, comparison, history, identify mode and mobile layout")
        finally:
            server.shutdown()


if __name__ == "__main__":
    main()
