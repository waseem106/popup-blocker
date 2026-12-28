// Shared by the background worker, content script and toolbar menu.

// Login and payment windows that are always allowed to open.
const TRUSTED_HOSTS = [
  'accounts.google.com', 'appleid.apple.com', 'login.microsoftonline.com',
  'login.live.com', 'www.facebook.com', 'github.com', 'www.paypal.com',
  'checkout.stripe.com', 'hooks.stripe.com',
];

function hostOf(url) {
  try {
    const u = new URL(url);
    return /^https?:$/.test(u.protocol) ? u.hostname : '';
  } catch {
    return '';
  }
}

// "video.example.co.uk" -> "example.co.uk". An approximation: it does not use
// the full public suffix list, so e.g. all *.github.io count as one site.
function siteOf(url) {
  const host = hostOf(url);
  if (/^[\d.]+$/.test(host) || host.includes(':')) return host;
  const parts = host.split('.');
  const twoPartSuffix = parts.length > 2 && parts.at(-1).length === 2 &&
    /^(co|com|org|net|gov|edu|ac)$/.test(parts.at(-2));
  return parts.slice(twoPartSuffix ? -3 : -2).join('.');
}

function isTrustedHost(url) {
  return TRUSTED_HOSTS.includes(hostOf(url));
}

// Did the user pick this address themselves? `links` are the addresses of the
// link or form they last clicked.
function matchesClickedLink(url, links, topSite) {
  const site = siteOf(url);
  return links.some((link) =>
    link === url || (site !== topSite && siteOf(link) === site));
}
