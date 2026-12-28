import { hostOf, isTrustedHost, matchesClickedLink, siteOf } from "@/lib/site"
import { getSettings, settingsChanged, type Message } from "@/lib/storage"

// Knows the settings and what the user really clicked, decides on popups.

export default defineContentScript({
  matches: ["<all_urls>"],
  runAt: "document_start",
  allFrames: true,
  matchOriginAsFallback: true,
  main: guard
})

function guard() {
  const ancestors = location.ancestorOrigins
  const topSite = siteOf(ancestors?.[ancestors.length - 1] ?? location.href)
  let active = true
  let links: string[] = []
  let linksAt = 0

  async function loadSettings() {
    const { enabled, allowed } = await getSettings()
    active = enabled && !allowed.includes(topSite)
  }
  loadSettings()
  chrome.storage.onChanged.addListener((changes, area) => {
    if (settingsChanged(changes, area)) loadSettings()
  })

  // Throws if the extension was reloaded while this page stayed open.
  function send(message: Message) {
    try {
      chrome.runtime.sendMessage(message).catch(() => {})
    } catch {
      active = false
    }
  }

  // --- Questions from page-guard.content.ts ---
  window.addEventListener(
    "popup-blocker-ask",
    (e) => {
      const url = String((e as CustomEvent).detail)
      if (!active || !topSite || !hostOf(url)) return
      if (siteOf(url) === topSite || isTrustedHost(url)) return
      if (Date.now() - linksAt < 3000 && matchesClickedLink(url, links, topSite)) return
      e.preventDefault()
      send({ type: "blocked", url })
    },
    true
  )

  // --- What did the user click? ---
  type Target = { link?: HTMLElement; url?: string }

  function resolve(href: string | null): string | undefined {
    try {
      return new URL(href ?? "", document.baseURI).href
    } catch {
      return undefined
    }
  }

  function clicked(event: Event): Target {
    const path = event.composedPath().filter((n): n is HTMLElement => n instanceof Element)
    const link = path.find((n) => n.matches("a[href],area[href]"))
    if (link) return { link, url: resolve(link.getAttribute("href")) }
    const button = path.find((n) => n.matches("button,input")) as HTMLButtonElement | undefined
    if (button?.form) {
      const action = button.getAttribute("formaction") || button.form.getAttribute("action")
      return { url: resolve(action || location.href) }
    }
    return {}
  }

  // A link that covers a big part of the window but shows nothing.
  function isInvisibleOverlay(link: HTMLElement): boolean {
    const r = link.getBoundingClientRect()
    const width = Math.min(r.right, innerWidth) - Math.max(r.left, 0)
    const height = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)
    if (width <= 0 || height <= 0 || width * height < innerWidth * innerHeight * 0.3) return false

    let opacity = 1
    for (let el: Element | null = link; el; el = el.parentElement) {
      opacity *= Number(getComputedStyle(el).opacity)
    }
    if (opacity < 0.1) return true

    return (
      !link.textContent?.trim() &&
      !link.title &&
      !link.ariaLabel &&
      !link.querySelector("img,svg,video,canvas,picture,iframe") &&
      ![link, ...link.querySelectorAll("*")].some((el) => getComputedStyle(el).backgroundImage !== "none")
    )
  }

  function isTrap({ link, url }: Target): boolean {
    return !!link && !!url && !!hostOf(url) && siteOf(url) !== topSite && isInvisibleOverlay(link)
  }

  function setLinks(next: string[], anyTab = false) {
    links = next
    linksAt = Date.now()
    send({ type: "gesture", links, anyTab })
  }

  function onPress(e: Event) {
    if (!e.isTrusted || (e instanceof KeyboardEvent && e.key !== "Enter")) return
    const target = clicked(e)
    setLinks(target.url && !isTrap(target) ? [target.url] : [])
  }

  function onClick(e: Event) {
    if (!e.isTrusted || !active) return
    const target = clicked(e)
    const { link, url } = target
    if (!url) return
    if (link && isTrap(target)) {
      e.preventDefault()
      e.stopImmediatePropagation()
      link.style.setProperty("pointer-events", "none", "important")
      send({ type: "blocked", url })
      return
    }
    // Search engines swap a link for their own redirect address while it is
    // being pressed. Accept that, but not a swap to an unrelated site.
    if (links.length && !links.includes(url) && [topSite, ...links.map(siteOf)].includes(siteOf(url))) {
      setLinks([...links, url])
    }
  }

  window.addEventListener("pointerdown", onPress, true)
  window.addEventListener("keydown", onPress, true)
  window.addEventListener("click", onClick, true)
  window.addEventListener("auxclick", onClick, true)
  // Anything picked from the right-click menu is the user's own choice.
  window.addEventListener("contextmenu", (e) => e.isTrusted && setLinks([], true), true)
}
