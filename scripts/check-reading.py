"""Run against the local Vite server, alongside check-home.py."""
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path("Yellow-Afternoon-PRD")
with sync_playwright() as p:
    b = p.chromium.launch()
    errors = []
    for mobile, calm in [(False,False), (True,False), (True,True)]:
        page = b.new_page(
            viewport=dict(width=390,height=844) if mobile else dict(width=1366,height=768),
            is_mobile=mobile, has_touch=mobile, locale="zh-CN",
            reduced_motion="reduce" if calm else "no-preference")
        page.set_default_timeout(6500)
        page.on("pageerror", lambda error: errors.append(error))
        page.goto("http://127.0.0.1:5173/",wait_until="networkidle")
        player = page.locator("audio")
        listen = page.locator(".listen")
        menu = page.locator(".directory")
        assert player.evaluate("a=>a.paused && !a.currentTime")
        assert page.locator(".steps,.timeline").count()==0
        if mobile:
            assert not page.locator(".track").is_visible()
            menu.tap()
            page.wait_for_timeout(450)
            if not calm:
                page.screenshot(path=root/"directory-preview.jpg", quality=90)
            page.keyboard.press("Escape")
            page.wait_for_selector(".track",state="hidden")
            menu.tap()
            page.touchscreen.tap(357,228)
            page.wait_for_selector(".track",state="hidden")
            menu.tap()
            page.locator(".track button").nth(3).tap()
            page.wait_for_selector(".track",state="hidden")
        else:
            page.locator(".track button").nth(0).focus()
            page.keyboard.press("Tab")
            assert page.locator(".track button").nth(1).evaluate("e=>e===document.activeElement")
        page.locator(".sound").click()
        listen.click()
        page.wait_for_function("document.querySelector('audio').currentTime>.42")
        page.wait_for_selector(".verse")
        assert "generaciones" in page.locator(".verse").inner_text()
        assert player.evaluate("a=>140<a.duration && a.duration<144")
        if calm:
            assert page.locator(".verse span").evaluate("e=>getComputedStyle(e).animationName")=="none"
        player.evaluate("a=>a.currentTime=16.8")
        page.wait_for_function("document.querySelector('.verse').textContent.includes('río')")
        page.wait_for_timeout(850)
        if not calm:
            page.screenshot(path=root/("reading-mobile-preview.jpg" if mobile else "reading-preview.jpg"),quality=90)
        player.evaluate("a=>a.currentTime=113")
        page.wait_for_function("document.querySelector('.verse small').textContent.includes('外婆')")
        page.locator(".sound").click()
        assert not player.evaluate("a=>a.paused")
        listen.click()
        assert player.evaluate("a=>a.paused")
        assert page.locator(".verse").is_visible()
        listen.click()
        page.keyboard.press("ArrowDown")
        page.wait_for_timeout(440)
        assert player.evaluate("a=>!a.paused && a.currentTime>4")
        page.locator("nav button").first.click()
        page.wait_for_function("document.querySelector('audio').paused")
        page.keyboard.press("Escape")
        listen.click()
        player.evaluate("a=>a.currentTime=a.duration-.3")
        page.wait_for_selector(".verse",state="detached")
        assert page.locator(".cue").is_visible()
        listen.click()
        page.wait_for_function("document.querySelector('audio').currentTime<3")
        page.evaluate("Object.defineProperty(document,'hidden',{value:true});document.dispatchEvent(new Event('visibilitychange'))")
        assert player.evaluate("a=>a.paused")
        print("reading OK",mobile,calm,flush=True)
        page.close()
    page = b.new_page()
    page.on("pageerror",lambda error:errors.append(error))
    page.set_default_timeout(6000)
    page.route("**/golpecitos-v12.mp3",lambda r:r.abort(),times=1)
    page.goto("http://127.0.0.1:5173/",wait_until="networkidle")
    page.locator(".listen").click()
    page.wait_for_selector("dialog[open]")
    assert page.locator("dialog [lang=es] div").count()==28
    page.locator("dialog button").first.click()
    page.wait_for_selector(".verse")
    assert not errors,errors
    print("transcript and retry OK")
    b.close()
