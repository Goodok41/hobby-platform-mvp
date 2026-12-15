"""Run with python tests/community-browser.py. Only localhost, disposable browser data and SQLite."""
import os
import tempfile
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import expect, sync_playwright
from goodok import start, ready, enter, logout


def pin_ids(page):
    return page.locator('.event-pin').evaluate_all(
        'els=>els.flatMap(el=>el.dataset.activities.split(",").map(Number)).sort((a,b)=>a-b)')


def check_catalog_layout(browser, url):
    # Reproduce the lost community stylesheet even if it returns in a later refactor.
    for width in (1440, 390):
        page = browser.new_page(viewport={'width': width, 'height': 865},
                                device_scale_factor=1.25, reduced_motion='reduce')
        page.set_default_timeout(6000)
        page.route('**/community.css*', lambda route: route.abort())
        page.goto(url + '#search')
        ready(page)
        loc = page.locator

        def square(selector, size):
            el = loc(selector).first
            expect(el).to_be_visible()
            rect = el.bounding_box()
            assert rect['width'] == rect['height'] == size, (width, selector, rect)

        expect(loc('#chat-hub')).to_be_visible()
        assert loc('#chat-hub').bounding_box()['height'] <= 44
        if width > 480:
            square('#chat-hub svg', 20)
        expect(loc('#catalog-views')).to_have_css('display', 'flex')
        for view in ('#show-grid', '#show-map'):
            square(view + ' svg', 20 if width > 700 else 17)
        expect(loc('#show-grid')).to_have_attribute('aria-pressed', 'true')
        loc('#show-map').click()
        expect(loc('#show-map')).to_have_attribute('aria-pressed', 'true')
        expect(loc('.map-board')).to_have_css('display', 'grid')
        expect(loc('.event-pin')).to_have_count(18)
        rect = loc('#moscow-map').bounding_box()
        assert rect['width'] >= 300 and 400 <= rect['height'] <= 660, rect
        square('#all-pins svg', 20)
        square('.map-row img', 72)
        square('.event-pin', 48)
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')

        loc('#chat-hub').click()
        expect(loc('#event-chat')).to_be_visible()
        rect = loc('#event-chat').bounding_box()
        assert rect['width'] <= min(428, width) and rect['height'] <= 660, rect
        square('.chat-row img', 54)
        loc('.chat-row[data-room="1"]').click()
        square('#chat-event img', 54)
        loc('#chat-join').click()
        square('#chat-send svg', 20)
        loc('#chat-close').click()
        loc('#show-grid').click()
        expect(loc('#map-results')).to_be_hidden()
        expect(loc('#results-grid .card')).to_have_count(68)
        page.close()


