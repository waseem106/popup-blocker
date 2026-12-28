// Login and payment windows that are always allowed to open.
const TRUSTED_HOSTS = [
  "accounts.google.com",
  "appleid.apple.com",
  "login.microsoftonline.com",
  "login.live.com",
  "www.facebook.com",
  "github.com",
  "www.paypal.com",
  "checkout.stripe.com",
  "hooks.stripe.com"
]

export function hostOf(url: string): string {
  try {
    const u = new URL(url)
    return /^https?:$/.test(u.protocol) ? u.hostname : ""
  } catch {
    return ""
  }
}

// "video.example.co.uk" -> "example.co.uk". An approximation: it does not use
// the full public suffix list, so e.g. all *.github.io count as one site.
export function siteOf(url: string): string {
  const host = hostOf(url)
  if (/^[\d.]+$/.test(host) || host.includes(":")) return host
  const parts = host.split(".")
  const twoPartSuffix = /\.(co|com|org|net|gov|edu|ac)\.[a-z]{2}$/.test(host)
  return parts.slice(twoPartSuffix ? -3 : -2).join(".")
}

export function isTrustedHost(url: string): boolean {
  return TRUSTED_HOSTS.includes(hostOf(url))
}

// Did the user pick this address themselves? `links` are the addresses of the
// link or form they last clicked.
export function matchesClickedLink(url: string, links: string[], topSite: string): boolean {
  const site = siteOf(url)
  return links.some((link) => link === url || (site !== topSite && siteOf(link) === site))
}
