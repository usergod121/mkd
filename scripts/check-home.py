from playwright.sync_api import sync_playwright
from pathlib import Path
root=Path("Yellow-Afternoon-PRD")
with sync_playwright() as p:
 b=p.chromium.launch()
 errors=[]
 def open_page(mobile=False,no_gl=False):
  page=b.new_page(viewport={"width":390 if mobile else 1366,"height":844 if mobile else 768},locale='zh-CN',is_mobile=mobile,has_touch=mobile)
  page.on("pageerror",lambda e:errors.append(e))
  page.add_init_script("""window.draws=0;window.ripples=0;window.density=0;
    window.matrices={};window.frames=0;window.cloth=0;window.brush=[];window.tower=0;window.batches=[];
    const ctx=CanvasRenderingContext2D.prototype;
    const gradient=ctx.createRadialGradient;
    ctx.createRadialGradient=function(...args){if(this.canvas.className==='air' && this.globalCompositeOperation==='screen')tower++;return gradient.apply(this,args)};
    const put=ctx.putImageData;
    ctx.putImageData=function(im,...args){if(im.width===172){density++;window.haze=im.data.slice()}return put.call(this,im,...args)};
    const gl=WebGLRenderingContext.prototype;
    const names=new WeakMap(), get=gl.getUniformLocation;
    gl.getUniformLocation=function(program,key){const u=get.call(this,program,key);if(u)names.set(u,key);return u};
    const camera={};
    for(const setter of ['uniform1f','uniform2f','uniform3fv','uniform4fv']){
      const fn=gl[setter];
      gl[setter]=function(u,value,...args){
        const k=names.get(u);
        if(k==='waves[0]'){if(value[3]>0)ripples++;frames++;batches.length=0}
        if(k==='pull')cloth=value;
        if(k==='brush')brush=Array.from(value);
        if(['eye','right','forward','film'].includes(k))camera[k]=Array.from(value);
        if(k==='setID'){matrices[value]={...camera};batches.push(value)}
        return fn.call(this,u,value,...args);
      };
    }
    const old=gl.drawArrays;
    gl.drawArrays=function(...args){draws++;return old.apply(this,args)}""")
  if no_gl:page.add_init_script("""const get=HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext=function(type,...args){return type=='webgl'?null:get.apply(this,[type,...args])}""")
  page.goto("http://127.0.0.1:5173/",wait_until='networkidle')
  if not no_gl:page.wait_for_selector(".stage.spatial",timeout=12000)
  page.wait_for_timeout(1460)
  return page
 def check(page,i):
  assert page.locator('main:not(.leaving)').get_attribute('class')=='chapter ch'+str(i)
  assert page.locator('.track button').nth(i).get_attribute('aria-current')=='step'
 def done(page):
  page.wait_for_selector('.stage:not(.moving)',timeout=8600)
  page.wait_for_timeout(390)
 def idle(page):
  page.wait_for_timeout(1550)
  a=page.evaluate("draws")
  f=page.evaluate("frames")
  page.wait_for_timeout(370)
  refreshes=page.evaluate("frames")-f
  if page.locator('.ch2').count():assert refreshes==0,refreshes
  else:assert 0<refreshes<=11,refreshes
  return a
 def spread(page,points):
  def screen():
   return page.evaluate("""points=>points.map(([id,a,b,d])=>{
      const {eye,right,forward,film}=matrices[id];
      const vec=[a,b,d].map((q,j)=>q-eye[j]);
      const dot=v=>vec.reduce((sum,q,j)=>sum+v[j]*q,0);
      return innerWidth*(film[2]+film[0]*dot(right)/dot(forward));
   })""",points)
  page.mouse.move(7,384)
  page.wait_for_timeout(1140)
  a=screen()
  page.mouse.move(1359,384)
  page.wait_for_timeout(1420)
  b=screen()
  page.mouse.move(680,384)
  page.wait_for_timeout(1250)
  return [round(abs(x-y),2) for x,y in zip(a,b)]
 page=open_page()
 assert idle(page)>0
 page.screenshot(path=root/'town-preview.jpg',quality=92)
 page.mouse.move(1014,339)
 page.wait_for_function("tower>0",timeout=2400)
 check(page,0)
 page.mouse.move(914,567)
 page.wait_for_timeout(400)
 page.mouse.click(914,567)
 page.wait_for_timeout(270)
 print('weather counts',page.evaluate('[ripples,density]'),flush=True)
 assert page.evaluate("ripples>0&&density>5")
 check(page,0)
 old=page.evaluate("draws")
 page.mouse.move(1230,501)
 assert idle(page)>old
 page.mouse.click(180,306)
 page.wait_for_timeout(420)
 check(page,0)
 page.locator(".butterfly").hover()
 page.wait_for_timeout(610)
 check(page,0)
 page.locator(".butterfly").click()
 page.wait_for_timeout(780)
 assert page.locator(".moving").count()
 page.keyboard.press("ArrowUp")
 done(page)
 check(page,0)
 page.mouse.click(680,380)
 page.wait_for_timeout(1100)
 for _ in range(4):page.mouse.wheel(0,105)
 page.wait_for_timeout(1580)
 page.screenshot(path=root/'veranda-preview.jpg',quality=90)
 done(page)
 check(page,1)
 assert page.evaluate('!batches.includes(3)')
 trunk,arch=spread(page,[[1,-1.25,0,1.82],[1,0,0,6]])
 print('tree and arch travel (px)',trunk,arch,flush=True)
 assert 58<trunk<69 and arch<10
 page.screenshot(path=root/'street-preview.jpg',quality=91)
 page.mouse.move(294,204)
 page.mouse.move(362,216,steps=6)
 page.wait_for_function("brush[2]>.4",timeout=2000)
 check(page,1)
 page.mouse.move(680,384)
 page.wait_for_timeout(1050)
 page.mouse.click(1094,499)
 page.wait_for_timeout(2140)
 assert page.locator(".stage.moving").count()
 page.mouse.move(428,322)
 page.mouse.down()
 page.wait_for_selector('.stage.held',timeout=950)
 page.mouse.move(615,365)
 page.wait_for_timeout(2940)
 assert page.locator(".stage.moving.held").count()
 assert not page.locator('main h1 span').is_visible()
 page.mouse.up()
 page.mouse.move(680,384)
 page.screenshot(path=root/'arch-preview.jpg',quality=90)
 done(page)
 check(page,2)
 assert page.evaluate('batches.includes(5)') # Real mail slots through the open window.
 window,street=spread(page,[[3,-.82,0,3.15],[4,0,0,5]])
 print('window and distant street travel (px)',window,street,flush=True)
 assert street<5 and window<15 and street<window
 idle(page)
 page.screenshot(path=root/'forge-preview.jpg',quality=92)
 page.mouse.move(436,352)
 page.wait_for_selector(".stage.crossable")
 page.mouse.click(436,352)
 page.wait_for_timeout(260)
 assert not page.locator(".room").count()
 page.mouse.click(740,650)
 page.wait_for_timeout(350)
 assert not page.locator(".room").count()
 page.mouse.move(929,463)
 page.wait_for_function("brush[2]>.72",timeout=2000)
 page.mouse.click(929,463)
 page.wait_for_selector('.goldshop[data-phase=forge]',timeout=2500)
 page.locator(".anvil canvas").click()
 assert '十七' in page.locator('.instructions').inner_text()
 page.wait_for_timeout(1240)
 page.screenshot(path=root/'fish-mark-preview.jpg',quality=92)
 page.keyboard.press("Escape")
 page.wait_for_timeout(300)
 check(page,2)
 page.mouse.click(1185,175)
 page.wait_for_timeout(925)
 page.screenshot(path=root/'window-preview.jpg',quality=91)
 page.wait_for_timeout(835)
 page.screenshot(path=root/'alley-preview.jpg',quality=91)
 done(page)
 check(page,3)
 page.mouse.move(690,365)
 page.wait_for_timeout(850)
 page.screenshot(path=root/'post-preview.jpg',quality=91)
 page.mouse.move(798,653)
 page.wait_for_function("brush[2]>.74",timeout=2000)
 page.mouse.click(1036,620)
 page.wait_for_timeout(390)
 assert not page.locator(".room").count()
 page.mouse.click(798,653)
 page.wait_for_selector('.mail:not(.revealed)',timeout=2500)
 page.keyboard.press("Escape")
 page.wait_for_timeout(400)
 check(page,3)
 page.mouse.click(910,210)
 page.wait_for_timeout(540)
 assert page.evaluate('cloth>.45')
 check(page,3)
 page.keyboard.press('ArrowRight')
 page.wait_for_timeout(430)
 page.keyboard.press('ArrowLeft')
 page.wait_for_timeout(100)
 page.locator("nav button").nth(1).click()
 page.locator(".hotspot").click()
 assert '他敲两下' in page.locator(".letter").inner_text()
 page.wait_for_timeout(1240)
 page.screenshot(path=root/'open-letter-preview.jpg',quality=92)
 page.go_back()
 page.wait_for_timeout(410)
 check(page,3)
 page.keyboard.press("ArrowRight")
 done(page)
 check(page,4)
 page.mouse.move(1016,344)
 page.wait_for_function("brush[3]>.45",timeout=2300)
 page.screenshot(path=root/'epilogue-preview.jpg',quality=91)
 page.locator('.cue').click()
 page.wait_for_timeout(440)
 check(page,0)
 print('Desktop hover, pan, idle, reversal, wheel, both rooms, reset passed',flush=True)
 page.evaluate('''() => {window.loss=document.querySelector(".lens").getContext("webgl").getExtension("WEBGL_lose_context");loss.loseContext()}''')
 page.wait_for_selector('.stage:not(.spatial)')
 page.keyboard.press('ArrowRight')
 check(page,1)
 page.wait_for_timeout(500)
 assert page.locator('.plate1 img').is_visible()
 page.evaluate('loss.restoreContext()')
 page.wait_for_selector('.spatial',timeout=3000)
 page.emulate_media(reduced_motion='reduce')
 page.wait_for_timeout(200)
 page.keyboard.press('End')
 page.wait_for_timeout(270)
 check(page,4)
 assert page.locator('.plate4 img').is_visible() and not page.locator('.spatial').count()
 page.locator('nav button').nth(1).click()
 page.locator('.hotspot').click()
 assert page.locator('.letter').evaluate("e=>getComputedStyle(e).animationName")=='none'
 page.close()
 print('Context loss, recovery, reduced motion passed',flush=True)
 page=open_page(mobile=True)
 page.screenshot(path=root/'mobile-preview.jpg',quality=91)
 cdp=page.context.new_cdp_session(page)
 def drag(points):
  for i,(x,y) in enumerate(points):
   cdp.send('Input.dispatchTouchEvent',{'type':'touchMove' if i else 'touchStart','touchPoints':[{'x':x,'y':y}]})
   page.wait_for_timeout(65)
  cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
 old=idle(page)
 drag([(310,288),(280,285),(210,290),(88,290)])
 assert idle(page)>old
 check(page,0)
 drag([(308,600),(308,552),(310,348),(315,215)])
 done(page)
 check(page,1)
 page.touchscreen.tap(115,133)
 page.wait_for_function("brush[2]>.36",timeout=2100)
 check(page,1)
 page.locator('.butterfly').tap()
 done(page)
 check(page,2)
 page.touchscreen.tap(38,241)
 page.wait_for_timeout(290)
 assert not page.locator(".room").count()
 page.touchscreen.tap(293,316)
 page.wait_for_selector('.goldshop[data-phase=forge]',timeout=2300)
 page.locator('.anvil canvas').tap()
 assert '十七' in page.locator('.instructions').inner_text()
 page.locator('.benchbar button').first.tap()
 page.wait_for_timeout(460)
 check(page,2)
 page.keyboard.press('ArrowDown')
 done(page)
 page.touchscreen.tap(171,396)
 page.wait_for_selector('.mail:not(.revealed)',timeout=2300)
 page.locator('.hotspot').tap()
 assert '他敲两下' in page.locator('.letter').inner_text()
 page.close()
 page=open_page(no_gl=True)
 page.keyboard.press('ArrowRight')
 page.wait_for_timeout(570)
 check(page,1)
 assert page.locator('.plate1 img').is_visible()
 assert not errors,errors
 print('Touch drag, swipe, tap and WebGL unavailable passed',flush=True)
 b.close()
