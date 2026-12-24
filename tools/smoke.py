"""Smoke test for the whole stack, in a phone-size browser with a fake backend (no real data is touched).
   pip install playwright && playwright install chromium; npm pack @supabase/supabase-js@2.45.4 && tar xzf supabase-supabase-js-2.45.4.tgz
   python3 tools/smoke.py [path to supabase.js]   (default: ./package/dist/umd/supabase.js)"""
import asyncio, json, datetime, time, re, sys
import pathlib, os, subprocess, tempfile
REPO=pathlib.Path(__file__).resolve().parent.parent
UMD=sys.argv[1] if len(sys.argv)>1 else "package/dist/umd/supabase.js"
S=tempfile.mkdtemp()+"/"
srv=tempfile.mkdtemp(); os.symlink(REPO,srv+"/taskboards")
WEB=subprocess.Popen([sys.executable,"-m","http.server","8124","--bind","127.0.0.1"],cwd=srv,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
from playwright.async_api import async_playwright
U="http://127.0.0.1:8124/"
D=datetime.date.today(); T=D.isoformat(); d=lambda n:(D-datetime.timedelta(days=n)).isoformat()
umd=open(UMD).read()
esm=umd.replace('var supabase;','',1)
esm="const self=globalThis;"+umd+";const s=globalThis.supabase||supabase;export const createClient=s.createClient;"
user={"id":"00000000-0000-4000-8000-000000000001","aud":"authenticated","role":"authenticated","email":"demo@example.com","app_metadata":{},"user_metadata":{},"created_at":"2026-01-01T00:00:00Z"}
sess={"access_token":"a.b.c","refresh_token":"r","expires_in":360000,"expires_at":int(time.time())+360000,"token_type":"bearer","user":user}
E=lambda i,m,n,g,k,p,f,c,h:{"id":i,"user_id":user["id"],"day":T,"meal":m,"name":n,"grams":g,"kcal":k,"protein":p,"fat":f,"carbs":c,"created_at":f"{T}T{h}:00Z","food_id":None}
data={"kaloria_settings":[{"user_id":user["id"],"kcal_limit":2100,"protein_g":140,"fat_g":70,"carbs_g":220,"activity_pct":60,"steps_goal":9000,"active_goal":650,"goal_kg":None,"shortcut_name":"Activity","fast_target":16}],
"kaloria_entries":[E(1,"breakfast","Омлет с сыром",220,390,27,29,4,"06:40"),E(2,"breakfast","Кофе с молоком",250,70,4,3,6,"06:45"),E(3,"lunch","Курица с рисом",380,560,46,13,62,"10:50")],
"kaloria_activity":[{"day":T,"active_kcal":410,"steps":6200,"source":"apple_health","updated_at":T+"T10:00:00Z"}],
"kaloria_weights":[{"day":d(1),"kg":80}],
"kaloria_metrics":[{"day":T,"key":k,"value":v,"src":"whoop"} for k,v in dict(recovery_pct=68,sleep_h=7.2,sleep_need_h=8,hrv=52,rhr=55,strain=9.4,steps=6200).items()],
"people":[{"id":"p1","name":"Анна","created_at":"2026-01-01"},{"id":"p2","name":"Пётр","created_at":"2026-01-02"}],
"events":[{"id":"e1","who":"p1","members":["p1"],"title":"Врач","from_date":T,"to_date":T,"at_time":"15:30:00","confirmed":True,"created_at":T+"T00:00:00Z"},{"id":"e2","who":"p2","members":["p2"],"title":"Поездка","from_date":d(-4),"to_date":d(-6),"at_time":None,"confirmed":True,"created_at":T+"T00:00:00Z"}]}
async def h(r):
  u=r.request.url; H={"access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"*"}
  if r.request.method=="OPTIONS": return await r.fulfill(status=200,headers=H)
  if "jsdelivr" in u:
    if "kaloria" not in (r.request.frame.url or "") : return await r.abort()
    if "supabase" in u: return await r.fulfill(status=200,headers=H,content_type="text/javascript",body=esm if "+esm" in u else umd)
    return await r.abort()
  if "/auth/" in u: return await r.fulfill(status=200,headers=H,json=user if "/user" in u else sess)
  m=re.search(r"/rest/v1/(rpc/)?(\w+)",u)
  if not m: return await r.fulfill(status=200,headers=H,json=[])
  if m.group(1): return await r.fulfill(status=200,headers=H,json=10.5 if "strain" in m.group(2) else None)
  rows=data.get(m.group(2),[])
  dm=re.search(r"day=eq\.([\d-]+)",u)
  if dm: rows=[x for x in rows if x.get("day")==dm.group(1)]
  if "pgrst.object" in (r.request.headers.get("accept") or ""):
    return await r.fulfill(status=200,headers=H,json=rows[0]) if rows else await r.fulfill(status=406,headers=H,json={"code":"PGRST116","details":"The result contains 0 rows","message":"x"})
  await r.fulfill(status=200,headers=H,json=rows)
B="http://127.0.0.1:8124/taskboards/"
wk=[{"id":"t1","title":"Отчёт для партнёра","due":T,"done":False,"checklist":[{"id":"c1","text":"а","done":True},{"id":"c2","text":"б","done":False}]},{"id":"t2","title":"Счёт","due":d(2),"done":False,"checklist":[]},{"id":"t3","title":"Идея","bl":True,"checklist":[]},{"id":"t4","title":"Созвон","due":d(-1),"done":False,"checklist":[]}]
data["task_boards"]=[{"user_id":user["id"],"updated_at":T+"T09:00:00+00:00","data":{"v":1,"boards":[{"id":"b1","title":"Рабочая","icon":"work","color":"blue","type":"tasks","tasks":wk},{"id":"b2","title":"Магазин","icon":"cart","color":"green","type":"list","cats":["Еда"],"items":[{"id":"i1","text":"Молоко","cat":"Еда","qty":"2 л","done":False}]}]}}]
data["bm_sections"]=[{"id":"s1","name":"Рабочее","icon":"work","pos":0}];data["bm_links"]=[{"id":"l1","section_id":"s1","title":"CLARITY","url":"https://clarity.cx","pos":0}]
data["editorix_items"]=[{"id":"e1","data":{"fmt":"video","date":T,"status":"drafting","title":"Reel 1","hook":"","plats":["linkedin"],"check":[{"t":"Script approved","d":True},{"t":"Recorded","d":False}]},"updated_at":T+"T00:00:00Z"}]
data["kaloria_metrics"]+=[{"day":d(i),"key":k,"value":v,"src":"whoop"} for i in range(1,9) for k,v in dict(recovery_pct=60+i,sleep_h=7,sleep_need_h=8,hrv=50+i,rhr=55,strain=9).items()]
old=h
PATHS={"myday":"myday/","boards":"","kaloria":"kaloria/","calendar":"calendar/","editorix":"editorix/","bookmarks":"bookmarks/","lines":"lines/"}
async def ctx(b,lang,desk=False,login=True,sw="block",base=B):
  c=await b.new_context(viewport={"width":1280,"height":820} if desk else {"width":390,"height":844},device_scale_factor=1,is_mobile=not desk,has_touch=not desk,service_workers=sw,timezone_id="Europe/Riga")
  async def hh(r):
    if "jsdelivr" in r.request.url and "supabase" in r.request.url: return await r.fulfill(status=200,headers={"access-control-allow-origin":"*"},content_type="text/javascript",body=esm if "+esm" in r.request.url else umd)
    if "realtime" in r.request.url: return await r.abort()
    if r.request.resource_type=="font" or "googleapis" in r.request.url or "favicons" in r.request.url: return await r.abort()
    if r.request.method in("POST","PATCH") and "/rest/v1/rpc" not in r.request.url and "/rest/" in r.request.url: writes.append((r.request.method,r.request.url[-90:]))
    await old(r)
  await c.route(re.compile(r"jsdelivr|supabase\.co|openfoodfacts|google"),hh)
  s="try{if(!localStorage.getItem('jk.lang'))localStorage.setItem('jk.lang','%s');"%lang
  if login: s+="if(!sessionStorage.x)localStorage.setItem('sb-rdpuoqqkeyeonumkzxru-auth-token',%s);sessionStorage.x=1;"%json.dumps(json.dumps(sess))
  await c.add_init_script(s+"}catch(e){}")
  return c
writes=[]
LEFT="""(ru)=>{const re=ru?/[A-Za-z]{3,}/:/[А-Яа-яЁё]{2,}/;const out=new Set();const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const p=n.parentElement;if(!p||/SCRIPT|STYLE/.test(p.nodeName))continue;const t=n.nodeValue.trim();if(t&&re.test(t))out.add(t.slice(0,90))}document.querySelectorAll('[aria-label],[placeholder],[title]').forEach(e=>['aria-label','placeholder','title'].forEach(a=>{const t=e.getAttribute(a);if(t&&re.test(t))out.add('@'+t.slice(0,90))}));return [...out]}"""
def watch(g,n):
  g.on("pageerror",lambda e:print("  !!",n,"PAGEERROR",str(e)[:300]))
  g.on("console",lambda m:print("  !",n,m.text[:220]) if m.type=="error" and not re.search("ERR_FAILED|406|WebSocket|realtime",m.text) else None)
FAILED=[]
def ok(c,m):
  print(("ok   " if c else "FAIL ")+m)
  if not c: FAILED.append(m)
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=os.environ.get("CHROME") or None,args=["--no-sandbox"])
    c=await ctx(b,"ru"); g=await c.new_page(); watch(g,"flow")
    await g.goto(B+"myday/"); await g.wait_for_timeout(1200)
    ok(await g.locator("main.launch [data-launch]").count()==7,"cold start: list of all apps"); await g.screenshot(path=S+"launch.png"); await g.locator("[data-launch=myday]").click(); await g.wait_for_timeout(300); ok(await g.locator("#pg0").count()==1 and await g.locator("main.launch").count()==0,"My Day opens from the list")
    fab=g.locator("#jk-host .fab"); await fab.click(); await g.wait_for_timeout(300)
    await g.screenshot(path=S+"panel.png")
    ok(await g.locator("#jk-host .panel .app").count()==8,"panel: 7 apps + settings")
    await g.locator("#jk-host .app",has_text="Kaloria").click(); await g.wait_for_url("**/kaloria/"); await g.wait_for_timeout(1200)
    ok(await g.locator(".tabbar").count()==1,"kaloria signed in without a second login")
    await g.locator(".tabbar button").nth(1).click(); await g.wait_for_timeout(500); await g.screenshot(path=S+"k-sport.png")
    for i in(2,3,4): await g.locator(".tabbar button").nth(i).click(); await g.wait_for_timeout(500); await g.screenshot(path=S+f"k-{i}.png")
    bx=await fab.bounding_box(); await g.mouse.move(bx["x"]+20,bx["y"]+20); await g.mouse.down(); await g.wait_for_timeout(600); await g.mouse.up(); await g.wait_for_url("**/myday/"); ok(True,"hold returns to the previous app"); await g.wait_for_timeout(900)
    await g.locator(".qai").focus(); await g.wait_for_timeout(300); ok(await g.evaluate("document.querySelector('#jk-host').classList.contains('off')"),"button hides while typing")
    await g.locator(".qai").fill("Купить чай"); writes.clear(); await g.keyboard.press("Enter"); await g.wait_for_timeout(500); ok(any("task_inbox" in w[1] for w in writes),"quick add writes to task_inbox")
    await g.locator("[data-pchk=water]").first.click(); await g.wait_for_timeout(800); ok(any("myday_days" in w[1] for w in writes),"routine tick saved")
    await fab.click(); await g.locator("#jk-host [data-set]").click(); await g.wait_for_timeout(200); await g.screenshot(path=S+"settings.png")
    await g.locator("#jk-host [data-lang=en]").click(); await g.wait_for_timeout(1500); ok("Morning" in await g.inner_text("body"),"language switches to English")
    await g.goto(B+"calendar/"); await g.wait_for_timeout(1500); ok("Calendar" in await g.inner_text("body"),"language is shared"); ok(await g.evaluate("localStorage['jk.owner']")=="1","owner sees all apps in the calendar")
    await g.locator("#addEv").click(); await g.wait_for_timeout(500); await g.screenshot(path=S+"cal-ev.png"); await g.keyboard.press("Escape")
    # bookmarks
    await g.goto(B+"bookmarks/"); await g.wait_for_timeout(1200); writes.clear()
    await g.locator("[data-bmadd]").first.click(); await g.wait_for_timeout(500); await g.fill("#bmu","example.org"); await g.screenshot(path=S+"bm-add.png"); await g.locator("#bmform .bmsave").click(); await g.wait_for_timeout(500); ok("example.org" in await g.inner_text("#pg4") and any("bm_links" in w[1] for w in writes),"bookmark added")
    await g.fill("#bmq","clar"); ok(await g.evaluate("document.activeElement.id")=="bmq","search keeps focus")
    await g.fill("#bmq",""); await g.locator("[data-bmopen=s1] .bmh").click(); await g.wait_for_timeout(200); ok(await g.locator(".bmrow").count()==2,"section opens")
    # boards
    await g.goto(B); await g.wait_for_timeout(1800); ok("Рабочая" in await g.inner_text("#boards"),"boards load from the cloud on a new device"); ok(not any(w[0]=="PATCH" for w in writes),"no cloud overwrite on a new device")
    await g.locator("#addBoard").click(); await g.wait_for_timeout(500); await g.screenshot(path=S+"b-quick.png"); await g.keyboard.press("Escape"); await g.wait_for_timeout(400)
    await g.locator("text=Отчёт для партнёра").first.click(); await g.wait_for_timeout(600); await g.screenshot(path=S+"b-task.png")
    # editorix
    await g.goto(B+"editorix/"); await g.wait_for_timeout(1500)
    await g.locator(".tabbar a").nth(1).click(); await g.wait_for_timeout(300); await g.screenshot(path=S+"e-1.png")
    await g.locator(".card:visible").first.click(); await g.wait_for_timeout(500); await g.screenshot(path=S+"e-2.png"); ok(await g.locator("text=Telepr").count()==0,"no teleprompter in Editorix")
    # sign out
    await g.goto(B+"myday/"); await g.wait_for_timeout(900); await fab.click(); await g.locator("#jk-host [data-set]").click(); o=g.locator("#jk-host [data-out]"); await o.click(); await o.click(); await g.wait_for_timeout(1500)
    ok(await g.locator("main.login").count()==1 and not await g.evaluate("!!localStorage['sb-rdpuoqqkeyeonumkzxru-auth-token']"),"sign out works for all"); ok(not await fab.is_visible(),"no button over the login"); await g.screenshot(path=S+"login.png")
    await c.close()
    # family member: no other apps
    keep=data["kaloria_settings"],data["task_boards"]; data["kaloria_settings"]=[];data["task_boards"]=[]
    c=await ctx(b,"ru"); g=await c.new_page(); watch(g,"family"); await g.goto(B+"calendar/"); await g.wait_for_timeout(1500); await g.locator("#jk-host .fab").click(); ok(await g.locator("#jk-host .panel a.app").count()==1,"family member sees only the calendar"); await c.close()
    data["kaloria_settings"],data["task_boards"]=keep
    # calendar login writes the shared session
    c=await ctx(b,"ru",login=False); g=await c.new_page(); watch(g,"callogin"); await g.goto(B+"calendar/"); await g.fill("#l_mail","a@b.c"); await g.fill("#l_pass","x"); await g.locator("#l_go").click(); await g.wait_for_timeout(1200); await g.goto(B+"kaloria/"); await g.wait_for_timeout(1200); ok(await g.locator(".tabbar").count()==1,"sign-in from the calendar works in Kaloria"); await c.close()
    # offline with the service worker
    c=await b.new_context(viewport={"width":390,"height":844}); g=await c.new_page(); await g.goto(B+"lines/"); await g.evaluate("navigator.serviceWorker.ready.then(()=>1)"); await g.wait_for_timeout(2500)
    print("  caches",await g.evaluate("caches.keys()"),await g.evaluate("caches.keys().then(k=>caches.open(k[0])).then(c=>c.keys()).then(k=>k.length)"))
    await c.set_offline(True)
    for n,u in PATHS.items():
      r=await g.goto(B+u,wait_until="domcontentloaded"); await g.wait_for_timeout(300); ok(await g.evaluate("document.title")!="" and await g.evaluate("!!window.JK"),"offline: "+n)
    await b.close()
try: asyncio.run(main())
finally: WEB.terminate(); print('screenshots:',S); sys.exit(1 if FAILED else 0)
