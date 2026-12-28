import { hostOf, isTrustedHost, matchesClickedLink, siteOf } from "@/lib/site"
import {
  DEFAULT_SETTINGS, getSettings, settingsChanged,
  type Gesture, type Message, type SessionState
} from "@/lib/storage"

// Safety net for popups page-guard.content.ts cannot see, plus the counters.

export default defineBackground(() => {
  let settings = DEFAULT_SETTINGS
  let state: SessionState = { gestures: {}, blocked: {} }
  let total = 0
  // New tabs whose real destination is not known yet, by tab id.
  const watched = new Map<number, { openerId: number; gesture: Gesture }>()

  const ready = Promise.all([
    getSettings().then((s) => { settings = s }),
    chrome.storage.session.get(state).then((s) => { state = s as SessionState }),
    chrome.storage.local.get({ total: 0 }).then((s) => { total = s.total as number })
  ])
  const save = () => chrome.storage.session.set(state)

  chrome.storage.onChanged.addListener(async (changes, area) => {
    if (!settingsChanged(changes, area)) return
    settings = await getSettings()
    applyAdRules()
  })
  chrome.runtime.onInstalled.addListener(() => ready.then(applyAdRules))

  let adRules: Promise<void> = Promise.resolve()
  function applyAdRules() {
    // One at a time, so quick toggles cannot overlap.
    adRules = adRules.catch(() => {}).then(async () => {
      const { enabled, allowed } = settings
      await chrome.declarativeNetRequest.updateEnabledRulesets(
        enabled ? { enableRulesetIds: ["ads"] } : { disableRulesetIds: ["ads"] }
      )
      const allowSites = {
        id: 1,
        priority: 10,
        action: { type: "allowAllRequests" },
        condition: { requestDomains: allowed, resourceTypes: ["main_frame"] }
      } as chrome.declarativeNetRequest.Rule
      await chrome.declarativeNetRequest.updateDynamicRules({
        removeRuleIds: [1],
        addRules: allowed.length ? [allowSites] : []
      })
    })
    return adRules
  }

  async function recordBlocked(tabId: number, url: string) {
    const entry = (state.blocked[tabId] ??= { count: 0, urls: [] })
    entry.count++
    entry.urls = [url, ...entry.urls.filter((u) => u !== url)].slice(0, 5)
    save()
    chrome.storage.local.set({ total: ++total })
    try {
      await chrome.action.setBadgeBackgroundColor({ tabId, color: "#e0b75e" })
      await chrome.action.setBadgeTextColor({ tabId, color: "#10231c" })
      await chrome.action.setBadgeText({ tabId, text: String(entry.count) })
    } catch {
      // The tab is already gone.
    }
  }

  chrome.runtime.onMessage.addListener((msg: Message, sender) => {
    const { id, url = "" } = sender.tab ?? {}
    if (id === undefined) return
    ready.then(() => {
      if (msg.type === "blocked" && hostOf(msg.url)) recordBlocked(id, msg.url)
      if (msg.type === "gesture") {
        state.gestures[id] = { links: msg.links, anyTab: msg.anyTab, site: siteOf(url), at: Date.now() }
        save()
      }
    })
  })

  // "wait" means the tab may still go somewhere else.
  function judge(url: string, gesture: Gesture): "allow" | "block" | "wait" {
    if (!hostOf(url)) return "wait"
    if (matchesClickedLink(url, gesture.links, gesture.site) || isTrustedHost(url)) return "allow"
    return siteOf(url) === gesture.site ? "wait" : "block"
  }

  function closePopup(tabId: number, openerId: number, url: string) {
    watched.delete(tabId)
    chrome.tabs.remove(tabId).catch(() => {})
    recordBlocked(openerId, url)
  }

  chrome.webNavigation.onCreatedNavigationTarget.addListener(async ({ sourceTabId, tabId, url }) => {
    await ready
    const gesture = state.gestures[sourceTabId]
    // No record of a click (e.g. a PDF): leave the tab alone.
    if (!settings.enabled || !gesture?.site || gesture.anyTab) return
    if (settings.allowed.includes(gesture.site)) return
    const verdict = judge(url, gesture)
    if (verdict === "block") closePopup(tabId, sourceTabId, url)
    if (verdict === "wait") watched.set(tabId, { openerId: sourceTabId, gesture })
  })

  type Navigation = { tabId: number; frameId: number; url: string }

  async function checkWatched({ tabId, frameId, url }: Navigation, committed: boolean) {
    if (frameId !== 0) return
    await ready
    const popup = watched.get(tabId)
    if (!popup) return
    if (judge(url, popup.gesture) === "block") closePopup(tabId, popup.openerId, url)
    // It landed on a real page, so what happens next is normal browsing.
    else if (committed && hostOf(url)) watched.delete(tabId)
  }

  chrome.webNavigation.onBeforeNavigate.addListener((d) => { checkWatched(d, false) })
  chrome.webNavigation.onCommitted.addListener(async (d) => {
    checkWatched(d, true)
    if (d.frameId !== 0) return
    await ready
    // New page in this tab: start counting again. A click from a moment ago is
    // kept, because some pages open a popup while they navigate away.
    delete state.blocked[d.tabId]
    if (Date.now() - (state.gestures[d.tabId]?.at ?? 0) > 5000) delete state.gestures[d.tabId]
    save()
  })

  chrome.tabs.onRemoved.addListener(async (tabId) => {
    await ready
    watched.delete(tabId)
    delete state.gestures[tabId]
    delete state.blocked[tabId]
    save()
  })
})
