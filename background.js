importScripts('common.js');

// Safety net for popups page-guard.js cannot see, plus the icon's counter.

const DEFAULTS = { enabled: true, allowed: [] };
let settings = DEFAULTS;
// Survives the worker being put to sleep (storage.session).
let state = { gestures: {}, blocked: {} };
// New tabs whose real destination is not known yet: tabId -> opener info.
const watched = new Map();

const ready = Promise.all([
  chrome.storage.local.get(DEFAULTS).then((s) => { settings = s; }),
  chrome.storage.session.get(state).then((s) => { state = s; }),
]);
const save = () => chrome.storage.session.set(state);

chrome.storage.onChanged.addListener(async (_, area) => {
  if (area !== 'local') return;
  settings = await chrome.storage.local.get(DEFAULTS);
  applyAdRules();
});
chrome.runtime.onInstalled.addListener(() => ready.then(applyAdRules));

let adRules = Promise.resolve();
function applyAdRules() {
  // One at a time, so quick toggles cannot overlap.
  adRules = adRules.catch(() => {}).then(async () => {
    const { enabled, allowed } = settings;
    await chrome.declarativeNetRequest.updateEnabledRulesets(
      enabled ? { enableRulesetIds: ['ads'] } : { disableRulesetIds: ['ads'] });
    await chrome.declarativeNetRequest.updateDynamicRules({
      removeRuleIds: [1],
      addRules: allowed.length ? [{
        id: 1,
        priority: 10,
        action: { type: 'allowAllRequests' },
        condition: { requestDomains: allowed, resourceTypes: ['main_frame'] },
      }] : [],
    });
  });
  return adRules;
}

async function recordBlocked(tabId, url) {
  const entry = state.blocked[tabId] ??= { count: 0, urls: [] };
  entry.count++;
  entry.urls = [url, ...entry.urls.filter((u) => u !== url)].slice(0, 5);
  save();
  try {
    await chrome.action.setBadgeBackgroundColor({ tabId, color: '#c62828' });
    await chrome.action.setBadgeText({ tabId, text: String(entry.count) });
  } catch { /* the tab is already gone */ }
}

chrome.runtime.onMessage.addListener((msg, sender) => {
  const tab = sender.tab;
  if (!tab) return;
  ready.then(() => {
    if (msg.type === 'blocked' && hostOf(msg.url)) recordBlocked(tab.id, msg.url);
    if (msg.type === 'gesture') {
      state.gestures[tab.id] = { links: msg.links, anyTab: msg.anyTab, site: siteOf(tab.url), at: Date.now() };
      save();
    }
  });
});

// 'allow', 'block', or 'wait' when the tab may still go somewhere else.
function judge(url, gesture) {
  if (!hostOf(url)) return 'wait';
  if (matchesClickedLink(url, gesture.links, gesture.site) || isTrustedHost(url)) return 'allow';
  return siteOf(url) === gesture.site ? 'wait' : 'block';
}

function closePopup(tabId, openerId, url) {
  watched.delete(tabId);
  chrome.tabs.remove(tabId).catch(() => {});
  recordBlocked(openerId, url);
}

chrome.webNavigation.onCreatedNavigationTarget.addListener(async ({ sourceTabId, tabId, url }) => {
  await ready;
  const gesture = state.gestures[sourceTabId];
  // No record of a click (e.g. a PDF): leave the tab alone.
  if (!settings.enabled || !gesture?.site || gesture.anyTab) return;
  if (settings.allowed.includes(gesture.site)) return;
  const verdict = judge(url, gesture);
  if (verdict === 'block') closePopup(tabId, sourceTabId, url);
  if (verdict === 'wait') watched.set(tabId, { openerId: sourceTabId, gesture });
});

async function checkWatched({ tabId, frameId, url }, committed) {
  if (frameId !== 0) return;
  await ready;
  const popup = watched.get(tabId);
  if (!popup) return;
  const verdict = judge(url, popup.gesture);
  if (verdict === 'block') closePopup(tabId, popup.openerId, url);
  // It landed on a real page, so what happens next is normal browsing.
  else if (committed && hostOf(url)) watched.delete(tabId);
}
chrome.webNavigation.onBeforeNavigate.addListener((d) => checkWatched(d, false));
chrome.webNavigation.onCommitted.addListener(async (d) => {
  checkWatched(d, true);
  if (d.frameId !== 0) return;
  await ready;
  // New page in this tab: start counting again. A click from a moment ago is
  // kept, because some pages open a popup while they navigate away.
  delete state.blocked[d.tabId];
  if (Date.now() - state.gestures[d.tabId]?.at > 5000) delete state.gestures[d.tabId];
  save();
});

chrome.tabs.onRemoved.addListener(async (tabId) => {
  await ready;
  watched.delete(tabId);
  delete state.gestures[tabId];
  delete state.blocked[tabId];
  save();
});
