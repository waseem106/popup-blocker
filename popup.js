const $ = (id) => document.getElementById(id);

(async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const site = siteOf(tab?.url ?? '');
  const { enabled, allowed } = await chrome.storage.local.get({ enabled: true, allowed: [] });
  const { blocked } = await chrome.storage.session.get({ blocked: {} });

  $('enabled').checked = enabled;
  $('enabled').onchange = (e) => chrome.storage.local.set({ enabled: e.target.checked });

  $('site-row').style.display = site ? '' : 'none';
  $('site').textContent = site;
  $('allow').checked = allowed.includes(site);
  $('allow').onchange = async (e) => {
    const { allowed } = await chrome.storage.local.get({ allowed: [] });
    const others = allowed.filter((s) => s !== site);
    chrome.storage.local.set({ allowed: e.target.checked ? [...others, site] : others });
  };

  const { count, urls } = blocked[tab?.id] ?? { count: 0, urls: [] };
  $('count').textContent = count
    ? `${count} popup${count === 1 ? '' : 's'} blocked on this page`
    : 'No popups blocked on this page';

  for (const url of urls) {
    const item = document.createElement('li');
    const name = document.createElement('span');
    name.textContent = hostOf(url);
    name.title = url;
    const button = document.createElement('button');
    button.textContent = 'Open';
    button.onclick = () => chrome.tabs.create({ url, openerTabId: tab.id });
    item.append(name, button);
    $('list').append(item);
  }
})();
