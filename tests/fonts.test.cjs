const {test} = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const {JSDOM} = require('jsdom')
const dir = __dirname + '/../extension/'
const source = name => fs.readFileSync(dir+name,'utf8')

test('worker supplies actual font bytes to the mounted timeline and removes them on disable',async t=>{
  let send, notify
  const runtime = {
    id:'test',
    getURL:path=>path,
    onInstalled:{addListener(){}}, onStartup:{addListener(){}},
    onMessage:{addListener(fn){send=fn}},
    sendMessage:message=>new Promise(resolve=>send(message,{id:'test'},resolve))
  }
  const chrome={runtime,action:{onClicked:{addListener(){}}},
    storage:{onChanged:{addListener(fn){notify=fn}},local:{get:async d=>d,set:async()=>{}}}}
  const requested=[]
  vm.runInNewContext(source('worker.js'),{chrome,btoa,fetch:async file=>{
    requested.push(file)
    return new Response(fs.readFileSync(dir+file))
  }})
  assert.equal(send({type:'channel-view-fonts'},{id:'other'},()=>assert.fail()),undefined)
  const dom = new JSDOM('<header><a data-testid="AppTabBar_Profile_Link" href="/user"></a></header><main><div data-testid="primaryColumn"><div><div role="tablist"><button role="tab" aria-selected="true">For you</button></div></div></div></main>',{
    url:'https://x.com/home',runScripts:'outside-only',pretendToBeVisual:true
  })
  const w=dom.window
  w.chrome=chrome
  w.document.fonts=new Set()
  w.FontFace=class {
    constructor(name,bytes,{weight}){Object.assign(this,{name,bytes,weight})}
    async load(){return this}
  }
  t.after(()=>{notify({enabled:{newValue:false}},'local');w.close()})
  w.eval(['updates.js','workspace.js','timeline.js'].map(source).join('\n'))
  await new Promise(r=>w.requestAnimationFrame(()=>w.requestAnimationFrame(()=>r())))
  assert.equal(w.document.fonts.size,3)
  for(const face of w.document.fonts){
    assert.equal(face.name,'Channel Lato')
    assert.deepEqual(Buffer.from(face.bytes),fs.readFileSync(dir+'fonts/lato-latin-'+face.weight+'-normal.woff2'))
  }
  await runtime.sendMessage({type:'channel-view-fonts'})
  assert.equal(requested.length,3)
  notify({enabled:{newValue:false}},'local')
  assert.equal(w.document.fonts.size,0)
})
