// X leaves the new-post button mounted in its inactive and hidden states.
function timelineUpdates(doc, col) {
  const home = doc.querySelector('header [data-testid="AppTabBar_Home_Link"]')
  const pill = col?.querySelector('[role="status"] [data-testid="pillLabel"]')?.closest('button')
  const active = pill && !pill.disabled && !pill.closest('[aria-hidden="true"],[hidden],[aria-disabled="true"]')
    && pill.getAttribute('tabindex') !== '-1'
  const unread = link => {
    if (!link) return false
    const text = [link, ...link.querySelectorAll('[aria-label]')]
      .map(el => el.getAttribute('aria-label') || '').join(' ')
    return /\bunread\b|\bnew (?:posts?|notifications?|messages?)\b/i.test(text) &&
      !/\b(?:no|0) (?:new|unread)\b/i.test(text)
  }
  return {
    home,
    pill: active ? pill : null,
    available: Boolean(active || unread(home)),
    notifications: unread(doc.querySelector('header [data-testid="AppTabBar_Notifications_Link"]')),
    messages: unread(doc.querySelector('header [data-testid="AppTabBar_DirectMessage_Link"]'))
  }
}

function refreshTimeline(col, selected) {
  const {pill, home} = timelineUpdates(document, col)
  window.scrollTo({top:0,behavior:'instant'})
  // Reuse X's native actions so the selected tab, draft, and media are preserved.
  if (pill) pill.click()
  else if (home) home.click()
  else if (selected) selected.click()
}
