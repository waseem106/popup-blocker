# Popup & Ad Blocker

A Chrome extension that stops pages from opening unwanted tabs and blocks common ad networks. Built with [WXT](https://wxt.dev), React and TypeScript (Manifest V3). No data leaves your browser.

## Install

You need [Node.js](https://nodejs.org) and [pnpm](https://pnpm.io).

```sh
pnpm install
pnpm build
```

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and choose the `.output/chrome-mv3` folder.
3. Refresh any tabs that were already open.

## What it does

- **Blocks** tabs a page opens to a different website without you choosing them, invisible links covering the page, and requests to a built-in list of ad networks.
- **Allows** links you click, tabs on the same website, and common login and payment windows.
- **Menu:** shows what was blocked, opens something blocked by mistake, allows a site, or turns blocking off.

## How it works

| File | Purpose |
|---|---|
| `src/entrypoints/page-guard.content.ts` | Runs inside the page and stops popups before a tab appears |
| `src/entrypoints/click-guard.content.ts` | Tracks what you really clicked and decides what is allowed |
| `src/entrypoints/background.ts` | Closes popups that slip through; handles the counts and ad rules |
| `src/entrypoints/popup/` | The menu, in React |
| `src/lib/` | Site matching, trusted login and payment sites, storage types |
| `public/rules.json` | Ad networks to block |

## Development

| Command | Purpose |
|---|---|
| `pnpm dev` | Opens a browser with the extension and reloads it as you edit |
| `pnpm typecheck` | Checks the types |
| `pnpm zip` | Packages the extension as a ZIP |

## Limits

- Does not block YouTube video ads, and catches fewer ads than uBlock Origin.
- Does not stop a site from sending the current tab to an ad.
- Less common login or payment windows may be blocked; open them from the menu or allow the site.
