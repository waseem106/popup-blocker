// Runs inside the page itself, so it can stop a popup before a tab appears.
// It holds no settings: content.js answers each question.
(() => {
  const { CustomEvent, URL } = window;
  const dispatch = EventTarget.prototype.dispatchEvent;
  const closest = Element.prototype.closest;

  function allowed(url) {
    let full;
    try { full = new URL(url, document.baseURI).href; } catch { return true; }
    return dispatch.call(window, new CustomEvent('popup-blocker-ask', { detail: full, cancelable: true }));
  }

  function opensNewTab(target) {
    if (!target || /^_(self|parent|top)$/i.test(target)) return false;
    return ![...document.querySelectorAll('iframe[name],frame[name]')].some((f) => f.name === target);
  }

  const open = window.open;
  window.open = function (url, target, ...rest) {
    if (url && opensNewTab(target === undefined ? '_blank' : String(target)) && !allowed(String(url))) return null;
    return open.call(this ?? window, ...arguments);
  };

  function linkBlocked(el, event) {
    const link = el instanceof Element && closest.call(el, 'a[href],area[href]');
    if (!link) return false;
    const target = link.getAttribute('target') || document.querySelector('base[target]')?.target;
    const newTab = opensNewTab(target) || event?.ctrlKey || event?.metaKey || event?.shiftKey;
    return newTab && !allowed(link.getAttribute('href'));
  }

  const click = HTMLElement.prototype.click;
  HTMLElement.prototype.click = function () {
    if (!linkBlocked(this)) return click.call(this);
  };

  EventTarget.prototype.dispatchEvent = function (event) {
    if (event?.type === 'click' && linkBlocked(this, event)) return false;
    return dispatch.apply(this, arguments);
  };

  for (const name of ['submit', 'requestSubmit']) {
    const original = HTMLFormElement.prototype[name];
    HTMLFormElement.prototype[name] = function () {
      const blocked = opensNewTab(this.getAttribute('target')) && !allowed(this.getAttribute('action') || location.href);
      if (!blocked) return original.apply(this, arguments);
    };
  }
})();