def exercise(browser, url, mobile=False):
    context = browser.new_context(viewport={'width': 390 if mobile else 1360, 'height': 850},
                                  locale='ru-RU', reduced_motion='reduce', has_touch=mobile, is_mobile=mobile)
    page = context.new_page()
    page.set_default_timeout(4500)
    errors, unexpected = [], []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('request', lambda r: unexpected.append(r.url) if r.url.startswith('http') and not r.url.startswith(url) else None)
    page.clock.set_fixed_time('2026-12-14T09:00:00Z')
    page.goto(url + '#search')
    ready(page)
    loc = page.locator
    loc('#show-map').click()
    expect(loc('#results-grid')).to_be_hidden()
    expect(loc('#map-results')).to_be_visible()
    expect(loc('#moscow-map .leaflet-image-layer')).to_be_visible()
    loc('#moscow-map .leaflet-image-layer').evaluate('el=>el.decode()')
    pins = loc('.event-pin')
    expect(pins).to_have_count(18)
    online = [3,9,12,16,19,42,57,61]
    local = [i for i in range(1,69) if i not in online]
    assert pin_ids(page) == local
    assert loc('#map-index button').count() == 60
    loc('#map-online').click()
    assert loc('#map-index button').evaluate_all('els=>els.map(el=>Number(el.dataset.activity))') == online
    loc('#map-index button').first.click()
    expect(loc('#pin-body .yandex-link')).to_have_count(0)
    expect(loc('#pin-body .chat-link')).to_be_visible()
    loc('#pin-close').click()
    loc('#map-offline').click()
    loc('.leaflet-control-zoom-in').click()
    loc('#all-pins').click()
    expect(pins).to_have_count(18)
    # Every thumbnail reaches its own set, including adjacent and shared stations.
    groups = pins.evaluate_all('els=>els.map(el=>el.dataset.activities)')
    for ids in groups:
        pin = loc(f'.event-pin[data-activities="{ids}"]')
        if mobile:
            pin.tap()
        else:
            pin.hover()
        for index, value in enumerate(ids.split(',')):
            if index:
                loc('#pin-next').click()
            expect(loc('#pin-body .card')).to_have_attribute('data-id', value)
            for field in ('h3', '.venue', 'time', 'p', '.price', '.chat-link'):
                expect(loc('#pin-body ' + field)).to_be_visible()
            link = urlsplit(loc('.yandex-link').get_attribute('href'))
            assert link.scheme == 'https' and link.hostname == 'yandex.ru'
            query = parse_qs(link.query)
            lon,lat = map(float,query['ll'][0].split(','))
            assert 37.45 < lon < 37.79 and 55.67 < lat < 55.82
            assert query['pt'][0].startswith(query['ll'][0]+',')
        loc('#pin-close').click()
    # Search is applied only on explicit submit, including while viewing the map.
    search = loc('#search-form button[type=submit]')
    loc('#category').select_option('Спорт')
    assert pin_ids(page) == local
    search.click()
    assert pin_ids(page) == [2,7,47,48,49]
    loc('#max-price').fill('1199')
    assert pin_ids(page) == [2,7,47,48,49]
    search.click()
    expect(pins).to_have_count(0)
    expect(loc('#map-feedback')).to_contain_text('Подходящих занятий нет')
    loc('#max-price').fill('1200')
    search.click()
    assert pin_ids(page) == [7]
    loc('#reset-filters').click()
    assert pin_ids(page) == [7]
    search.click()
    assert pin_ids(page) == local
    loc('#surprise-button').click()
    expect(loc('#map-index button')).to_have_count(1)
    loc('#back-to-results').click()
    assert pin_ids(page) == local
    loc('#format').select_option('Онлайн')
    search.click()
    expect(pins).to_have_count(0)
    expect(loc('#map-feedback')).to_contain_text('онлайн')
    expect(loc('#map-index button')).to_have_count(8)
    loc('#reset-filters').click()
    search.click()
    pin = loc('.event-pin[data-activities="1,20,54"]')
    if mobile:
        pin.tap()
    else:
        pin.focus()
        pin.press('Enter')
    expect(loc('#pin-body .card')).to_have_attribute('data-id','1')
    loc('#pin-body .save-button').click()
    expect(loc('#pin-body .remove-saved-button')).to_be_visible()
    loc('#pin-body .booking-button').click()
    expect(loc('#booking-dialog')).to_be_visible()
    loc('#close-booking').click()
    loc('#pin-body .detail-link').click()
    expect(loc('#detail-title')).to_contain_text('Керамика')
    loc('#detail-back').click()
    expect(loc('#map-results')).to_be_visible()
    loc('#pin-body .chat-link').click()
    expect(loc('#chat-title')).to_have_text('Чат занятия')
    expect(loc('.chat-message')).to_have_count(2)
    expect(loc('#chat-compose')).to_be_hidden()
    expect(loc('#chat-mode')).to_contain_text('браузере')
    loc('#chat-join').click()
    field = loc('#chat-text')
    field.fill('    ')
    expect(loc('#chat-send')).to_be_disabled()
    field.fill('я'*501)
    assert len(field.input_value()) == 500
    loc('#chat-send').click()
    expect(loc('.mine p')).to_have_text('я'*500)
    field.fill('Привет <b>текст</b>!')
    field.press('Enter')
    expect(loc('.mine p').last).to_have_text('Привет <b>текст</b>!')
    expect(loc('.mine b')).to_have_count(0)
    expect(loc('.mine')).to_have_count(2)
    assert page.evaluate('state.bookings.length') == 0
    page.keyboard.press('Escape')
    expect(loc('#event-chat')).to_be_hidden()
    expect(loc('#map-picked')).to_be_visible()
    loc('#pin-next').click()
    loc('#pin-body .chat-link').click()
    expect(loc('.mine')).to_have_count(0)
    expect(loc('#chat-join')).to_be_visible()
    loc('#chat-close').click()
    loc('#pin-close').click()
    loc('#show-grid').click()
    expect(loc('#map-results')).to_be_hidden()
    expect(loc('#results-grid .card')).to_have_count(68)
    page.reload()
    ready(page)
    loc('#chat-hub').click()
    expect(loc('#chat-list h3').first).to_have_text('Мои чаты')
    loc('.chat-row[data-room="1"]').click()
    expect(loc('.mine')).to_have_count(2)
    loc('#chat-back').click()
    loc('#chat-close').click()
    if not mobile:
        enter(page,url,'chat@example.test','fake-pass-2026','Саша')
        expect(loc('#profile-name')).to_have_text('Саша')
        loc('#chat-hub').click()
        loc('.chat-row[data-room="1"]').click()
        expect(loc('.mine')).to_have_count(0)
        expect(loc('#chat-join')).to_be_visible()
        loc('#chat-close').click()
        logout(page,url)
    loc('#chat-hub').click()
    loc('.chat-row[data-room="1"]').click()
    expect(loc('.mine')).to_have_count(2)
    loc('#chat-leave').click()
    loc('#chat-stay').click()
    expect(loc('.mine')).to_have_count(2)
    loc('#chat-leave').click()
    loc('#chat-remove').click()
    expect(loc('.mine')).to_have_count(0)
    expect(loc('#chat-join')).to_be_visible()
    loc('#chat-close').click()
    assert not errors, errors
    assert not unexpected, unexpected
    context.close()


