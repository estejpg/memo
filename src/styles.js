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
  --glide: cubic-bezier(0.32, 0.72, 0, 1);
  --shrink-ease: cubic-bezier(0.35, 0.35, 0.1, 1);
  /* Where the open panel sits. Closed, it is exactly the chip. */
  --w: min(620px, calc(100vw - 24px));
  --h: min(560px, calc(100vh - 32px));
  --gap: 16px;
  --radius: 16px;
  color-scheme: light;
  color: var(--text);
  font: 400 13px/1.4 var(--font);
  -webkit-font-smoothing: antialiased;
}

.memo[data-view="full"], .memo[data-view="page"] { --w: 100vw; --h: 100vh; --gap: 0px; --radius: 0px; }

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
  z-index: 1;
  bottom: 16px;
  left: calc(50% - 42px);
  width: 84px;
  height: 30px;
  border: 1px solid var(--border);
  border-radius: 15px;
  background: var(--glass);
  box-shadow: var(--shadow-small);
  color: var(--muted);
  font-size: 13px;
  font-weight: 500;
  user-select: none;
  -webkit-user-select: none;
  touch-action: manipulation;
  transform: translateX(var(--dock-shift, 0px));
  transition: opacity 120ms ease 200ms, color 150ms ease, transform 220ms var(--ease-out);
}

.chip:active { transform: translateX(var(--dock-shift, 0px)) scale(0.97); }
.memo[data-open] .chip { visibility: hidden; opacity: 0; transition: opacity 60ms ease, visibility 0s 60ms; }

/* Panel. It grows out of the chip and shrinks back into it. Only this one box
   changes size. What is inside (the face) keeps its layout and is scaled to match,
   so no text moves about on the way. Transitions, so it can turn back midway. */

.panel {
  position: fixed;
  right: 0;
  bottom: 16px;
  left: 0;
  width: 84px;
  height: 30px;
  margin-inline: auto;
  overflow: hidden;
  border-radius: 15px;
  background: var(--page);
  box-shadow: var(--shadow-small);
  visibility: hidden;
  pointer-events: none;
  transform: translateX(var(--dock-shift, 0px));
  transition-property: width, height, bottom, border-radius, box-shadow, transform, opacity, visibility;
  transition-duration: 320ms, 320ms, 320ms, 320ms, 320ms, 320ms, 160ms, 0s;
  transition-delay: 0s, 0s, 0s, 0s, 0s, 0s, 0s, 320ms;
  transition-timing-function: var(--shrink-ease);
}

/* With the chip turned off on this site there is nothing to land on. */
.chip[hidden] ~ .panel { opacity: 0; }

.memo[data-open] .panel {
  bottom: var(--gap);
  width: var(--w);
  height: var(--h);
  border-radius: var(--radius);
  box-shadow: var(--shadow);
  opacity: 1;
  visibility: visible;
  pointer-events: auto;
  transform: none;
  transition-duration: 340ms, 340ms, 340ms, 340ms, 340ms, 340ms, 100ms, 0s;
  transition-delay: 0s;
  transition-timing-function: var(--glide);
}

.memo[data-view="full"][data-open] .panel, .memo[data-view="page"] .panel { box-shadow: none; }

/* The outline is drawn on top, so it never changes the size of the face. */
.panel::after {
  content: "";
  position: absolute;
  z-index: 4;
  inset: 0;
  border: 1px solid var(--border);
  border-radius: inherit;
  pointer-events: none;
  transition: opacity 200ms ease;
}

.memo[data-view="full"][data-open] .panel::after, .memo[data-view="page"] .panel::after { opacity: 0; }

.face {
  position: absolute;
  top: 0;
  left: 50%;
  display: flex;
  flex-direction: column;
  width: var(--w);
  height: var(--h);
  margin-left: calc(var(--w) / -2);
  contain: layout paint;
  opacity: 0;
  transform: scale(var(--shrink, 0.14));
  transform-origin: 50% 0;
  transition: transform 320ms var(--shrink-ease), opacity 160ms ease 40ms;
}

.memo[data-open] .face {
  opacity: 1;
  transform: none;
  transition-property: transform, opacity, width, height, margin-left;
  transition-duration: 340ms, 160ms, 340ms, 340ms, 340ms;
  transition-delay: 0s;
  transition-timing-function: var(--glide), ease, var(--glide), var(--glide), var(--glide);
}

/* The keyboard shortcut is used many times a day and should feel immediate. */
.memo[data-instant] *, .memo[data-instant] *::after { transition: none !important; }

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
  .card:hover { box-shadow: inset 0 0 0 1px var(--border); }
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

/* In the full view the sidebar replaces this button, so it slides out of the way. */
.head [data-action="list"] {
  transition: background-color 120ms ease, color 120ms ease, transform 120ms var(--ease-out), margin-left 340ms var(--glide), opacity 160ms ease, visibility 0s;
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
  transition: padding-left 340ms var(--glide);
}

.title::placeholder, .editor::placeholder, .search::placeholder { color: var(--muted); opacity: 1; }

/* Body */

