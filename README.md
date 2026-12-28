# Popup & Ad Blocker

A Chrome extension that stops pages from opening unwanted tabs and blocks common ad networks. Built with [WXT](https://wxt.dev), React and TypeScript (Manifest V3). No data leaves your browser.

<img src="docs/menu.png" width="340" alt="The extension menu: a dial showing 2 popups blocked, a switch to allow the site, and the blocked address with an Open button">

## Install

1. [Download popup-ad-blocker.zip](https://github.com/waseem106/popup-blocker/releases/latest/download/popup-ad-blocker.zip) and unzip it. Keep the folder somewhere permanent, because Chrome runs the extension from it.
2. Open `chrome://extensions` and turn on **Developer mode** (top right).
3. Click **Load unpacked** and choose the unzipped folder (the one containing `manifest.json`).
4. Refresh any tabs that were already open.

Chrome will say the extension can read data on all websites. It needs that to catch popups on any site; nothing is collected or sent anywhere.

**To update:** download the new ZIP, replace the files in the same folder, and press the reload arrow on `chrome://extensions`. Your settings are kept.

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

You need [Node.js](https://nodejs.org) and [pnpm](https://pnpm.io). Run `pnpm install` once. `pnpm build` puts the extension in `.output/chrome-mv3`.

| Command | Purpose |
|---|---|
| `pnpm dev` | Opens a browser with the extension and reloads it as you edit |
| `pnpm build` | Builds the extension |
| `pnpm typecheck` | Checks the types |
| `pnpm zip` | Packages the extension as a ZIP |

## Limits

- Does not block YouTube video ads, and catches fewer ads than uBlock Origin.
- Does not stop a site from sending the current tab to an ad.
- Less common login or payment windows may be blocked; open them from the menu or allow the site.
