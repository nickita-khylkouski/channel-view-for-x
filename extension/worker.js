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
