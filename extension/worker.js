async function update() {
  const {enabled} = await chrome.storage.local.get({enabled:true})
  await chrome.action.setTitle({title:enabled ? 'Show original X' : 'Show channel view'})
  await chrome.action.setBadgeText({text:enabled ? '' : 'OFF'})
}
chrome.action.onClicked.addListener(async () => {
  const {enabled} = await chrome.storage.local.get({enabled:true})
  await chrome.storage.local.set({enabled:!enabled})
})
chrome.storage.onChanged.addListener(update)
chrome.runtime.onInstalled.addListener(update)
chrome.runtime.onStartup.addListener(update)

// Read only packaged assets. Chrome extension messages use JSON, so send the
// three small WOFF2 files as base64 and keep them private to the extension.
let fontFiles
async function readFonts() {
  const entries = await Promise.all([400, 700, 900].map(async weight => {
    const path = 'fonts/lato-latin-' + weight + '-normal.woff2'
    const response = await fetch(chrome.runtime.getURL(path))
    if (!response.ok) throw new Error('Missing packaged font')
    const bytes = new Uint8Array(await response.arrayBuffer())
    return [weight, btoa(String.fromCharCode(...bytes))]
  }))
  return Object.fromEntries(entries)
}
chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (message?.type !== 'channel-view-fonts' || sender.id !== chrome.runtime.id) return
  fontFiles ??= readFonts()
  fontFiles.then(reply, () => {
    fontFiles = undefined
    reply(null)
  })
  return true
})
