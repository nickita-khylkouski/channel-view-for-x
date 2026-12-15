// Offline visual fixture for the README. No browsing data or network requests.
const fs = require('node:fs')
const path = require('node:path')
const read = (name, encoding='utf8') => fs.readFileSync(path.join(__dirname,'../extension',name), encoding)
const fonts = [400,700,900].map(weight => `@font-face{font-family:'Channel Lato';font-weight:${weight};src:url(data:font/woff2;base64,${read('fonts/lato-latin-'+weight+'-normal.woff2','base64')})}`).join('')
const rows = [
  ['Maya Chen','mayac','9:42 AM','I mapped all the public staircases in San Francisco. There are three on my block that I’ve walked past for years.','12','#93415e'],
  ['Alex Park','alexp','9:31 AM','A new wallpaper for the last light over the Santa Cruz Mountains.','4','#276182'],
  ['Morgan Lee','morgan','9:22 AM','What’s the first shortcut you teach someone who’s new to your app?','7','#705597'],
  ['Lina Brown','linab','9:08 AM','We put the design notes in one place. The first chapter is about making small type readable.','3','#276955']
]
const art = `<svg width="322" viewBox="0 0 322 130" style="border-radius:8px;max-width:100%;margin-top:6px" role="img" aria-label="Sunset behind the mountains">
<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#625db3"/><stop offset=".57" stop-color="#f19293"/><stop offset=".9" stop-color="#ffe6ac"/></linearGradient></defs>
<path fill="url(#sky)" d="M0 0h322v130H0z"/><circle cx="196" cy="62" r="28" fill="#ffe9c5"/>
${['#bd749b','#925a95','#614881','#3d3367','#242144'].map((color,i)=>{
  let d='M0 130'
  for(let x=0;x<=322;x++)d+='L'+x+' '+Math.round(79+11*i-0.23*Math.abs(180-x)+Math.sin(x/30+i*3)*11+Math.sin(x/12+i)*3+Math.cos(x*45)*i*.8)
  return '<path d="'+d+'V130Z" fill="'+color+'"/>'
}).join('')}</svg>`
const posts=rows.map(([name,user,time,body,count,color],i)=>`
<article data-testid="tweet"><b style="background:${color}">${name.split(' ').map(n=>n[0]).join('')}</b>
<div><div data-testid="User-Name" style="display:block"><strong>${name}</strong> <span dir="auto">@${user}</span> <a href="/example/status/${i}"><time>${time}</time></a></div>
<div data-testid="tweetText">${body}</div>${i===1?art:''}
<div><div role="group"><button data-testid="reply">${count}</button></div></div></div></article>`).join('')
fs.writeFileSync(path.join(__dirname,'fixture.html'),`<!doctype html>
<html lang="en"><meta charset="utf-8"><title>Channel View · Sample timeline</title><style>
${fonts}
*{box-sizing:border-box}html,body{margin:0;padding:0!important}main,main div{display:flex;flex-direction:column}
main{color:#ddd;font:15px/22px "Channel Lato",sans-serif}article{display:flex;gap:12px;padding:10px 0}
article>b{display:grid;place-items:center;color:white;width:38px;height:38px;border-radius:8px;flex:none}
article>div{flex:1;min-width:0}a{color:inherit;text-decoration:none}article time{font-size:12px;color:#999}
article button{background:none;color:#aaa;border:none}div[role=group]{flex-direction:row;flex:1}
[data-cv-dock]{padding:16px;height:86px;color:#b6b4bc}
${read('timeline.css').replace('40vh','280px')}</style>
<body style="background:rgb(0,0,0)"><header role="banner"><a data-testid="AppTabBar_Profile_Link" href="/profile">Profile</a>
<a data-testid="AppTabBar_Home_Link" aria-label="Home (New unread posts)" href="/home">Home</a></header>
<main role="main"><div data-testid="primaryColumn"><div>
<div><div role="tablist">${['For you','Following','Design','Software','Community'].map((t,i)=>'<button role="tab" aria-selected="'+(!i)+'">'+t+'</button>').join('')}</div></div>
<div><div data-testid="tweetTextarea_0">What’s happening?</div></div>
<div><section role="region">${posts}</section></div>
</div></div></main>
<script>
const chrome={storage:{local:{get:async d=>({...d,stars:[{name:"typography",key:"/search?q=typography"}]}),set:()=>{}},onChanged:{addListener:()=>{}}}};
${read('updates.js')}
${read('workspace.js')}
;((location)=>{
${read('timeline.js')}
})(new URL('https://x.com/home'))
</script></body></html>`)
