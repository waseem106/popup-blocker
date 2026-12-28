// Runs inside the page itself, so it can stop a popup before a tab appears.
// It holds no settings: click-guard.content.ts answers each question.

export default defineContentScript({
  matches: ["<all_urls>"],
  runAt: "document_start",
  allFrames: true,
  matchOriginAsFallback: true,
  world: "MAIN",
  main: guard
})

function guard() {
  const { CustomEvent: PageEvent, URL: PageURL } = window
  const dispatch = EventTarget.prototype.dispatchEvent
  const closest = Element.prototype.closest

  function allowed(url: string): boolean {
    let full: string
    try {
      full = new PageURL(url, document.baseURI).href
    } catch {
      return true
    }
    return dispatch.call(window, new PageEvent("popup-blocker-ask", { detail: full, cancelable: true }))
  }

  function opensNewTab(target?: string | null): boolean {
    if (!target || /^_(self|parent|top)$/i.test(target)) return false
    const frames = document.querySelectorAll<HTMLIFrameElement>("iframe[name],frame[name]")
    return ![...frames].some((f) => f.name === target)
  }

  const open = window.open
  window.open = function (this: Window | undefined, ...args: Parameters<typeof open>) {
    const [url, target] = args
    const newTab = opensNewTab(target === undefined ? "_blank" : String(target))
    if (url && newTab && !allowed(String(url))) return null
    return open.apply(this ?? window, args)
  }

  function linkBlocked(el: EventTarget, event?: MouseEvent): boolean {
    const link = el instanceof Element && closest.call(el, "a[href],area[href]")
    if (!link) return false
    const target = link.getAttribute("target") || document.querySelector<HTMLBaseElement>("base[target]")?.target
    const newTab = opensNewTab(target) || event?.ctrlKey || event?.metaKey || event?.shiftKey
    return !!newTab && !allowed(link.getAttribute("href") ?? "")
  }

  const click = HTMLElement.prototype.click
  HTMLElement.prototype.click = function () {
    if (!linkBlocked(this)) click.call(this)
  }

  EventTarget.prototype.dispatchEvent = function (event) {
    if (event?.type === "click" && linkBlocked(this, event as MouseEvent)) return false
    return dispatch.call(this, event)
  }

  function formBlocked(form: HTMLFormElement): boolean {
    return opensNewTab(form.getAttribute("target")) && !allowed(form.getAttribute("action") || location.href)
  }

  const { submit, requestSubmit } = HTMLFormElement.prototype
  HTMLFormElement.prototype.submit = function () {
    if (!formBlocked(this)) submit.call(this)
  }
  HTMLFormElement.prototype.requestSubmit = function (...args) {
    if (!formBlocked(this)) requestSubmit.apply(this, args)
  }
}
