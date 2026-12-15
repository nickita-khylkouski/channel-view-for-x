const {test}=require('node:test')
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const {JSDOM}=require('jsdom')
const src=name=>readFileSync(__dirname+'/../extension/'+name,'utf8')
const page=`<body style="background-color:rgb(0,0,0)">
<header><a data-testid="AppTabBar_Profile_Link" href="/user">Profile</a></header>
<main><div data-testid="primaryColumn"><div>
<div><div role="tablist"><button role="tab" aria-selected="true">For you</button><button role="tab">Following</button></div></div>
<div><div data-testid="tweetTextarea_0"></div></div>
<div><section role="region"><article data-testid="tweet">
<a href="/example/status/123"><time>9:21</time></a>
<div data-testid="User-Name"><span dir="auto">@example</span></div>
<div data-testid="tweetText">Test post</div>
<div><div role="group"><button data-testid="reply">12</button></div></div>
</article></section></div></div></div></main></body>`
async function setup(t,path='/home',prefs={}){
  const {window:w}=new JSDOM(page,{url:'https://x.com'+path,runScripts:'outside-only',pretendToBeVisual:true})
  t.after(async()=>{await set({enabled:false});w.close()})
  w.performance.getEntriesByType=()=>[]
  w.scrollTo=()=>{}
  const d=w.document,values={...prefs}
  let notify
  const set=async patch=>{
    const diff=Object.fromEntries(Object.entries(patch).map(([k,newValue])=>[k,{newValue}]))
    Object.assign(values,patch);notify(diff,'local')
  }
  w.chrome={storage:{local:{get:async defaults=>({...defaults,...values}),set},onChanged:{addListener:f=>notify=f}}}
  const tick=()=>new Promise(r=>w.requestAnimationFrame(()=>w.requestAnimationFrame(()=>r())))
  const root=()=>d.getElementById('channel-view-workspace')?.shadowRoot
  w.eval(src('updates.js')+'\n'+src('workspace.js')+'\n'+src('timeline.js'))
  await tick()
  return {w,d,values,set,root,tick}
}
test('manifest limits access to storage and x.com',()=>{
  const manifest=JSON.parse(src('manifest.json'))
  assert.deepEqual(manifest.permissions,['storage'])
  assert.deepEqual(manifest.content_scripts[0].matches,['https://x.com/*'])
  for(const file of manifest.content_scripts[0].js)new Function(src(file))
})
test('mount, switch tabs, recycled posts, clean off and on',async t=>{
  const {w,d,set,root,tick}=await setup(t)
  assert.equal(root().getElementById('title').textContent,'for-you')
  assert.ok(d.querySelector('[data-cv-dock]'))
  assert.equal(d.querySelectorAll('[data-cv-discussion]').length,1)
  const tabs=d.querySelectorAll('[role=tab]')
  tabs[1].onclick=()=>{tabs[0].setAttribute('aria-selected','false');tabs[1].setAttribute('aria-selected','true')}
  root().querySelector('#channels a:last-child').click();await tick()
  assert.equal(root().getElementById('title').textContent,'following')
  d.querySelector('article a').href='/second/status/555'
  d.querySelector('[data-testid=reply]').textContent='1'
  await tick()
  assert.equal(d.querySelector('[data-cv-discussion]').textContent,'1 reply')
  assert.equal(d.querySelector('[data-cv-discussion]').pathname,'/second/status/555')
  await set({enabled:false});await tick()
  assert.ok(!root());assert.ok(!d.body.outerHTML.includes('data-cv-'))
  await set({enabled:true});await tick()
  assert.equal(d.querySelectorAll('[data-cv-discussion]').length,1)
  w.history.pushState({},'','/settings/account')
  w.dispatchEvent(new w.Event('popstate'));await tick()
  assert.ok(!root())
})
test('search punctuation, filter identity, rename, star and unstar',async t=>{
  const {d,values,root,tick}=await setup(t,'/search?q=C%2B%2B%20%26%20R%26D%3F&f=live')
  const get=k=>root().getElementById(k)
  assert.equal(get('title').textContent,'C++ & R&D?')
  get('name').click();get('rename').value='Personal';get('apply').click()
  get('star').click();await tick()
  assert.equal(values.workspace,'Personal')
  assert.equal(values.stars[0].key,'/search?q=C%2B%2B+%26+R%26D%3F&f=live')
  assert.equal(get('stars').textContent,'C++ & R&D?')
  get('star').click();await tick()
  assert.equal(values.stars.length,0)
  get('native').click()
  assert.ok(!d.body.outerHTML.includes('data-cv-'))
})
test('settings, messages and signed-out views stay native',async t=>{
  for(const path of ['/settings/account','/i/chat','/messages','/i/flow/login','/']){
    const {root}=await setup(t,path)
    assert.equal(root(),undefined)
  }
})
test('thread has no redundant reply link',async t=>{
 const {d,root}=await setup(t,'/example/status/123')
 assert.equal(root().getElementById('title').textContent,'thread · @example')
 assert.equal(d.querySelector('[data-cv-discussion]'),null)
})
test('filtering is local, refreshed tabs and custom labels render as text',async t=>{
  const {d,root,tick,values}=await setup(t,'/home',{workspace:'<personal>',stars:[{name:'Design',key:'/search?q=design'}]})
  const get=id=>root().getElementById(id)
  assert.equal(get('name').textContent,'<personal>')
  assert.equal(get('name').querySelector('personal'),null)
  get('filter').value='following';get('filter').oninput()
  assert.equal(get('channels').querySelectorAll('a:not([hidden])').length,1)
  assert.ok(get('stars').querySelector('a').hidden)
  const tab=d.createElement('button')
  tab.setAttribute('role','tab');tab.textContent='Design Lab'
  d.querySelector('[role=tablist]').append(tab)
  await tick()
  assert.equal(values.feeds[2],'Design Lab')
  assert.equal(get('channels').lastChild.textContent,'design-lab')
  assert.ok(get('channels').lastChild.hidden)
})
test('compact media is reversible and does not alter image URLs',async t=>{
  const {d,root,tick}=await setup(t)
  const frame=d.createElement('div')
  frame.style.cssText='overflow:hidden;border-radius:16px'
  frame.getBoundingClientRect=()=>({width:800,height:800})
  frame.innerHTML='<div data-testid="tweetPhoto"><img src="/sample"></div>'
  d.querySelector('article').append(frame)
  await tick()
  assert.equal(frame.style.getPropertyValue('--cv-preview'),'208px')
  root().getElementById('media').click();await tick()
  assert.ok(!frame.hasAttribute('data-cv-media'))
  assert.equal(frame.style.getPropertyValue('--cv-preview'),'')
  assert.equal(frame.querySelector('img').getAttribute('src'),'/sample')
})
test('search tabs preserve real query destinations with one search field',async t=>{
  const {d,root,tick}=await setup(t,'/search?q=test')
  const tabs=d.querySelector('[role=tablist]')
  tabs.innerHTML='<a role="tab" aria-selected="true" href="/search?q=test">Top</a><a role="tab" href="/search?q=test&f=live">Latest</a>'
  await tick()
  assert.ok(tabs.parentElement.hasAttribute('data-cv-hidden'))
  assert.equal(root().querySelector('#filters a:last-child').getAttribute('href'),'/search?q=test&f=live')
})

