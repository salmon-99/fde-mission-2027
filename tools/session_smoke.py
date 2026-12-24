"""Run from repo root with Playwright Chromium. All backend traffic is mocked."""
import os, re
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

fixture = """
window.FDE_SUPABASE={url:"https://example.supabase.co",publishableKey:"fixture-only-key"};
window.posts=0;
const session={user:{email:'fixture@example.test',id:'test'}};
window.db={
 auth:{
  getSession:async()=>({data:{session}}),
  onAuthStateChange:cb=>{window.change=cb},
  signOut:async()=>({error:{message:'Offline'}}),
  mfa:{getAuthenticatorAssuranceLevel:async()=>({data:{currentLevel:'aal1',nextLevel:'aal1'}})}
 },
 rpc:async name=>{
  if(name==='get_my_account_access')return {data:{is_enabled:true,is_admin:location.pathname.endsWith('admin.html')}};
  if(name==='fde_session_ready')return {data:true};
  if(name==='launch_need_mfa')return {data:false};
  if(name==='admin_save_announcement'){await new Promise(r=>setTimeout(r,20));window.posts++}
  return {data:[]}
 }
};
"""

def serve(route):
    path=urlparse(route.request.url).path.lstrip('/')
    if not path: return route.fulfill(content_type='text/html',body='Signed out')
    if path in ('index.html','admin.html'):
        html=re.sub(r'<script\b[^>]*>.*?</script>', '',Path(path).read_text(),flags=re.S|re.I)
        module='auth-gate' if path=='index.html' else 'admin-dashboard'
        return route.fulfill(content_type='text/html',body=html+f'<script>{fixture}</script><script type="module" src="assets/{module}.js"></script>')
    if path in ('assets/auth-gate.js','assets/admin-dashboard.js'):
        return route.fulfill(path=path,content_type='text/javascript')
    return route.fulfill(content_type='text/javascript',body='export const createClient=()=>window.db, startUserActivityTracking=()=>{}, strength=()=>{}')

with sync_playwright() as engine:
    browser=engine.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    page=browser.new_page()
    page.set_default_timeout(3500)
    page.route('**/*',serve)
    page.goto('https://fixture.test/index.html')
    for i in range(2):
        print('Student gate',page.locator('#fde-auth-gate').inner_text()[:130])
        assert page.locator('#fde-auth-identity').count()==1
        assert not page.locator('#fde-admin-dashboard-link').count()
        if i==0: page.reload()
    page.evaluate("change('SIGNED_OUT')")
    assert not page.locator('#fde-auth-identity').count()
    page.goto('https://fixture.test/admin.html')
    page.locator('#announcement-title').fill('Test')
    page.locator('#announcement-body').fill('Test body')
    page.locator('#announcement-form button[type=submit]').click()
    page.wait_for_function('posts===1')
    print('Announcement result',page.locator('#announcement-error').inner_text()[:140])
    assert not page.locator('#announcement-title').input_value()
    page.locator('#admin-signout').click()
    assert page.url.endswith('admin.html')
    assert page.locator('#admin-signout').is_enabled()
    page.evaluate("change('SIGNED_OUT')")
    page.wait_for_url('https://fixture.test/')
    browser.close()
    print('Session smoke passed')
