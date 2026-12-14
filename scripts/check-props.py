from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch()
 for mobile in [False,True]:
  p=b.new_page(viewport=dict(width=390,height=844) if mobile else dict(width=1366,height=768),locale='zh-CN',has_touch=mobile,is_mobile=mobile)
  errors=[]
  p.on('pageerror',lambda err:errors.append(err))
  p.add_init_script("""let proto=WebGLRenderingContext.prototype;let old=proto.uniform4fv,get=proto.getUniformLocation;const responses=new WeakSet;window.peaks=[0,0,0,0];
  proto.getUniformLocation=function(p,k){let u=get.call(this,p,k);if(k=='response'&&u)responses.add(u);return u}
  proto.uniform4fv=function(k,a){if(responses.has(k))peaks=peaks.map((x,i)=>Math.max(x,Math.abs(a[i])));return old.call(this,k,a)}""")
  p.set_default_timeout(10000)
  p.goto("http://127.0.0.1:5173/",wait_until="networkidle")
  p.wait_for_selector(".spatial")
  def go(i):
   if mobile:p.locator('.directory').tap()
   p.locator('.track button').nth(i).click()
   p.wait_for_selector('.stage:not(.moving)')
   p.wait_for_timeout(900)
  def tap(i,x,y):
   if mobile:p.touchscreen.tap(x,y)
   else:p.mouse.click(x,y)
   p.wait_for_timeout(375)
   p.screenshot(path='dist/prop'+str(mobile)+str(i)+'.jpg',quality=91)
   print(mobile,i,p.evaluate('peaks'),flush=True)
   assert p.locator('.room,.moving').count()==0
   p.wait_for_timeout(520)
  go(2)
  tap(0,169 if mobile else 740,424 if mobile else 650)
  go(3)
  tap(1,322 if mobile else 1036,375 if mobile else 620)
  if not mobile:
   tap(2,424,130)
   tap(3,473,543)
  assert min(p.evaluate('peaks')[:2 if mobile else 4])>.1
  assert not errors,errors
  p.close()
 b.close()
