(function (root) {
  "use strict";

  const Memo = root.Memo || (root.Memo = {});
  const PATHS = {
    memo: "M15 5h1a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3h1M15 7V6a3 3 0 1 0-6 0v1h6Z",
    notes: "M4 6h16M4 12h16M4 18h10",
    plus: "M12 5v14M5 12h14",
    close: "M6.5 6.5l11 11M17.5 6.5l-11 11",
    expand: "M14 4h6v6M20 4l-6.5 6.5M10 20H4v-6M4 20l6.5-6.5",
    shrink: "M20 10h-6V4M14 10l6-6M4 14h6v6M10 14l-6 6",
    preview: "M2.8 12c4.6-7.4 13.8-7.4 18.4 0-4.6 7.4-13.8 7.4-18.4 0ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
    edit: "M4 20l1-4.5L16.2 4.3a2 2 0 0 1 2.8 0l.7.7a2 2 0 0 1 0 2.8L8.5 19 4 20ZM14 6.5l3.5 3.5",
    trash: "M4 7h16M9.5 7V5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v2M6 7l.9 11.2A2 2 0 0 0 8.9 20h6.2a2 2 0 0 0 2-1.8L18 7M10 11v5M14 11v5",
    light: "M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM12 3v1.5M12 19.5V21M3 12h1.5M19.5 12H21M5.6 5.6l1.1 1.1M17.3 17.3l1.1 1.1M5.6 18.4l1.1-1.1M17.3 6.7l1.1-1.1",
    dark: "M20.5 13.2A8.5 8.5 0 1 1 10.8 3.5a6.7 6.7 0 0 0 9.7 9.7Z",
    minus: "M6 12h12",
    bullet: "M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01",
    number: "M10 6h10M10 12h10M10 18h10M4 5l1.5-1v5M4 14.5c.6-1 2.5-.9 2.5.3 0 1-2.5 1.7-2.5 3.2h2.5",
    task: "M4 6.5l1.5 1.5L8 5M4 16.5L5.5 18 8 15M12 6.5h8M12 16.5h8",
    quote: "M5 5v14M10 8h10M10 12h10M10 16h6",
    code: "M8.5 7.5L4 12l4.5 4.5M15.5 7.5L20 12l-4.5 4.5",
    link: "M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.3l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"
  };

  Memo.icon = (name) =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${PATHS[name]}"/></svg>`;
})(globalThis);
