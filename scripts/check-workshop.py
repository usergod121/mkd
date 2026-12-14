"""Run against the Vite dev server. Uses a fresh context per device."""
from pathlib import Path
from playwright.sync_api import sync_playwright

URL = 'http://127.0.0.1:5173/#/workshop'
output = Path("dist/qa")
output.mkdir(exist_ok=True, parents=True)
key = "macondo.gold.v1"

def get(page):
    return page.evaluate("key=>JSON.parse(localStorage.getItem(key))", key)

def phase(page, step):
    page.wait_for_selector(f'.goldshop[data-phase="{step}"]')
    page.wait_for_function("([key,step])=>JSON.parse(localStorage.getItem(key))?.phase===step",arg=[key,step])

def run(b, mobile, reduce):
    errors = []
    context = b.new_context(locale='zh-CN',has_touch=mobile,is_mobile=mobile,
        viewport=dict(width=390,height=844) if mobile else dict(width=1366,height=768),
        reduced_motion='reduce' if reduce else 'no-preference')
    page = context.new_page()
    page.set_default_timeout(6500)
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto(URL,wait_until='networkidle')
    page.wait_for_selector('.goldshop')
    page.wait_for_timeout(800)
    tag = 'mobile' if mobile else 'desktop'
    def photo(n):
        if not reduce: page.screenshot(path=output/f'{tag}-{n}.jpg',quality=94)
    photo('forge')
    def click(label):
        button = page.get_by_role('button',name=label,exact=True)
        if mobile: button.tap()
        else: button.click()
    canvas = page.locator('.anvil canvas')
    box = canvas.bounding_box()
    def pos(x,y):
        return (box['x']+box['width']*x/800,box['y']+box['height']*y/360)
    def tap(x,y):
        if mobile: page.touchscreen.tap(*pos(x,y))
        else: page.mouse.click(*pos(x,y))
    tap(40,10)
    assert not get(page)
    page.locator('.furnace input').press('End')
    click('细')
    for i in range(7):
        if reduce: canvas.press('Enter')
        else: tap(300+i*27,175)
        if not i:
            assert '十七' in page.locator('.instructions').inner_text()
            page.wait_for_timeout(550)
            photo('mark')
    phase(page,'tail')
    assert len(get(page)['hits'])==7
    assert page.locator('.goldcontrols .goldaction').is_disabled()
    if mobile: tap(707,150)
    elif reduce:
        for i in range(10): canvas.press('ArrowRight')
    else:
        page.mouse.move(*pos(564,180))
        page.mouse.down()
        page.mouse.move(*pos(708,160),steps=12)
        page.mouse.up()
    click('定尾')
    phase(page,'eye')
    assert get(page)['tail']['x']>620
    tap(200,155)
    click('嵌好金珠')
    phase(page,'carve')
    page.locator('.carving').fill('又是星期一')
    page.wait_for_timeout(150)
    page.reload(wait_until='networkidle')
    phase(page,'carve')
    assert page.locator('.carving').input_value()=='又是星期一'
    other=context.new_page()
    other.goto(URL,wait_until='networkidle')
    phase(other,'carve')
    click('收锤')
    phase(page,'done')
    phase(other,'done')
    assert get(other)['count']==1
    other.close()
    photo('fish')
    click('看刻字')
    assert page.locator('.inspected').inner_text()=='又是星期一'
    click('收起')
    click('把鱼熔掉')
    page.keyboard.press('Escape')
    assert not page.locator('dialog[open]').count()
    phase(page,'done')
    page.reload(wait_until='networkidle')
    phase(page,'done')
    assert not page.locator('.furnace').count()
    click('把鱼熔掉')
    click('确认回炉')
    if not reduce:
        phase(page,'melt')
        page.wait_for_timeout(1550)
        photo('melt')
        page.reload()
    phase(page,'forge')
    assert get(page)['count']==1 and not get(page)['text']
    for i in range(7): click('落锤')
    phase(page,'tail')
    for label in ['拉长','定尾','放在正中','嵌好金珠','收锤']:click(label)
    phase(page,'done')
    assert get(page)['count']==2
    page.evaluate("""key=>{let w=JSON.parse(localStorage[key]); w.day='2000-1-1';localStorage[key]=JSON.stringify(w)}""",key)
    page.reload()
    phase(page,'done')
    page.wait_for_function('key=>JSON.parse(localStorage[key]).count===0',arg=key)
    assert not errors,errors
    context.close()
    print('PASS',tag,'reduced' if reduce else 'motion',flush=True)

with sync_playwright() as p:
    b=p.chromium.launch()
    for mobile,reduce in [(False,False),(True,False),(False,True)]:
        run(b,mobile,reduce)
    b.close()
