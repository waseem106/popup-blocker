# Popup & Ad Blocker

A small Chrome extension that stops pages from opening unwanted tabs and blocks common ad networks. Plain JavaScript, no build step, and no data leaves your browser.

## Install

1. Download or clone this repository and keep the folder somewhere permanent.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose this folder.
4. Refresh any tabs that were already open.

## What it does

- **Blocks** tabs a page opens to a different website without you choosing them, invisible links covering the page, and requests to a built-in list of ad networks.
- **Allows** links you click, tabs on the same website, and common login and payment windows.
- **Icon menu:** shows what was blocked, opens something blocked by mistake, allows a site, or turns blocking off.

## Files

| File | Purpose |
|---|---|
| `page-guard.js` | Runs inside the page and stops popups before a tab appears |
| `content.js` | Tracks what you really clicked and decides what is allowed |
| `background.js` | Closes popups that slip through; handles the count and settings |
| `common.js` | Shared helpers and the list of trusted login and payment sites |
| `rules.json` | Ad networks to block |
| `popup.html`, `popup.js` | The icon menu |

## Limits

- Does not block YouTube video ads, and catches fewer ads than uBlock Origin.
- Does not stop a site from sending the current tab to an ad.
- Less common login or payment windows may be blocked; open them from the icon menu or allow the site.
