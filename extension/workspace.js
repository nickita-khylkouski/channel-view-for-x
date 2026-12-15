// The shell lives outside React. No post bodies or account data are stored here.
function createChannelView() {
  const host = document.createElement('div')
  host.id = 'channel-view-workspace'
  host.style.cssText = 'all:initial;position:fixed;inset:0;pointer-events:none;z-index:5'
  const root = host.attachShadow({mode:'open'})
  const paths = {
    refresh:'M20 10a8 8 0 1 0-.8 6M20 4v6h-6',
    up:'M12 20V4m-7 7 7-7 7 7',
    clock:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 6v6h5',
    more:'M4 12h.5m7 0h.5m7 0h.5',
    home:'M3 10 12 3l9 7v10h-6v-7H9v7H3Z',
    chat:'M3 5h15v11H9l-5 4v-4H3zM21 9v11l-3-2',
    bell:'M4 17h16l-2-4V9a6 6 0 0 0-12 0v4ZM10 20q2 3 4 0',
    save:'M5 21V5q0-2 2-2h10q2 0 2 2v16l-7-5Z',
    search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
    back:'M20 12H4m7-7-7 7 7 7', next:'M4 12h16m-7-7 7 7-7 7',
    hash:'M10 3 6 21M18 3l-4 18M4 9h17M3 15h17',
    plus:'M12 4v16M4 12h16', down:'M6 9l6 6 6-6', menu:'M3 5h18M3 12h18M3 19h18',
    star:'m12 2 3 6.3 7 .9-5.1 5 1.2 7L12 18l-6.1 3.2 1.2-7-5.1-5 7-.9Z',
    write:'M12 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12q2 0 2-2v-7M18 3q1-1 2 0l1 1q1 1 0 2L12 15l-4 1 1-4Z',
    settings:'M3 6h4m4 0h10M3 18h10m4 0h4M3 12h11m4 0h3M7 4v4m7 2v4m-1 2v4',
    media:'M3 4h18v16H3ZM3 17l6-6 4 4 3-3 5 5M16 8h.1',
    close:'M5 5l14 14M5 19 19 5', person:'M17 8a5 5 0 1 1-10 0 5 5 0 1 1 10 0M3 21q0-7 9-7t9 7',
    thread:'M3 4h18v12H10l-6 4v-4H3Z', leave:'M12 4H4v16h8M9 12h12m-5-5 5 5-5 5'
  }
  const icon = name => '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[name]+'"/></svg>'
  const tool = (id,name,label) => '<button id="'+id+'" aria-label="'+label+'" title="'+label+'">'+icon(name)+'</button>'
  const rail = (href,name,text) => '<a href="'+href+'">'+icon(name)+text+'</a>'
  root.innerHTML = `
  <style>
  *{box-sizing:border-box}
  :host{--plum:#3c1041;--sidebar:#57285c;--navtext:#f3e7f4;--active:#f9edfa;--hilite:#ffffff1c}
  :host([night]){--plum:#3b0f40;--sidebar:#231328;--navtext:#c1adc6;--active:#7d3986}
  :host([hidden]),[hidden]{display:none!important}
  section{font:15px/22px "Channel Lato",Lato,"Helvetica Neue",Arial,sans-serif;color:var(--cv-text);pointer-events:auto;position:absolute}
  button,input,a{color:inherit;font:inherit}
  button,a{cursor:pointer;background:none;padding:0;display:inline-flex;align-items:center;justify-content:center;gap:8px;border:none;border-radius:6px;text-decoration:none;min-width:0}
  button{height:30px;min-width:30px}button:hover,a:hover{background:var(--hilite)}
  :focus-visible{outline:2px solid #40aaf5;outline-offset:-2px}
  svg{width:18px;height:18px;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;fill:none;flex:none}
  span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  #top{inset:0 0 auto 0;height:40px;color:white;display:flex;align-items:center;justify-content:center;gap:4px;padding:0 12px}
  form{display:flex;align-items:center;gap:7px;padding:0 10px;margin:0 8px;width:min(54%,560px);height:28px;border-radius:6px;background:#704e74}
  form:focus-within{outline:2px solid #ecd5fc}input{flex:1;min-width:0;background:none;outline:none!important;border:none;padding:0;font-size:14px}
  input::placeholder{color:#f1e5f2}
  #exit{position:absolute;right:12px}
  #side{top:40px;left:0;bottom:0;width:var(--cv-left);color:var(--navtext);display:flex}
  nav{width:70px;color:white;flex:none;padding:6px;display:flex;align-items:center;flex-direction:column;gap:8px;overflow:auto}
  nav a{flex:none;width:100%;height:58px;gap:5px;font-size:11px;font-weight:700;flex-direction:column}
  nav svg{height:19px;width:19px}
  nav a{position:relative}
  nav [data-unread]::after{content:"";position:absolute;right:6px;top:0;width:8px;height:8px;border-radius:50%;background:#e6b1f6;border:2px solid #39103f}
  #profile img{width:36px;height:36px;border-radius:8px;object-fit:cover}
  #profile:has(img) svg{display:none}
  #profile{font-size:0;gap:0}
  #badge{border-radius:8px;margin:2px 0 9px}
  #profile{margin-top:auto}
  aside{background:var(--sidebar);flex:1;min-width:0;display:flex;flex-direction:column;border-radius:10px 0 0 0}
  .brand{display:flex;align-items:center;gap:2px;padding:0 10px 0 16px;height:48px;flex:none}
  #name{font-size:18px;font-weight:900;letter-spacing:-.15px;margin-right:auto;justify-content:flex-start;min-width:0;color:white}
  #name svg{width:13px}
  .links{overflow:auto;flex:1;padding:12px 9px;scrollbar-width:thin}
  .links button,.links a{gap:9px;justify-content:flex-start;padding:0 11px;width:100%;height:30px;vertical-align:top;line-height:20px}
  .links svg{opacity:.84}
  .links .group{margin-top:16px;font-size:14px;font-weight:550;padding-left:5px;gap:5px}
  .group[aria-expanded=false] svg{transform:rotate(-90deg)}
  .links [aria-current=true]{background:var(--active);color:#301535;font-weight:650}
  .links div:empty::after{content:"Star a search to keep it here";display:block;font-size:13px;padding:4px 13px;opacity:.84}
  #heading{top:40px;left:var(--cv-left);right:0;height:calc(var(--cv-top) - 40px);display:flex;flex-direction:column;padding:0 20px;background:var(--cv-paper);border-bottom:1px solid var(--cv-edge);--hilite:#8882}
  .line{display:flex;align-items:center;gap:6px;flex:1;min-height:0}
  #title{margin:0 auto 0 0;font-weight:750;font-size:18px;letter-spacing:-.35px}
  #star{border:1px solid var(--cv-edge);width:27px;min-width:27px;height:27px;margin-right:3px}
  #star[aria-pressed=true] svg{fill:#ffc342;color:#af7000}
  #compose{padding:0 10px;border:1px solid var(--cv-edge);font-size:14px;font-weight:700}
  .tabs{display:flex;align-items:center;gap:5px;font-size:13px;color:var(--cv-sub);overflow-x:auto;scrollbar-width:none}
  .tabs>*{border-radius:0;flex:none;font-weight:700;height:36px;border-bottom:2px solid transparent;gap:6px;padding:0 8px}
  .tabs svg{width:15px;height:15px}
  .tabs [aria-current=true]{color:var(--cv-text);border-color:currentColor}
  #settings{inset:50px auto auto 70px;color:var(--cv-text);background:var(--cv-paper);box-shadow:0 8px 35px #0004;border:1px solid var(--cv-edge);border-radius:10px;padding:16px;width:min(300px,95%);--hilite:#8882}
  #settings label{display:block;font-weight:700}
  #settings input{width:100%;padding:8px;border:1px solid var(--cv-sub);border-radius:5px;margin:8px 0 16px}
  #settings input:focus{border-color:var(--cv-blue)}
  #apply{background:#007a5a;color:white;padding:0 13px;float:right}
  #menu,#shade{display:none}
  #newer{border-radius:14px;font-size:13px;font-weight:700;height:27px;padding:0 12px;
    flex:none;gap:4px;color:#fff;background:#783880}
  #newer:hover{background:#914898}
  #newer svg{width:15px}
  #refresh[aria-busy=true] svg{animation:refresh .8s ease-out}
  @keyframes refresh{to{transform:rotate(360deg)}}
  @media(prefers-reduced-motion:reduce){#refresh[aria-busy=true] svg{animation:none;color:var(--cv-blue)}}
  #heading #compose{border:0;padding:0 6px}
  #compose span{display:none}
  @media(min-width:761px){#native{display:none}}
  @media(min-width:761px) and (max-width:1050px){#write{display:none}.brand{padding-inline:10px 6px}#name{font-size:16px}}
  @media(max-width:500px){
    #newer{padding:0 7px;font-size:12px}
    #heading:has(#newer:not([hidden])) #focus{display:none}
    #heading .line{gap:2px}
    #heading .tabs>*{padding-inline:3px;height:28px}
  }
  @media(max-width:345px){#heading #focus{display:none}#newer svg{display:none}}
  @media(max-width:760px){
    #top{justify-content:flex-start;gap:0;padding:0 7px}
    #menu{display:flex}#next,#exit{display:none}
    form{flex:1;margin-right:0;width:auto}
    #side{display:none;z-index:3;width:min(324px,90%)}
    :host([open]) #side,:host([open]) #shade{display:flex}
    #shade{position:absolute;inset:40px 0 0;background:#0006;z-index:2;pointer-events:auto}
    #settings{z-index:4;left:8px}
    #heading{padding:0 10px}
    #compose{padding:0 6px;height:26px}#compose span{display:none}
    #title{font-size:16px}.tabs{gap:14px}.tabs>*{height:25px}
    .links button,.links a{height:38px}
  }
  #top{background:linear-gradient(100deg,#3a0e3f,#421248 22%,#270528 87%)}

  #side{background:linear-gradient(#3b0f40,#330d38 48%,#28062a)}
  #recent{min-width:28px}
  nav a[aria-current=true]{background:transparent}
  nav a:not(#badge) svg{box-sizing:content-box;padding:8px;border-radius:8px}
  nav a[aria-current=true] svg{background:#ffffff36;fill:white}
  #badge{background:#121417;padding:0;overflow:hidden;width:38px;height:38px;box-shadow:0 5px 0 -1px #ffffff36}
  #badge svg{width:38px;height:38px;padding:0;stroke:none;fill:#bdc4ca}
  :host([night]) aside{background:linear-gradient(#231328,#231327 35%,#1d0f21);border:1px solid #503354;border-right:1px solid #5c3a60;border-radius:11px 0 0 11px}
  .brand{gap:0}
  .brand #name{min-width:15px}
  #find{display:flex;align-items:center;background:#18121a;border:1px solid #564656;margin:2px 9px 0;gap:5px;padding:0 7px;height:29px;flex:none;border-radius:7px;color:#c6baca}
  #find input{font-size:13px}
  #find input::placeholder{color:#bcaabf}
  #find svg{width:15px}
  #find:focus-within{outline:2px solid #cd9ed6}
  .links{padding:10px 8px}
  .links .group{font-weight:400;font-size:15px;gap:7px;margin-top:12px}
  .links .group:first-of-type{border-top:1px solid #ffffff24;border-radius:0;height:45px;padding-top:11px}
  .links :is(#stars,#channels) a{padding-left:24px;height:28px}
  :host([night]) .links [aria-current=true]{color:#f4dcf7;font-weight:400}
  #heading{padding:0 16px}
  #heading #star{border:0}
  #heading #star svg{width:20px;height:20px}
  .tabs #messages svg{fill:currentColor}
  #filters{display:contents}
  .tabs:has(#filters a) #later{display:none}
  @media(max-width:500px){.tabs #later{display:none}}
  .tabs:has(#filters a)>#messages{display:none}
  .tabs #filters a{flex:none;font-weight:700;height:36px;border-radius:0;padding:0 8px;border-bottom:2px solid transparent}
  .tabs #filters a[aria-current=true]{border-bottom-color:#d6b3dd}
  .tabs #messages{border-color:#d6b3dd}
  @media(max-width:950px){nav{width:58px}.links :is(#stars,#channels) a{padding-left:9px}}
  @media(max-width:760px){#recent{display:none}#top form{width:auto}#heading{padding-inline:8px}.links :is(#stars,#channels) a{height:36px}}
  </style>
  <section id="top">
  ${tool('menu','menu','Channels')}${tool('back','back','Back')}${tool('next','next','Forward')}
  <a href="/i/history" id="recent" title="History" aria-label="History">${icon('clock')}</a><form role="search">${icon('search')}<input type="search" aria-label="Search X" autocomplete="off"></form>
  ${tool('exit','leave','Show original X in this tab')}
  </section>
  <button id="shade" aria-label="Close sidebar"></button>
  <section id="side" aria-label="Workspace">
  <nav>
  <a href="/home" id="badge" aria-label="Home"><svg viewBox="0 0 38 38" aria-hidden="true"><path fill="#353439" d="M0 0h38v38H0z"/><path d="M0 22 8 14l2 1 8-9 4 3 4 6 3-2 9 9v7H0z"/><path fill="#101012" d="m0 27 12-10-3 6 10-16-3 14 4-8 3 5-1-8 8 13-1-6 9 9v12H0z"/><path fill="#727176" d="m0 24 9-8-3 6 8-8-7 10 9-6-10 9zm21-13 4 8 5 4-6-3z"/></svg></a>
  ${rail('/home','home','Home')}${rail('/i/chat','chat','DMs')}${rail('/notifications','bell','Activity')}
  <a href="/explore" title="Explore">${icon('more')}More</a>
  <a id="profile" aria-label="Profile" title="Profile">${icon('person')}Profile</a>
  </nav>
  <aside>
  <div class="brand"><button id="name" title="Rename workspace"><span></span>${icon('down')}</button>${tool('prefs','settings','Workspace settings')}${tool('write','write','New post on X')}</div>
  <label id="find">${icon('search')}<input id="filter" type="search" aria-label="Find a conversation" placeholder="Find a conversation…"></label>
  <div class="links">
  <a href="/notifications/mentions">${icon('chat')}<span>Mentions</span></a>
  <a href="/i/bookmarks">${icon('save')}<span>Bookmarks</span></a>
  <button class="group" aria-expanded="true" aria-controls="channels">${icon('down')}Channels</button>
  <div id="channels"></div>
  <button class="group" aria-expanded="true" aria-controls="stars">${icon('down')}Starred</button>
  <div id="stars"></div>
  <button id="add">${icon('plus')}<span>New search</span></button>
  </div>
  </aside></section>
  <section id="heading">
    <div class="line">${tool('star','star','Star channel')}${icon('hash')}<span id="title" role="heading" aria-level="1"></span>
    <button id="newer" aria-live="polite" hidden>${icon('up')}New posts</button>
    ${tool('refresh','refresh','Refresh feed')}
    <button id="compose" title="New post on X" aria-label="New post on X">${icon('write')}<span>Compose</span></button>
    ${tool('focus','search','Search')}</div>
    <div class="tabs"><span id="filters"></span><button id="messages" aria-current="true" title="Jump to top">${icon('thread')}Messages</button>
    <a href="/i/bookmarks" id="later" title="Open bookmarks">${icon('save')}Saved</a>
    <button id="media" title="Change preview size">${icon('media')}<span></span></button>
    <button id="native">${icon('leave')}Original view</button></div>
  </section>
  <section hidden id="settings" role="dialog" aria-label="Rename workspace">
    <label>Workspace name<input id="rename" maxlength="36"></label>
    <button id="cancel">Cancel</button><button id="apply">Save</button>
  </section>`
  const get = id => root.getElementById(id)
  const field = root.querySelector('form input')
  function link(label, href, active) {
    const a = document.createElement('a')
    a.href = href
    a.setAttribute('aria-current',String(active))
    a.innerHTML = icon('hash')+'<span></span>'
    a.lastChild.textContent = a.title = label
    return a
  }
  return {host, root, get, field, link}
}
