;(() => {
  const defaults = {enabled:true, workspace:'Workspace', compact:true, stars:[], feeds:[]}
  let prefs = {...defaults}, ui, observer, frame, lastPath = '', lastShell = '', paused = false
  let fontSet
  let refreshTimer = 0
  async function loadFonts() {
    if(!document.fonts || !chrome.runtime?.sendMessage || fontSet)return
    const mounted = fontSet = new Set()
    try {
      const files=await chrome.runtime.sendMessage({type:'channel-view-fonts'})
      if(!files || mounted!==fontSet)return
      for(const [weight,encoded] of Object.entries(files)){
        const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))
        const face=new FontFace('Channel Lato',bytes,{weight,display:'swap'})
        mounted.add(face)
        document.fonts.add(face)
      }
      await Promise.all(Array.from(mounted,face=>face.load()))
    } catch {
      console.warn('Channel View could not load its bundled fonts.')
    }
  }
  const $ = (selector, scope=document) => scope.querySelector(selector)
  const all = (selector, scope=document) => [...scope.querySelectorAll(selector)]
  const primary = '[data-testid="primaryColumn"]'
  const tweet = 'article[data-testid="tweet"]'
  const media = '[data-testid="tweetPhoto"],[data-testid="videoPlayer"],video'
  const channel = str => str.trim().replace(/\s+/g,'-').toLowerCase()
  const save = patch => chrome.storage.local.set(patch)
  const nav = () => $('header a[data-testid=AppTabBar_Profile_Link]')
  const getTabs = col => all('[role=tablist] [role=tab]',col).filter(t=>!t.closest('article'))
  const label = t => t.textContent.trim()
  function current(col) {
    const {pathname:path,search} = location
    const params = new URLSearchParams(search)
    if (path === '/home') {
      const tabs = getTabs(col)
      const selected = tabs.find(t=>t.getAttribute('aria-selected')==='true')
      if (!selected) return null
      const feeds = tabs.map(label).filter(Boolean)
      return {type:'home',name:channel(label(selected)),key:'/home#'+encodeURIComponent(label(selected)),feeds}
    }
    if(path==='/search' && params.has('q')){
      const q = params.get('q')
      const clean = new URLSearchParams({q})
      for(const k of ['f','pf','lf']) if(params.has(k)) clean.set(k,params.get(k))
      const filters=getTabs(col).filter(t=>t.getAttribute('href')?.startsWith('/search?')).map(t=>[label(t),t.getAttribute('href'),t.getAttribute('aria-selected')])
      return {type:'search',name:q,key:'/search?'+clean,filters}
    }
    if(path==='/i/bookmarks') return {type:'saved',name:'bookmarks',key:path}
    if(/^\/[^/]+\/status\/\d+\/?$/.test(path))return {type:'thread',name:'thread · @'+path.split('/')[1],key:path}
    if(/^\/i\/lists\/\d+$/.test(path))return {type:'list',name:$('h2',col)?.textContent||'list',key:path}
    return null
  }
  function clear() {
    if(!ui) return
    clearTimeout(refreshTimer)
    refreshTimer=0
    for(const face of fontSet||[])document.fonts.delete(face)
    fontSet=undefined
    ui.host.remove()
    ui = undefined
    lastPath = lastShell = ''
    for(const a of ['data-cv-mode','data-cv-night','data-cv-compact'])document.body.removeAttribute(a)
    for(const k of ['hidden','sticky','media','handle','dock']) all('[data-cv-'+k+']').forEach(el=>{
      el.removeAttribute('data-cv-'+k)
      if(k==='media')el.style.removeProperty('--cv-preview')
    })
    all('[data-cv-discussion]').forEach(el=>el.remove())
  }
  function closeMenu(){
    ui.host.removeAttribute('open')
    ui.get('settings').hidden = true
    ui.get('menu').setAttribute('aria-expanded','false')
  }
  function wire(){
    const {get,root,field,host}=ui
    document.body.append(host)
    get('menu').onclick=()=>{
      if(host.hasAttribute('open'))closeMenu()
      else {host.setAttribute('open','');get('menu').setAttribute('aria-expanded','true');get('badge').focus()}
    }
    get('filter').oninput=()=>{
      const q=get('filter').value.toLowerCase().trim()
      for(const el of all('.links a',root))el.hidden=!el.textContent.toLowerCase().includes(q)
    }
    get('shade').onclick=closeMenu
    get('exit').onclick=get('native').onclick=()=>{paused=true;stop()}
    get('next').onclick=()=>history.forward()
    get('back').onclick=()=>history.back()
    function refresh(){
      closeMenu()
      if(refreshTimer)return
      const col=$(primary)
      if(!col||location.pathname!=='/home')return
      const selected=getTabs(col).find(t=>t.getAttribute('aria-selected')==='true')
      get('refresh').setAttribute('aria-busy','true')
      refreshTimer=setTimeout(()=>{
        get('refresh').removeAttribute('aria-busy')
        refreshTimer=0
      },1000)
      refreshTimeline(col,selected)
    }
    get('refresh').onclick=get('newer').onclick=refresh
    get('messages').onclick=()=>window.scrollTo({top:0,behavior:'instant'})
    get('media').onclick=()=>save({compact:!prefs.compact})
    get('prefs').onclick=get('name').onclick=()=>{
      get('settings').hidden=false
      get('rename').value=prefs.workspace
      get('rename').select()
    }
    get('apply').onclick=()=>{
      const workspace=get('rename').value.trim()
      if(workspace)save({workspace})
      closeMenu()
    }
    get('cancel').onclick=closeMenu
    get('rename').onkeydown=e=>{if(e.key==='Enter')get('apply').click()}
    get('write').onclick=get('compose').onclick=()=>{
      closeMenu()
      const native=$('header a[href="/compose/post"]')
      if(native)native.click()
      else location.assign('/compose/post')
    }
    get('star').onclick=()=>{
      const col=$(primary),page=col&&current(col)
      if(!page)return
      const stars=prefs.stars.filter(s=>s.key!==page.key)
      if(stars.length===prefs.stars.length)stars.unshift({key:page.key,name:page.name})
      save({stars})
    }
    get('focus').onclick=get('add').onclick=()=>{closeMenu();field.select();field.focus()}
    root.querySelector('form').onsubmit=e=>{
      e.preventDefault()
      if(field.value.trim())location.assign('/search?'+new URLSearchParams({q:field.value.trim()}))
    }
    root.querySelectorAll('.group').forEach(button=>button.onclick=()=>{
      const group=get(button.getAttribute('aria-controls'))
      group.hidden=!group.hidden
      button.setAttribute('aria-expanded',String(!group.hidden))
    })
    root.addEventListener('keydown',e=>{
      e.stopPropagation()
      if(e.key==='Escape'){closeMenu();get('menu').focus();field.blur()}
    })
    root.addEventListener('click',e=>{
      const a=e.target.closest('a')
      if(!a||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
      if(a.pathname==='/home'&&!a.hash&&location.pathname==='/home'){
        e.preventDefault()
        refresh()
        return
      }
      if(a.pathname==='/home'&&a.hash&&location.pathname==='/home'){
        const tab=getTabs($(primary)).find(t=>label(t)===decodeURIComponent(a.hash.slice(1)))
        if(tab){
          e.preventDefault()
          if(tab.getAttribute('aria-selected')==='true')refresh()
          else {tab.click();window.scrollTo(0,0)}
        }
      }
      closeMenu()
    })
  }
  function shell(page,profile){
    const {get,field,link,host}=ui
    const path=location.pathname+location.search
    const feeds=page.feeds||prefs.feeds
    if(page.feeds && JSON.stringify(page.feeds)!==JSON.stringify(prefs.feeds))save({feeds:page.feeds})
    if(path!==lastPath){
      if(page.type==='thread'&&performance.getEntriesByType('navigation')[0]?.type!=='back_forward'){
        const start=performance.now()
        const align=()=>{
          if(!ui||location.pathname+location.search!==path)return
          const post=$(tweet)
          if(post&&window.scrollY>0&&window.scrollY<190&&post.getBoundingClientRect().top<100)window.scrollTo(0,0)
          if(performance.now()-start<850)requestAnimationFrame(align)
        }
        requestAnimationFrame(align)
      }
      field.value=page.type==='search'?page.name:''
      lastPath=path
    }
    document.body.toggleAttribute('data-cv-compact',prefs.compact)
    const {available,notifications,messages}=timelineUpdates(document,page.type==='home'?$(primary):null)
    const signature=JSON.stringify([page,profile,prefs,available,notifications,messages])
    if(signature===lastShell)return
    lastShell=signature
    const home=page.type==='home'
    const badge=(path,on)=>{
      const button=$('nav a[href="'+path+'"]:not(#badge)',ui.root)
      if(!button)return
      button.toggleAttribute('data-unread',on)
      button.title=button.textContent.trim()+(on?' (unread)':'')
      button.setAttribute('aria-label',button.title)
    }
    badge('/home',available)
    badge('/notifications',notifications)
    badge('/i/chat',messages)
    get('refresh').hidden=!home
    get('newer').hidden=!home||!available
    const refreshLabel='Refresh '+page.name
    get('refresh').title=refreshLabel
    get('refresh').setAttribute('aria-label',refreshLabel)
    field.placeholder='Search '+prefs.workspace
    get('badge').title=prefs.workspace
    get('filters').replaceChildren(...(page.filters||[]).map(([name,href,selected])=>{
      const a=document.createElement('a')
      a.textContent=name
      a.href=href
      a.setAttribute('aria-current',selected||'false')
      return a
    }))
    get('profile').href=profile
    const avatar=$('header [data-testid=SideNav_AccountSwitcher_Button] img, [data-cv-dock] img[src*="/profile_images/"]')
    if(avatar?.src && !get('profile').querySelector('img')){
      const photo=document.createElement('img')
      photo.alt=''
      photo.src=avatar.src
      photo.onerror=()=>photo.remove()
      get('profile').prepend(photo)
    }
    get('name').firstChild.textContent=prefs.workspace
    get('title').textContent=get('title').title=page.name
    get('media').lastChild.textContent=prefs.compact?'Full media':'Compact media'
    get('channels').replaceChildren(...(feeds.length?feeds.map(f=>{
      const key='/home#'+encodeURIComponent(f)
      return link(channel(f),key,page.key===key)
    }):[link('home','/home',false)]))
    get('stars').replaceChildren(...prefs.stars.map(s=>link(s.name,s.key,s.key===page.key)))
    get('filter').oninput()
    const pinned=prefs.stars.some(s=>s.key===page.key)
    get('star').setAttribute('aria-pressed',String(pinned))
    get('star').title=pinned?'Unstar channel':'Star channel'
    get('star').setAttribute('aria-label',get('star').title)
    all('nav a:not(#badge)',ui.root).forEach(a=>a.setAttribute('aria-current',String(a.pathname===location.pathname)))
    host.toggleAttribute('night',document.body.hasAttribute('data-cv-night'))
  }
  function layout(col,page){
    for(const child of col.firstElementChild?.children||[]){
      const tabs=child.querySelector('[role=tablist] [role=tab]')
      const editor=child.querySelector('[data-testid=tweetTextarea_0]')
      const dock=page.type==='home'&&editor&&!child.querySelector('article,section[role=region]')
      child.toggleAttribute('data-cv-dock',!!dock)
      const hide=(page.type==='home'&&tabs || page.type==='search'&&tabs&&page.filters.length || page.type==='thread'&&child.querySelector('[data-testid=app-bar-back]'))&&!child.querySelector('article,section[role=region]')
      child.toggleAttribute('data-cv-hidden',!!hide)
      child.toggleAttribute('data-cv-sticky',!hide&&getComputedStyle(child).position==='sticky')
    }
  }
  function stylePost(post,page){
    for(const el of all('[data-testid=User-Name] [dir=auto]',post))
      el.toggleAttribute('data-cv-handle',el.textContent.startsWith('@'))
    const group=$('[role=group]:has([data-testid=reply])',post)
    const time=$('a[href*="/status/"] time',post)
    const count=group&&$('[data-testid=reply]',group)?.textContent.trim()
    let anchor=$('[data-cv-discussion]',post)
    if(!time||!group||!count||!parseInt(count,10)||page.type==='thread')anchor?.remove()
    else {
      const href=time.closest('a').getAttribute('href')
      const title=count+(count==='1'?' reply':' replies')
      if(!anchor){
        anchor=document.createElement('a')
        anchor.setAttribute('data-cv-discussion','')
        anchor.addEventListener('click',e=>e.stopPropagation())
        group.before(anchor)
      }
      if(anchor.textContent!==title)anchor.textContent=title
      if(anchor.getAttribute('href')!==href)anchor.setAttribute('href',href)
    }
    if(!prefs.compact){
      for(const el of all('[data-cv-media]',post)){
        el.removeAttribute('data-cv-media')
        el.style.removeProperty('--cv-preview')
      }
      return
    }
    for(const item of all(media,post)){
      if(item.closest('[data-testid=testCondensedMedia]'))continue
      let frame=item.parentElement
      while(frame&&frame!==post&&!frame.matches('[role=link]:not(a)')){
        const style=getComputedStyle(frame)
        if(style.overflow==='hidden' && parseFloat(style.borderRadius)>=6 && !frame.querySelector('[data-testid=tweetText]')){
          if(!frame.hasAttribute('data-cv-media')){
            const {width,height}=frame.getBoundingClientRect()
            if(width&&height){
              frame.style.setProperty('--cv-preview',Math.round(Math.min(329,Math.max(170,208*width/height)))+'px')
              frame.setAttribute('data-cv-media','')
            }
          }
          break
        }
        frame=frame.parentElement
      }
    }
  }
  let pendingHash=location.hash
  const dirty=new Set()
  let allDirty=true
  function render(){
    frame=0
    const col=$('main '+primary)
    const profile=nav()
    const page=col&&profile&&current(col)
    if(!page || paused || !prefs.enabled){
      clear()
      dirty.clear()
      return
    }
    if(page.type==='home'&&pendingHash){
      const tab=getTabs(col).find(t=>'#'+encodeURIComponent(label(t))===pendingHash)
      if(tab){
        pendingHash=''
        if(tab.getAttribute('aria-selected')!=='true')tab.click()
      }
    }
    if(!ui){
      const color=document.body.style.backgroundColor||getComputedStyle(document.body).backgroundColor
      const rgb=color.match(/\d+/g)
      document.body.toggleAttribute('data-cv-night',!!rgb&&Number(rgb[0])<100)
      loadFonts()
      ui=createChannelView()
      wire()
      allDirty=true
    }
    if(document.body.getAttribute('data-cv-mode')!==page.type){
      document.body.setAttribute('data-cv-mode',page.type)
      allDirty=true
    }
    layout(col,page)
    shell(page,profile.getAttribute('href'))
    const batch=allDirty?all(tweet,col):Array.from(dirty)
    dirty.clear()
    allDirty=false
    for(const post of batch)if(post.isConnected&&col.contains(post))stylePost(post,page)
  }
  function schedule(){
    if(!frame&&observer)frame=requestAnimationFrame(render)
  }
  function start(){
    if(observer||!prefs.enabled||paused)return
    observer=new MutationObserver(records=>{
      let changed=false
      for(const record of records){
        const el=record.target.nodeType===1?record.target:record.target.parentElement
        if(!el||el.closest('[data-cv-discussion]')) continue
        const post=el.closest(tweet)
        if(post)dirty.add(post)
        else for(const n of record.addedNodes){
          if(n.nodeType!==1)continue
          if(n.matches(tweet))dirty.add(n)
          else for(const article of all(tweet,n))dirty.add(article)
        }
        changed=true
      }
      if(changed)schedule()
    })
    observer.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['aria-selected','aria-label','aria-hidden','aria-disabled','tabindex','hidden','disabled','href']})
    window.addEventListener('popstate',schedule)
    window.navigation?.addEventListener('currententrychange',schedule)
    window.addEventListener('pageshow',schedule)
    schedule()
  }
  function stop(){
    observer?.disconnect()
    observer=null
    cancelAnimationFrame(frame)
    frame=0
    window.removeEventListener('popstate',schedule)
    window.navigation?.removeEventListener('currententrychange',schedule)
    window.removeEventListener('pageshow',schedule)
    dirty.clear()
    clear()
  }
  chrome.storage.onChanged.addListener((changes,area)=>{
    if(area!=='local')return
    for(const [k,v] of Object.entries(changes))prefs[k]=v.newValue??defaults[k]
    if(changes.enabled)paused=false
    if(!prefs.enabled)return stop()
    if(changes.compact)allDirty=true
    start()
    schedule()
  })
  chrome.storage.local.get(defaults).then(values=>{prefs=values;start()})
})()
