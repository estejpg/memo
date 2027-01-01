# Memo

Memo is a lightweight Chrome extension that adds a small Markdown notebook to every page. It opens as a quiet companion chip, expands when you need space, and keeps the same notes in every tab.

## Features

- Floating notebook on every page, and a full-page notebook you open from the toolbar popup. Your new tab page is left alone
- Multiple notes with search, and the open note follows you between tabs
- Press and hold the Memo button to see your six most recent notes as cards. Hold a card to read the whole note, or click it to open it
- Edit and preview modes, with checklists you can tick in the preview
- Formatting tools, `⌘B` / `⌘I` / `⌘K` (`Ctrl` on Windows and Linux), and lists that continue on Enter
- Undo for deleted notes, and a Recently deleted list that keeps them for 30 days
- Export and import a backup from the full page
- Light and dark themes, and adjustable text size
- Hide Memo everywhere or on one site from the toolbar popup
- `Ctrl+Shift+L` opens and closes Memo. Change it at `chrome://extensions/shortcuts`. With the Memo button focused, the Up arrow shows recent notes

## Privacy

Notes stay in this browser, in `chrome.storage.local`. Nothing is sent anywhere. The notebook is rendered in a closed shadow root, so the pages you visit cannot read your notes or see what you type.

Uninstalling Memo deletes its notes, so export a backup first.

## Local development

1. Open `chrome://extensions` and enable Developer mode.
2. Choose **Load unpacked** and select this folder.
3. After changing code, reload the extension and then the page.

`index.html` opens directly in a browser for a quick look at the interface.

There is no build step, and the extension has no dependencies. Tests need Node 22 or later:

```sh
npm install
npx playwright install chromium
npm test          # unit and browser tests
npm run package   # dist/memo-<version>.zip
```

## Structure

| File | Purpose |
| --- | --- |
| `src/store.js` | Saves, syncs, migrates and restores notes |
| `src/markdown.js` | Renders the preview safely |
| `src/editor.js` | Formatting and list editing |
| `src/guard.js` | Keeps typing and focus private from the page |
| `src/app.js` | The notebook interface |
| `src/styles.js`, `src/icons.js` | Its look |
| `background.js` | Keyboard shortcut, migration and clean-up |

### How notes are stored

Each note has its own `memo:note:<id>` key, so a tab only writes the note it changed. If the same note was edited in two places at once, both versions are kept. Notes from version 1.1 are copied over on the first run, and the original `memoState` value is left in place as a backup.
