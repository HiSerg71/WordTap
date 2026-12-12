# WordTap

Double-click a word to translate it. The result fades after 2.2 seconds. Hover to keep it visible. Drag over a phrase and click A → RU for a longer look. Press Escape to dismiss. Change language, turn off instant translation or pause WordTap from the extensions menu.

## Load locally

Open chrome://extensions or edge://extensions. Enable Developer mode, choose Load unpacked and select the folder containing manifest.json. Refresh existing tabs. Keep this folder in place.

## Scope and privacy

Works on ordinary HTTP and HTTPS pages with selectable text, including many text fields. Browser settings pages, store pages, images and some PDF viewers or custom editors are unsupported. The limit is 1,000 characters. Password inputs are excluded.

Double-clicking a word on a page sends it to Google automatically. Drag selections and text fields require a button click. The unofficial translate.googleapis.com endpoint may stop working or be rate limited. The last 64 translations per frame are cached in memory until the document unloads. Only preferences are saved to local storage.

No build or API key required.
