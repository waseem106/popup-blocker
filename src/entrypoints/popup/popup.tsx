import { useEffect, useState } from "react"

import { hostOf, siteOf } from "@/lib/site"
import {
  DEFAULT_SETTINGS, getSettings,
  type BlockedOnTab, type SessionState, type Settings
} from "@/lib/storage"

import { Dial } from "./dial"
import { Switch } from "./switch"

type View = { tab?: chrome.tabs.Tab; settings: Settings; blocked: BlockedOnTab; total: number }

async function loadView(): Promise<View> {
  const [[tab], settings, session, local] = await Promise.all([
    chrome.tabs.query({ active: true, currentWindow: true }),
    getSettings(),
    chrome.storage.session.get({ blocked: {} }) as Promise<Pick<SessionState, "blocked">>,
    chrome.storage.local.get({ total: 0 })
  ])
  const blocked = session.blocked[tab?.id ?? -1] ?? { count: 0, urls: [] }
  return { tab, settings, blocked, total: local.total as number }
}

export default function Popup() {
  const [view, setView] = useState<View>()
  const [needsReload, setNeedsReload] = useState(false)

  useEffect(() => {
    const refresh = () => { loadView().then(setView) }
    refresh()
    chrome.storage.onChanged.addListener(refresh)
    return () => chrome.storage.onChanged.removeListener(refresh)
  }, [])

  if (!view) return <main className="popup" />

  const { tab, blocked, total } = view
  const { enabled, allowed } = view.settings ?? DEFAULT_SETTINGS
  const site = siteOf(tab?.url ?? "")
  const siteAllowed = allowed.includes(site)
  const active = enabled && !!site && !siteAllowed

  const status = !enabled
    ? "Popups and ads can open on every site"
    : !site
      ? "Blocking works on websites, not on this page"
      : siteAllowed
        ? "You allow popups and ads here"
        : "Popups and ads are blocked here"

  function change(next: Partial<Settings>) {
    chrome.storage.local.set(next)
    setNeedsReload(!!site)
  }

  function reload() {
    if (tab?.id !== undefined) chrome.tabs.reload(tab.id)
    setNeedsReload(false)
  }

  return (
    <main className={active ? "popup" : "popup resting"}>
      <header>
        <h1>Popup &amp; Ad Blocker</h1>
        <Switch label="Blocking" checked={enabled} onChange={(on) => change({ enabled: on })} />
      </header>

      <Dial count={blocked.count} active={active} word={enabled ? (siteAllowed ? "Allowed" : "Ready") : "Off"} />

      <section className="status">
        {site && <p className="site">{site}</p>}
        {needsReload ? (
          <p className="notice" role="status">
            Reload the page to finish
            <button className="pill" onClick={reload}>Reload</button>
          </p>
        ) : (
          <p>{status}</p>
        )}
      </section>

      {site && enabled && (
        <div className="row">
          <span>Allow popups and ads on this site</span>
          <Switch
            label="Allow popups and ads on this site"
            hideLabel
            checked={siteAllowed}
            onChange={(on) => change({ allowed: on ? [...allowed, site] : allowed.filter((s) => s !== site) })}
          />
        </div>
      )}

      {blocked.urls.length > 0 && (
        <section className="list">
          <h2>Blocked on this page</h2>
          <ul>
            {blocked.urls.map((url) => (
              <li key={url}>
                <span title={url}>{hostOf(url)}</span>
                <button
                  className="pill"
                  aria-label={`Open ${hostOf(url)}`}
                  onClick={() => chrome.tabs.create({ url, openerTabId: tab?.id })}>
                  Open
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <footer>
        <b>{total.toLocaleString()}</b> {total === 1 ? "popup" : "popups"} blocked in total
      </footer>
    </main>
  )
}