function nativeControls(d){
  const header=d.querySelector('header')
  header.insertAdjacentHTML('beforeend','<a href="/home" data-testid="AppTabBar_Home_Link" aria-label="Home"></a><a data-testid="AppTabBar_Notifications_Link" aria-label="Notifications"></a>')
  const home=header.querySelector('[data-testid=AppTabBar_Home_Link]')
  d.querySelector('[role=tablist]').parentElement.insertAdjacentHTML('beforeend','<div role="status"><button aria-hidden="true" tabindex="-1"><span data-testid="pillLabel">See new posts</span></button></div>')
  const pill=d.querySelector('[role=status] button')
  const clicked={home:0,pill:0}
  home.onclick=e=>{e.preventDefault();clicked.home++}
  pill.onclick=()=>clicked.pill++
  return {home,pill,clicked}
}
test('dormant X pill stays quiet, Home, Refresh and active channel each request one refresh',async t=>{
  for(const selector of ['nav a[href="/home"]:not(#badge)','#refresh','#channels a']){
    const {d,root,tick,w}=await setup(t)
    const {clicked}=nativeControls(d)
    let top=false
    w.scrollTo=opts=>{top=opts.top===0}
    await tick()
    assert.ok(root().getElementById('newer').hidden)
    root().querySelector(selector).click()
    root().getElementById('refresh').click()
    assert.deepEqual(clicked,{home:1,pill:0})
    assert.ok(top)
  }
})
test('new posts appear without jumping, then forward to X and clear',async t=>{
  const {d,w,root,tick}=await setup(t)
  const {pill,clicked}=nativeControls(d)
  const newer=root().getElementById('newer')
  let jumps=0
  w.scrollTo=()=>jumps++
  await tick()
  pill.setAttribute('aria-hidden','false')
  pill.setAttribute('tabindex','0')
  await tick()
  assert.equal(newer.hidden,false)
  assert.equal(jumps,0)
  newer.click()
  assert.deepEqual(clicked,{home:0,pill:1})
  pill.setAttribute('aria-hidden','true')
  await tick()
  assert.equal(newer.hidden,true)
})
test('native Home unread marker works even with a dormant pill and is independent of Activity',async t=>{
  const {d,root,tick}=await setup(t)
  const {home,clicked}=nativeControls(d)
  const activity=d.querySelector('[data-testid=AppTabBar_Notifications_Link]')
  activity.setAttribute('aria-label','Notifications (3 unread notifications)')
  home.setAttribute('aria-label','Home (New unread posts)')
  await tick()
  assert.ok(root().querySelector('nav a[href="/notifications"][data-unread]'))
  const newer=root().getElementById('newer')
  assert.equal(newer.hidden,false)
  newer.click()
  assert.equal(clicked.home,1)
  home.setAttribute('aria-label','Home')
  await tick()
  assert.equal(newer.hidden,true)
  assert.ok(root().querySelector('nav a[href="/notifications"][data-unread]'))
})
test('search and thread headers do not expose a home refresh',async t=>{
  for(const path of ['/search?q=example','/someone/status/123']){
    const {root}=await setup(t,path)
    assert.ok(root().getElementById('refresh').hidden)
    assert.ok(root().getElementById('newer').hidden)
  }
})
