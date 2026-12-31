// Styles for the shadow root. The token names and values match Piko's, so both
// extensions read as one family.
(function (root) {
  "use strict";

  const Memo = root.Memo || (root.Memo = {});

  Memo.css = `
:host {
  all: initial !important;
  display: block !important;
  position: fixed !important;
  z-index: 2147483647 !important;
  inset: 0 auto auto 0 !important;
  width: 0 !important;
  height: 0 !important;
}

.memo {
  --page: #ffffff;
  --surface: #f5f5f5;
  --text: #111111;
  --muted: #666666;
  --border: #e8e8e8;
  --glass: rgba(255, 255, 255, 0.92);
  --link: #1f63c4;
  --mark: #fff1a8;
  --mark-text: #2c2814;
  --warning: #8a5800;
  --shadow: 0 18px 48px rgba(0, 0, 0, 0.16), 0 2px 8px rgba(0, 0, 0, 0.06);
  --shadow-small: 0 4px 16px rgba(0, 0, 0, 0.1);
  --font: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  --ease-out: cubic-bezier(0.23, 1, 0.32, 1);
  color-scheme: light;
  color: var(--text);
  font: 400 13px/1.4 var(--font);
  -webkit-font-smoothing: antialiased;
}

.memo[data-theme="dark"] {
  --page: #141414;
  --surface: #212121;
  --text: #eeeeee;
  --muted: #a3a3a3;
  --border: #2c2c2c;
  --glass: rgba(20, 20, 20, 0.92);
  --link: #82beff;
  --warning: #dcae52;
  --shadow: 0 18px 48px rgba(0, 0, 0, 0.5), 0 2px 8px rgba(0, 0, 0, 0.3);
  --shadow-small: 0 4px 16px rgba(0, 0, 0, 0.36);
  color-scheme: dark;
}

*, *::before, *::after { box-sizing: border-box; }
button, input, textarea { margin: 0; font: inherit; color: inherit; letter-spacing: inherit; }
button { padding: 0; border: 0; background: none; cursor: pointer; }
svg { display: block; width: 18px; height: 18px; flex: none; }
[hidden] { display: none !important; }

:focus-visible { outline: 2px solid var(--text); outline-offset: 1px; }

/* Chip */

.chip {
  position: fixed;
  bottom: 16px;
  left: calc(50% - 42px);
  width: 84px;
  height: 30px;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: var(--glass);
  box-shadow: var(--shadow-small);
  color: var(--muted);
  font-size: 13px;
  font-weight: 500;
  transform: translateX(var(--dock-shift, 0px));
  transition: opacity 150ms ease, color 150ms ease, transform 220ms var(--ease-out), visibility 0s;
}

.chip:active { transform: translateX(var(--dock-shift, 0px)) scale(0.97); }
.memo[data-open] .chip { visibility: hidden; opacity: 0; }

/* Panel. It grows out of the chip and leaves faster than it arrives. */

.panel {
  position: fixed;
  right: 0;
  bottom: 16px;
  left: 0;
  display: flex;
  flex-direction: column;
  width: min(620px, calc(100vw - 24px));
  height: min(560px, calc(100vh - 32px));
  margin-inline: auto;
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: 16px;
  background: var(--page);
  box-shadow: var(--shadow);
  opacity: 0;
  visibility: hidden;
  transform: translateY(8px) scale(0.97);
  transform-origin: 50% 100%;
  transition: opacity 120ms ease, transform 160ms var(--ease-out), visibility 0s 160ms;
}

.memo[data-open] .panel {
  opacity: 1;
  visibility: visible;
  transform: none;
  transition: opacity 160ms ease, transform 240ms var(--ease-out), visibility 0s;
}

.memo[data-view="full"] .panel,
.memo[data-view="page"] .panel {
  inset: 0;
  width: 100vw;
  height: 100vh;
  border: 0;
  border-radius: 0;
  box-shadow: none;
}

/* Keyboard actions happen many times a day and should feel immediate. */
.memo[data-instant] .panel, .memo[data-instant] .chip, .memo[data-instant] .list { transition: none !important; }

/* Shared controls */

.tool {
  display: inline-grid;
  place-items: center;
  flex: none;
  min-width: 32px;
  height: 32px;
  border-radius: 8px;
  color: var(--muted);
  transition: background-color 120ms ease, color 120ms ease, transform 120ms var(--ease-out);
}

.tool:active { transform: scale(0.97); }
.tool[aria-pressed="true"], .tool[aria-expanded="true"] { background: var(--surface); color: var(--text); }
.tool:disabled { opacity: 0.4; cursor: default; }

.text-button {
  height: 32px;
  padding: 0 10px;
  border-radius: 8px;
  color: var(--muted);
  transition: background-color 120ms ease, color 120ms ease, transform 120ms var(--ease-out);
}

.text-button:active { transform: scale(0.97); }

@media (hover: hover) and (pointer: fine) {
  .chip:hover { color: var(--text); }
  .tool:hover:not(:disabled), .text-button:hover { background: var(--surface); color: var(--text); }
  .row:hover { background: var(--surface); }
}

.group { display: flex; align-items: center; gap: 2px; }

/* Header */

.head {
  display: flex;
  align-items: center;
  gap: 6px;
  flex: none;
  height: 52px;
  padding: 0 10px;
  border-bottom: 1px solid var(--border);
}

.title {
  flex: 1;
  min-width: 0;
  height: 32px;
  padding: 0 6px;
  border: 0;
  border-radius: 6px;
  background: none;
  font-size: 15px;
  font-weight: 600;
  text-overflow: ellipsis;
}

.title::placeholder, .editor::placeholder, .search::placeholder { color: var(--muted); opacity: 1; }

/* Body */

.body { position: relative; display: flex; flex: 1; min-height: 0; }
.sheet { display: flex; flex: 1; flex-direction: column; min-width: 0; }

.format {
  display: flex;
  align-items: center;
  gap: 2px;
  flex: none;
  padding: 6px 10px;
  overflow-x: auto;
  scrollbar-width: none;
}

.format .tool { font-weight: 600; }
.format .tool svg { width: 17px; height: 17px; }
.format i, .format u, .format s { font-size: 14px; }
.format i { font-style: italic; }
.format mark { padding: 0 4px; border-radius: 3px; background: var(--mark); color: var(--mark-text); }
.format .gap { flex: none; width: 1px; height: 16px; margin: 0 5px; background: var(--border); }

.editor, .preview {
  flex: 1;
  width: 100%;
  min-height: 0;
  overflow: auto;
  padding: 10px max(20px, calc(50% - 340px)) 28px;
  border: 0;
  outline: none;
  background: none;
  font-size: var(--text-size, 16px);
  line-height: 1.6;
}

.editor { display: block; resize: none; }
.preview { overflow-wrap: anywhere; padding-top: 18px; }
.preview:focus-visible { outline: 2px solid var(--text); outline-offset: -4px; border-radius: 10px; }

.preview > * { margin: 0 0 0.85em; }
.preview h1, .preview h2, .preview h3, .preview h4, .preview h5, .preview h6 { font-weight: 650; line-height: 1.3; }
.preview h1 { font-size: 1.6em; }
.preview h2 { font-size: 1.3em; }
.preview h3 { font-size: 1.12em; }
.preview h4, .preview h5, .preview h6 { font-size: 1em; }
.preview ul, .preview ol { padding-left: 1.5em; }
.preview li { margin: 0.2em 0; }
.preview .task { list-style: none; margin-left: -1.5em; }
.preview .task label { display: flex; gap: 0.55em; align-items: baseline; cursor: pointer; }
.preview .task input { flex: none; width: 1em; height: 1em; margin: 0; accent-color: var(--text); transform: translateY(0.12em); }
.preview .task input:checked + span { color: var(--muted); text-decoration: line-through; }
.preview .task ul, .preview .task ol { margin-left: 1.5em; }
.preview blockquote { padding-left: 14px; border-left: 3px solid var(--border); color: var(--muted); }
.preview code { padding: 0.12em 0.35em; border-radius: 4px; background: var(--surface); font: 0.9em ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
.preview pre { overflow: auto; padding: 14px; border-radius: 10px; background: var(--surface); }
.preview pre code { padding: 0; background: none; }
.preview a { color: var(--link); text-underline-offset: 2px; }
.preview mark { padding: 0 0.16em; border-radius: 3px; background: var(--mark); color: var(--mark-text); }
.preview hr { height: 1px; border: 0; background: var(--border); }
.preview strong { font-weight: 650; }
.empty { color: var(--muted); }

/* Notes list. A popover in the floating panel, a sidebar when there is room. */

.list {
  position: absolute;
  z-index: 2;
  top: 6px;
  left: 10px;
  display: flex;
  flex-direction: column;
  width: min(300px, calc(100% - 20px));
  max-height: calc(100% - 12px);
  border: 1px solid var(--border);
  border-radius: 12px;
  background: var(--page);
  box-shadow: var(--shadow);
  opacity: 0;
  visibility: hidden;
  transform: scale(0.97);
  transform-origin: 16px 0;
  transition: opacity 100ms ease, transform 100ms var(--ease-out), visibility 0s 100ms;
}

.memo[data-list] .list {
  opacity: 1;
  visibility: visible;
  transform: none;
  transition: opacity 120ms ease, transform 160ms var(--ease-out), visibility 0s;
}

.search {
  flex: none;
  height: 34px;
  margin: 8px;
  padding: 0 10px;
  border: 1px solid transparent;
  border-radius: 8px;
  background: var(--surface);
}

.search:focus-visible { outline: none; border-color: var(--text); }
.search::-webkit-search-cancel-button { display: none; }

.rows { flex: 1; min-height: 0; overflow-y: auto; margin: 0; padding: 0 8px 8px; list-style: none; }

.row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 1px 10px;
  width: 100%;
  padding: 8px 10px;
  border-radius: 8px;
  text-align: left;
}

.row[aria-current="true"] { background: var(--surface); }
.row strong { overflow: hidden; font-weight: 550; text-overflow: ellipsis; white-space: nowrap; }
.row time { color: var(--muted); font-size: 12px; line-height: 18px; }
.row span { grid-column: 1 / -1; overflow: hidden; min-height: 17px; color: var(--muted); font-size: 12px; text-overflow: ellipsis; white-space: nowrap; }
.row:focus-visible { outline-offset: -2px; }

.label { padding: 12px 10px 4px; color: var(--muted); font-size: 12px; }
.trashed { display: flex; align-items: center; gap: 8px; padding-left: 10px; color: var(--muted); }
.trashed span { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.nothing { padding: 10px; color: var(--muted); }
.backup { display: flex; gap: 2px; flex: none; padding: 6px 8px; border-top: 1px solid var(--border); }

@media (min-width: 760px) {
  .memo[data-view="full"] .list, .memo[data-view="page"] .list {
    position: static;
    width: 264px;
    max-height: none;
    flex: none;
    border: 0;
    border-right: 1px solid var(--border);
    border-radius: 0;
    box-shadow: none;
    opacity: 1;
    visibility: inherit;
    transform: none;
    transition: none;
  }
  .memo[data-view="full"] [data-action="list"], .memo[data-view="page"] [data-action="list"] { display: none; }
  .memo[data-view="full"] .title, .memo[data-view="page"] .title { padding-left: 10px; }
}

/* Footer */

.foot {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: none;
  height: 44px;
  padding: 0 10px 0 8px;
  border-top: 1px solid var(--border);
  color: var(--muted);
}

.status { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; }
.memo[data-view="page"] .status { padding-left: 8px; }
.status[data-tone="error"] { color: var(--warning); }
.size { min-width: 32px; font-size: 12px; font-variant-numeric: tabular-nums; text-align: center; }

/* Messages */

.notice {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: none;
  padding: 8px 10px 8px 16px;
  border-bottom: 1px solid var(--border);
  background: var(--surface);
}

.notice span { flex: 1; }

.toast {
  position: absolute;
  z-index: 3;
  right: 0;
  bottom: 56px;
  left: 0;
  display: flex;
  align-items: center;
  gap: 4px;
  width: max-content;
  max-width: calc(100% - 24px);
  margin-inline: auto;
  padding: 4px 4px 4px 14px;
  border-radius: 999px;
  background: var(--text);
  color: var(--page);
  opacity: 0;
  visibility: hidden;
  transform: translateY(8px);
  transition: opacity 120ms ease, transform 160ms var(--ease-out), visibility 0s 160ms;
}

.toast[data-show] { opacity: 1; visibility: inherit; transform: none; transition: opacity 160ms ease, transform 220ms var(--ease-out), visibility 0s; }
.toast span { padding-right: 10px; line-height: 28px; }
.toast button { height: 28px; padding: 0 12px; border-radius: 999px; background: color-mix(in srgb, var(--page) 18%, transparent); font-weight: 600; transition: transform 120ms var(--ease-out); }
.toast button:active { transform: scale(0.97); }
.toast button:focus-visible { outline-color: var(--page); outline-offset: -4px; }

@media (max-width: 520px) {
  .leave { display: none; }
  .status { padding-left: 8px; }
}

/* Keep the fades, drop the movement. */
@media (prefers-reduced-motion: reduce) {
  .panel, .memo[data-open] .panel, .list, .memo[data-list] .list, .toast, .toast[data-show] { transform: none; transition-duration: 120ms, 0s, 0s; }
  .chip, .tool, .text-button, .toast button { transition-property: opacity, color, background-color; }
  .tool:active, .text-button:active, .toast button:active { transform: none; }
}

@media print { :host { display: none !important; } }
`;
})(globalThis);