.body { position: relative; display: flex; flex: 1; min-height: 0; transition: padding-left 340ms var(--glide); }
.sheet { position: relative; z-index: 1; background: var(--page); display: flex; flex: 1; flex-direction: column; min-width: 0; }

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
  /* The sidebar keeps its shape until it has faded, then becomes the popover. */
  transition: opacity 100ms ease, transform 100ms var(--ease-out), visibility 0s 100ms,
    inset 0s 100ms allow-discrete, z-index 0s 100ms, width 0s 100ms, max-height 0s 100ms, border 0s 100ms, border-radius 0s 100ms, box-shadow 0s 100ms;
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
  .memo[data-view="full"] .body, .memo[data-view="page"] .body { padding-left: 264px; }
  .memo[data-view="full"] .list, .memo[data-view="page"] .list {
    inset: 0 auto 0 0;
    width: 264px;
    max-height: 100%;
    border-color: transparent var(--border) transparent transparent;
    border-width: 0 1px 0 0;
    /* Under the sheet, which slides over to uncover it. */
    z-index: 0;
    border-radius: 0;
    box-shadow: none;
    opacity: 1;
    visibility: inherit;
    transform: none;
    transition: opacity 160ms ease;
  }
  .memo[data-view="full"] [data-action="list"], .memo[data-view="page"] [data-action="list"] { margin-left: -38px; opacity: 0; visibility: hidden; }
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

/* Recent notes, shown by holding the chip. Holding a card shows the whole note. */

.peek, .glance {
  position: fixed;
  bottom: 56px;
  border: 1px solid var(--border);
  background: var(--page);
  box-shadow: var(--shadow);
  opacity: 0;
  visibility: hidden;
  user-select: none;
  -webkit-user-select: none;
  transition: opacity 100ms ease, transform 120ms var(--ease-out), visibility 0s 120ms;
}

.peek {
  z-index: 1;
  display: grid;
  grid-template-columns: repeat(var(--columns, 3), 160px);
  gap: 8px;
  padding: 8px;
  border-radius: 18px;
  transform: translateY(8px) scale(0.94);
}

.memo[data-peek] .peek, .memo[data-glance] .glance {
  opacity: 1;
  visibility: visible;
  transform: none;
  transition: opacity 120ms ease, transform 220ms var(--ease-out), visibility 0s;
}

.card {
  position: relative;
  display: flex;
  flex-direction: column;
  height: 124px;
  padding: 10px 12px;
  overflow: hidden;
  border-radius: 10px;
  background: var(--surface);
  text-align: left;
  touch-action: manipulation;
  transition: transform 160ms var(--ease-out);
}

.card:active { transform: scale(0.97); }
.card strong { flex: none; overflow: hidden; font-weight: 600; text-overflow: ellipsis; white-space: nowrap; }
.card .page { flex: 1; min-height: 0; margin: 4px 0 6px; overflow: hidden; color: var(--muted); font-size: 11px; line-height: 1.45; mask-image: linear-gradient(#000 60%, transparent); }
.card time { flex: none; color: var(--muted); font-size: 11px; }
.page > * { margin: 0 0 3px; }
.page h1, .page h2, .page h3, .page h4, .page h5, .page h6 { font-size: inherit; font-weight: 600; }
.page ul, .page ol { padding-left: 14px; }
.page .task { margin-left: -14px; list-style: none; }
.page .task input { width: 9px; height: 9px; margin: 0 4px 0 0; accent-color: var(--muted); vertical-align: -1px; }
.page blockquote { padding-left: 6px; border-left: 2px solid var(--border); }
.page code, .page pre { margin: 0; font: inherit; }
.page a { color: inherit; }
.page mark { background: var(--mark); color: var(--mark-text); }
.page strong { white-space: normal; }

.glance {
  z-index: 2;
  display: flex;
  flex-direction: column;
  max-height: min(460px, calc(100vh - 80px));
  overflow: hidden;
  border-radius: 18px;
  transform: scale(0.9);
}

.glance > h2 { flex: none; margin: 0; padding: 14px 20px 0; overflow: hidden; font-size: 15px; font-weight: 600; text-overflow: ellipsis; white-space: nowrap; }
.glance .preview { padding: 10px 20px 18px; font-size: 14px; }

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
  .panel {
    bottom: var(--gap);
    width: var(--w);
    height: var(--h);
    border-radius: var(--radius);
    box-shadow: var(--shadow);
    opacity: 0;
    transform: none;
    transition: opacity 120ms ease, visibility 0s 120ms;
  }
  .memo[data-open] .panel { transition: opacity 120ms ease, visibility 0s; }
  .face, .memo[data-open] .face { opacity: 1; transform: none; transition: none; }
  .title, .body { transition: none; }
  .peek, .glance, .memo[data-peek] .peek, .memo[data-glance] .glance { transform: none; transition-duration: 120ms, 0s, 0s; }
  .list, .memo[data-list] .list, .toast, .toast[data-show] { transform: none; transition-duration: 120ms, 0s, 0s; }
  .chip { transition: opacity 120ms ease, color 150ms ease; }
  .tool, .text-button, .toast button, .head [data-action="list"] { transition-property: opacity, color, background-color; }
  .tool:active, .text-button:active, .toast button:active, .card:active { transform: none; }
}

@media print { :host { display: none !important; } }
`;
})(globalThis);