def fallback(browser, url):
    context = browser.new_context(viewport={'width': 1200, 'height': 860})
    page = context.new_page()
    page.route('**/moscow.webp',lambda route:route.abort())
    page.goto(url+'#search')
    page.locator('#show-map').click()
    expect(page.locator('#map-feedback')).to_contain_text('не загрузилась')
    page.locator('#map-index button').first.click()
    expect(page.locator('#pin-body .yandex-link')).to_be_visible()
    page.locator('#show-grid').click()
    expect(page.locator('#results-grid .card')).to_have_count(68)
    context.close()


def resize_and_storage(browser, url):
    """Regression: a hidden Leaflet map must not retain the previous screen's minZoom."""
    context = browser.new_context(viewport={'width':1360, 'height':800}, reduced_motion='reduce')
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda e:errors.append(str(e)))
    page.goto(url+'?view=chat#activity-1')
    expect(page.locator('#chat-event')).to_contain_text('Керамика')
    expect(page.locator('#chat-join')).to_be_visible()
    assert 'view=chat' not in page.evaluate('shareData(1).url')
    page.locator('#chat-close').click()
    page.goto(url+'?view=map#results')
    expect(page.locator('.event-pin')).to_have_count(18)
    page.locator('#show-grid').click()
    for width in [320,360,375,390,480,600,700,701,740,760,761,768,820,980,1024,1200,1360,1920]:
        page.set_viewport_size({'width':width,'height':800})
        page.locator('#show-map').click()
        page.evaluate('() => new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))')
        assert page.evaluate("""() => {
            const map=document.querySelector('#moscow-map').getBoundingClientRect();
            const pins=Array.from(document.querySelectorAll('.event-pin'));
            const rects=pins.map(el=>el.getBoundingClientRect());
            return pins.length===18 && document.documentElement.scrollWidth<=innerWidth &&
                rects.every((p,i)=>p.left>=map.left && p.right<=map.right && p.top>=map.top && p.bottom<=map.bottom &&
                    document.elementFromPoint(p.x+p.width/2,p.y+p.height/2)?.closest('button')===pins[i] &&
                    rects.every((other,j)=>i===j || Math.hypot(p.x-other.x,p.y-other.y)>47));
        }"""), width
        page.locator('#show-grid').click()

    # An opaque origin denies localStorage. Join and send must still work in memory.
    page.set_content('<iframe sandbox="allow-scripts" width="390" height="844"></iframe>')
    page.locator('iframe').evaluate('(frame, html)=>{frame.srcdoc=html}', (Path(__file__).parents[1]/'index.html').read_text())
    frame=page.frame_locator('iframe')
    frame.locator('header a[href="#search"]').click()
    frame.locator('#show-map').click()
    frame.locator('.event-pin[data-activities="1,20,54"]').click()
    frame.locator('#pin-body .chat-link').click()
    expect(frame.locator('#chat-mode')).to_contain_text('до перезагрузки')
    frame.locator('#chat-join').click()
    frame.locator('#chat-text').fill('До встречи у метро')
    frame.locator('#chat-send').click()
    frame.locator('#chat-close').click()
    frame.locator('#pin-close').click()
    frame.locator('#chat-hub').click()
    frame.locator('.chat-row[data-room="1"]').click()
    expect(frame.locator('#chat-log .mine')).to_have_count(1)
    assert not errors, errors
    context.close()


if __name__ == '__main__':
    with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
        for command in (['-m','http.server','--bind','127.0.0.1'], ['server.py','--port']):
            process,url=start(command,{**os.environ,'GOODOK_DB':str(Path(tmp)/'community.sqlite3')})
            try:
                for mobile in (False,True):
                    exercise(browser,url,mobile)
                    print(command[0], 'touch' if mobile else 'desktop', 'map and chats PASS',flush=True)
                if command[0]=='-m':
                    check_catalog_layout(browser, url)
                    print('Layout without community.css PASS', flush=True)
                    resize_and_storage(browser,url)
                    print('18 widths and sandboxed preview PASS',flush=True)
                fallback(browser,url)
                print(command[0], 'unavailable base map PASS',flush=True)
            finally:
                process.terminate()
                process.wait()
        browser.close()
