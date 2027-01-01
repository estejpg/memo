// The notebook itself: the floating version on web pages and the full new-tab page.
(function () {
  "use strict";

  const Memo = globalThis.Memo;
  const { KEYS, TEXT_SIZE, guard, icon } = Memo;
  const HOST_TAG = "memo-notebook";
  const SHADOW_MODE = "closed";
  const TOAST_MS = 8000;
  const CHIP_WIDTH = 84;
  const HOLD_MS = 320;
  const isPage = document.documentElement.dataset.memoPage === "true";
  const isExtension = Memo.isContextAlive();

  if (!(document.documentElement instanceof HTMLElement) || document.querySelector(HOST_TAG)) return;

  const area = isExtension ? Memo.chromeArea() : Memo.memoryArea();
  const store = Memo.createStore(area, { change: render, status: showStatus });
  const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");

  const host = document.createElement(HOST_TAG);
  const shadow = host.attachShadow({ mode: SHADOW_MODE });
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(Memo.css);
  shadow.adoptedStyleSheets = [sheet];
  shadow.innerHTML = '<div class="memo" data-view="float"><button class="chip" type="button" aria-label="Open Memo" title="Hold to see recent notes" aria-keyshortcuts="ArrowUp" hidden>memo</button></div>';

  const root = shadow.querySelector(".memo");
  const chip = shadow.querySelector(".chip");
  let ui = null;
  let ready = null;
  let shownId = "";
  let returnFocus = null;
  let toastTimer = null;
  let toastAction = null;

  /* ---------- Building ---------- */

  const FORMATS = [
    ["h1", "Heading 1", "H1"],
    ["h2", "Heading 2", "H2"],
    null,
    ["bold", "Bold", "<b>B</b>", "B"],
    ["italic", "Italic", "<i>I</i>", "I"],
    ["underline", "Underline", "<u>U</u>"],
    ["strike", "Strikethrough", "<s>S</s>"],
    ["mark", "Highlight", "<mark>A</mark>"],
    null,
    ["bullet", "Bulleted list", icon("bullet")],
    ["number", "Numbered list", icon("number")],
    ["task", "Checklist", icon("task")],
    null,
    ["quote", "Quote", icon("quote")],
    ["code", "Code", icon("code")],
    ["link", "Link", icon("link"), "K"]
  ];
  const isMac = /Mac/.test(navigator.platform);
  const shortcut = (key) => (key ? ` (${isMac ? "⌘" : "Ctrl+"}${key})` : "");

  function tool(action, label, name, extra) {
    return `<button class="tool" type="button" data-action="${action}" title="${label}" aria-label="${label}"${extra || ""}>${icon(name)}</button>`;
  }

  function build() {
    const panel = document.createElement("section");
    panel.className = "panel";
    panel.setAttribute("role", isPage ? "main" : "dialog");
    panel.setAttribute("aria-label", "Memo notebook");
    panel.innerHTML = `<div class="face">
      <header class="head">
        ${tool("list", "All notes", "notes", ' aria-expanded="false" aria-controls="memo-list"')}
        <input class="title" type="text" aria-label="Note title" placeholder="Untitled" autocomplete="off">
        <div class="group">
          ${tool("mode", "Preview", "preview", ' aria-pressed="false"')}
          ${tool("new", "New note", "plus")}
          ${tool("delete", "Delete note", "trash")}
          ${isPage ? "" : tool("full", "Full screen", "expand") + tool("close", "Collapse Memo", "close")}
        </div>
      </header>
      <div class="notice" hidden>
        <span role="alert"></span>
        <button class="text-button" type="button" data-action="copy">Copy note</button>
      </div>
      <div class="body">
        <aside class="list" id="memo-list" aria-label="Notes">
          <input class="search" type="search" aria-label="Search notes" placeholder="Search notes" autocomplete="off">
          <ul class="rows"></ul>
          ${isPage ? `<div class="backup">
            <button class="text-button" type="button" data-action="export">Export</button>
            <button class="text-button" type="button" data-action="import">Import</button>
            <input class="file" type="file" accept="application/json,.json" hidden>
          </div>` : ""}
        </aside>
        <div class="sheet">
          <div class="format" role="toolbar" aria-label="Formatting">
            ${FORMATS.map((item) =>
              item
                ? `<button class="tool" type="button" tabindex="-1" data-format="${item[0]}" title="${item[1]}${shortcut(item[3])}" aria-label="${item[1]}">${item[2]}</button>`
                : '<span class="gap"></span>'
            ).join("")}
          </div>
          <textarea class="editor" aria-label="Note" placeholder="Write something…" spellcheck="true"></textarea>
          <article class="preview" aria-label="Preview" tabindex="0" hidden></article>
        </div>
      </div>
      <footer class="foot">
        ${isPage ? "" : '<button class="text-button leave" type="button" data-action="close">save and keep exploring</button>'}
        <span class="status" role="status"></span>
        <div class="group">
          ${tool("theme", "Dark theme", "dark")}
          ${tool("smaller", "Smaller text", "minus")}
          <span class="size"></span>
          ${tool("larger", "Larger text", "plus")}
        </div>
      </footer>
      <div class="toast" role="status"><span></span><button type="button" data-action="toast"></button></div>
    </div>`;
    root.append(panel);

    const find = (selector) => panel.querySelector(selector);
    ui = {
      panel,
      face: find(".face"),
      title: find(".title"),
      editor: find(".editor"),
      preview: find(".preview"),
      format: find(".format"),
      list: find(".list"),
      search: find(".search"),
      rows: find(".rows"),
      file: find(".file"),
      notice: find(".notice"),
      status: find(".status"),
      size: find(".size"),
      toast: find(".toast"),
      action: (name) => panel.querySelector(`[data-action="${name}"]`)
    };
    ui.format.querySelector("button").tabIndex = 0;

    panel.addEventListener("click", onClick);
    panel.addEventListener("pointerdown", onPointerDown);
    ui.preview.addEventListener("change", (event) => {
      const line = event.target.dataset.line;
      if (line === undefined) return;
      const note = store.active();
      store.edit(note.id, { body: Memo.toggleTask(note.body, Number(line)) });
      ui.editor.value = note.body;
    });
    if (ui.file) ui.file.addEventListener("change", importFile);
    if (!isPage) buildPeek();
  }

  function buildPeek() {
    ui.peek = document.createElement("div");
    ui.peek.className = "peek";
    ui.peek.setAttribute("role", "group");
    ui.peek.setAttribute("aria-label", "Recent notes");
    ui.glance = document.createElement("div");
    ui.glance.className = "glance";
    ui.glance.setAttribute("aria-hidden", "true");
    ui.glance.innerHTML = '<h2></h2><div class="preview"></div>';
    root.append(ui.peek, ui.glance);

    onHold(ui.peek, (target) => target.closest(".card"), startGlance, endGlance);
    ui.peek.addEventListener("mousedown", (event) => event.preventDefault());
    ui.peek.addEventListener("click", (event) => {
      const card = event.target.closest(".card");
      if (!card) return;
      store.setActive(card.dataset.id);
      render();
      open();
    });
  }

  function attach() {
    if (!host.isConnected) document.documentElement.append(host);
  }

  function ensureReady() {
    if (!ready) {
      ready = store.load().then(() => {
        build();
        render();
        measure();
      });
      ready.catch((error) => {
        ready = null;
        console.warn("[Memo]", error.message);
      });
    }
    return ready;
  }

  /* ---------- Rendering ---------- */

  const currentTheme = () => store.prefs().theme || (darkQuery.matches ? "dark" : "light");

  function setField(field, value) {
    if (field.value === value) return;
    // Text that changed in another tab should not throw the cursor to the end.
    const { selectionStart, selectionEnd, scrollTop } = field;
    field.value = value;
    if (shadow.activeElement === field) field.setSelectionRange(selectionStart, selectionEnd);
    field.scrollTop = scrollTop;
  }

  function setTool(name, label, glyph) {
    const button = ui.action(name);
    if (!button) return;
    button.title = label;
    button.setAttribute("aria-label", label);
    if (glyph) button.innerHTML = icon(glyph);
  }

  function renderPrefs() {
    const theme = currentTheme();
    root.dataset.theme = theme;
    if (isPage) {
      // Read by theme.js before the next new tab paints.
      localStorage.setItem("memo-theme", theme);
      document.documentElement.dataset.theme = theme;
    }
    if (!ui) return;
    const { textSize } = store.prefs();
    ui.panel.style.setProperty("--text-size", `${textSize}px`);
    ui.size.textContent = textSize;
    ui.action("smaller").disabled = textSize <= TEXT_SIZE.min;
    ui.action("larger").disabled = textSize >= TEXT_SIZE.max;
    setTool("theme", theme === "dark" ? "Light theme" : "Dark theme", theme === "dark" ? "light" : "dark");
  }

  function renderPreview() {
    const html = Memo.renderMarkdown(store.active().body);
    ui.preview.innerHTML = html || '<p class="empty">Nothing to preview yet.</p>';
  }

  function renderMode() {
    const preview = store.prefs().mode === "preview";
    ui.editor.hidden = preview;
    ui.format.hidden = preview;
    ui.preview.hidden = !preview;
    ui.action("mode").setAttribute("aria-pressed", String(preview));
    setTool("mode", preview ? "Edit" : "Preview", preview ? "edit" : "preview");
    if (preview) renderPreview();
  }

  function render() {
    renderPrefs();
    if (!ui) return;
    const note = store.active();
    if (note.id !== shownId) {
      shownId = note.id;
      ui.editor.value = note.body;
      ui.title.value = note.title;
      ui.editor.scrollTop = 0;
      ui.preview.scrollTop = 0;
    } else {
      setField(ui.editor, note.body);
      setField(ui.title, note.title);
    }
    renderMode();
    renderRows();
    if ("peek" in root.dataset) renderPeek();
  }

  function relativeDate(time) {
    const date = new Date(time);
    const today = new Date();
    if (date.toDateString() === today.toDateString()) {
      return date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
    }
    const options = { month: "short", day: "numeric" };
    if (date.getFullYear() !== today.getFullYear()) options.year = "numeric";
    return date.toLocaleDateString(undefined, options);
  }

  function snippet(note) {
    const lines = note.body.split("\n").map((line) => line.replace(/^[\s#>*-]+|[*=~`]+/g, "").trim()).filter(Boolean);
    return (note.title.trim() ? lines[0] : lines[1]) || "";
  }

  const sidebarShown = () => root.dataset.view !== "float" && window.innerWidth >= 760;

  function renderRows() {
    if (!("list" in root.dataset) && !sidebarShown()) return;
    const focusedId = shadow.activeElement && shadow.activeElement.dataset.id;
    const query = ui.search.value.trim().toLowerCase();
    const matches = (note) => !query || `${note.title}\n${note.body}`.toLowerCase().includes(query);
    const activeId = store.active().id;
    const notes = store.list().filter(matches);
    const trash = store.trash().filter(matches);
    const e = Memo.escapeHtml;

    ui.rows.innerHTML =
      notes
        .map((note) => `<li><button class="row" type="button" data-action="open" data-id="${e(note.id)}"${note.id === activeId ? ' aria-current="true"' : ""}>
          <strong>${e(Memo.displayTitle(note))}</strong><time>${e(relativeDate(note.updatedAt))}</time><span>${e(snippet(note))}</span></button></li>`)
        .join("") +
      (notes.length ? "" : '<li class="nothing">No notes match.</li>') +
      (trash.length
        ? '<li class="label">Recently deleted</li>' +
          trash.map((note) => `<li class="trashed"><span>${e(Memo.displayTitle(note))}</span><button class="text-button" type="button" data-action="restore" data-id="${e(note.id)}" aria-label="Restore ${e(Memo.displayTitle(note))}">Restore</button></li>`).join("")
        : "");

    if (focusedId) {
      const row = Array.from(ui.rows.querySelectorAll("[data-id]")).find((item) => item.dataset.id === focusedId);
      if (row) row.focus();
    }
  }

  /* ---------- Recent notes ---------- */

  // A press that stays down. Letting go early is an ordinary click, and letting
  // go late ends the hold without clicking.
  function onHold(area, pick, start, end) {
    let timer = null;
    let origin = null;
    let held = false;
    const cancel = () => {
      clearTimeout(timer);
      origin = null;
    };
    const release = () => {
      cancel();
      if (!held) return;
      if (end) end();
      // The click that follows belongs to the hold. Anything later does not.
      setTimeout(() => (held = false));
    };
    area.addEventListener("pointerdown", (event) => {
      held = false;
      const target = pick(event.target);
      if (!target || event.button !== 0 || event.ctrlKey) return;
      origin = event;
      timer = setTimeout(() => {
        held = true;
        start(target);
      }, HOLD_MS);
    });
    window.addEventListener("pointermove", (event) => {
      if (origin && !held && Math.hypot(event.clientX - origin.clientX, event.clientY - origin.clientY) > 10) cancel();
    }, { capture: true, passive: true });
    window.addEventListener("pointerup", release, true);
    window.addEventListener("pointercancel", release, true);
    window.addEventListener("blur", release);
    area.addEventListener("contextmenu", (event) => {
      if (origin || held) event.preventDefault();
    });
    area.addEventListener("click", (event) => {
      if (held) event.stopImmediatePropagation();
    }, true);
  }

  // Centers a popup on the chip, and grows it from there.
  function place(popup, x) {
    const chipBox = chip.getBoundingClientRect();
    const center = chipBox.left + chipBox.width / 2;
    const left = Math.max(12, Math.min(center - popup.offsetWidth / 2, window.innerWidth - 12 - popup.offsetWidth));
    popup.style.left = `${left}px`;
    return (x === undefined ? center : x) - left;
  }

  const PEEK_COLUMNS = { 1: 1, 2: 2, 4: 2 };

  function renderPeek() {
    const e = Memo.escapeHtml;
    const focused = shadow.activeElement;
    const focusedId = focused && ui.peek.contains(focused) ? focused.dataset.id : "";
    const written = store.list().filter((note) => note.title.trim() || note.body.trim());
    const notes = (written.length ? written : store.list()).slice(0, window.innerHeight < 380 ? 3 : 6);
    const room = Math.max(1, Math.floor((window.innerWidth - 32) / 168));
    ui.peek.style.setProperty("--columns", Math.min(room, PEEK_COLUMNS[notes.length] || 3));
    ui.peek.innerHTML = notes
      .map((note) => {
        // Without a title, the first line already stands in for it.
        const body = note.title.trim() ? note.body : note.body.trimStart().replace(/^.*\n?/, "");
        return `<button class="card" type="button" data-id="${e(note.id)}" aria-label="Open ${e(Memo.displayTitle(note))}">
          <strong>${e(Memo.displayTitle(note))}</strong><div class="page" inert>${Memo.renderMarkdown(body.slice(0, 400))}</div><time>${e(relativeDate(note.updatedAt))}</time></button>`;
      })
      .join("");
    if (focusedId) {
      const card = Array.from(ui.peek.children).find((item) => item.dataset.id === focusedId);
      if (card) card.focus();
    }
    ui.peek.style.transformOrigin = `${place(ui.peek)}px calc(100% + 24px)`;
  }

  async function openPeek(options) {
    if (!Memo.isContextAlive() && isExtension && !ui) return;
    await ensureReady();
    if ("open" in root.dataset || "peek" in root.dataset) return;
    const show = () => {
      root.dataset.peek = "";
      if (options && options.instant) ui.peek.firstElementChild.focus();
    };
    renderPeek();
    void ui.peek.offsetWidth;
    if (options && options.instant) instantly(show);
    else show();
    window.addEventListener("pointerdown", onPointerOutside, true);
    window.addEventListener("keydown", onEscapeOutside, true);
  }

  function closePeek() {
    if (!("peek" in root.dataset)) return;
    endGlance();
    delete root.dataset.peek;
    window.removeEventListener("pointerdown", onPointerOutside, true);
    window.removeEventListener("keydown", onEscapeOutside, true);
  }

  function onPointerOutside(event) {
    if (event.target !== host) closePeek();
  }

  function onEscapeOutside(event) {
    if (event.key !== "Escape") return;
    event.preventDefault();
    event.stopImmediatePropagation();
    closePeek();
  }

  function startGlance(card) {
    const note = store.get(card.dataset.id);
    if (!note) return;
    ui.glance.querySelector("h2").textContent = Memo.displayTitle(note);
    const page = ui.glance.querySelector(".preview");
    page.innerHTML = Memo.renderMarkdown(note.body) || '<p class="empty">This note is empty.</p>';
    ui.glance.style.width = `${Math.min(Math.max(ui.peek.offsetWidth, 400), window.innerWidth - 24)}px`;
    ui.glance.style.minHeight = `${ui.peek.offsetHeight}px`;
    const box = card.getBoundingClientRect();
    const x = place(ui.glance, box.left + box.width / 2);
    const top = window.innerHeight - 56 - ui.glance.offsetHeight;
    ui.glance.style.transformOrigin = `${x}px ${box.top + box.height / 2 - top}px`;
    void ui.glance.offsetWidth;
    page.scrollTop = 0;
    root.dataset.glance = "";
  }

  function endGlance() {
    delete root.dataset.glance;
  }

  /* ---------- Feedback ---------- */

  function showStatus(state) {
    if (!ui) return;
    if (state === "saving") {
      if (ui.status.dataset.tone !== "error") ui.status.textContent = "";
      return;
    }
    const failed = state !== "saved";
    ui.status.dataset.tone = failed ? "error" : "";
    ui.status.textContent = failed ? "Not saved. Trying again…" : "Saved";
    if (state === "saved") renderRows();
    if (state === "lost") {
      ui.status.textContent = "Not saved";
      ui.notice.hidden = false;
      ui.notice.querySelector("span").textContent = "Memo was updated. Copy this note if you just changed it, then reload the page.";
      ui.editor.readOnly = true;
      ui.title.readOnly = true;
    }
  }

  function hideToast() {
    clearTimeout(toastTimer);
    delete ui.toast.dataset.show;
    toastAction = null;
  }

  function showToast(message, label, action) {
    clearTimeout(toastTimer);
    ui.toast.querySelector("span").textContent = message;
    const button = ui.action("toast");
    button.textContent = label || "";
    button.hidden = !label;
    toastAction = action || null;
    ui.toast.dataset.show = "";
    toastTimer = setTimeout(hideToast, TOAST_MS);
  }

  /* ---------- Actions ---------- */

  function instantly(run) {
    root.dataset.instant = "";
    run();
    void ui.panel.offsetWidth;
    requestAnimationFrame(() => delete root.dataset.instant);
  }

  // How small the face gets when the panel is the size of the chip.
  function measure() {
    root.style.setProperty("--shrink", String(CHIP_WIDTH / ui.face.offsetWidth));
  }

  function focusNote() {
    const target = store.prefs().mode === "preview" ? ui.preview : ui.editor;
    target.focus({ preventScroll: true });
  }

  async function open(options) {
    attach();
    if (!Memo.isContextAlive() && isExtension && !ui) return;
    await ensureReady();
    closePeek();
    if ("open" in root.dataset) return focusNote();
    const active = document.activeElement;
    returnFocus = active && active !== document.body && active !== host ? active : null;
    const show = () => {
      root.dataset.open = "";
      renderRows();
      focusNote();
    };
    if (options && options.instant) return instantly(show);
    // Gives the freshly built panel a start position to animate from.
    void ui.panel.offsetWidth;
    show();
  }

  function close(options) {
    if (isPage || !ui || !("open" in root.dataset)) return;
    store.flush();
    measure();
    const hide = () => {
      setList(false);
      delete root.dataset.open;
    };
    if (options && options.instant) instantly(hide);
    else hide();
    if (shadow.activeElement) shadow.activeElement.blur();
    if (returnFocus && returnFocus.isConnected) returnFocus.focus({ preventScroll: true });
    returnFocus = null;

    // A full-screen panel keeps its layout until it has shrunk into the chip.
    if (root.dataset.view !== "full") return;
    const motion = ui.panel.getAnimations().map((animation) => animation.finished);
    Promise.allSettled(motion).then(() => {
      if ("open" in root.dataset) return;
      instantly(() => setFull(false));
      measure();
    });
  }

  function toggle() {
    if ("open" in root.dataset && !isPage) close({ instant: true });
    else open({ instant: true });
  }

  function setList(shown) {
    if (shown) root.dataset.list = "";
    else delete root.dataset.list;
    ui.action("list").setAttribute("aria-expanded", String(shown));
    if (shown) {
      ui.search.value = "";
      renderRows();
      ui.search.focus();
    }
  }

  function setFull(full) {
    if (isPage) return;
    root.dataset.view = full ? "full" : "float";
    setTool("full", full ? "Exit full screen" : "Full screen", full ? "shrink" : "expand");
    renderRows();
  }

  function setMode(mode) {
    store.setPrefs({ mode });
    renderMode();
    focusNote();
  }

  function openNote(id) {
    store.setActive(id);
    setList(false);
    render();
    focusNote();
  }

  function newNote() {
    store.create();
    setList(false);
    if (store.prefs().mode === "preview") store.setPrefs({ mode: "edit" });
    render();
    ui.editor.focus({ preventScroll: true });
  }

  async function deleteNote() {
    const { id } = store.active();
    const removed = await store.remove(id);
    render();
    focusNote();
    if (!removed) return;
    showToast("Note deleted", "Undo", async () => {
      await store.restore(id);
      render();
      focusNote();
    });
  }

  function applyEdit(edit) {
    if (!edit || (edit.from === edit.to && !edit.text)) return;
    ui.editor.focus();
    ui.editor.setSelectionRange(edit.from, edit.to);
    // Typed input keeps undo working. setRangeText is only a fallback.
    const done = document.execCommand(edit.text ? "insertText" : "delete", false, edit.text);
    if (!done) {
      ui.editor.setRangeText(edit.text, edit.from, edit.to, "end");
      onInput();
    }
    ui.editor.setSelectionRange(edit.start, edit.end);
  }

  function format(type) {
    const { value, selectionStart, selectionEnd } = ui.editor;
    applyEdit(Memo.formatText(type, value, selectionStart, selectionEnd));
  }

  async function copyNote() {
    const note = store.active();
    const text = note.title ? `# ${note.title}\n\n${note.body}` : note.body;
    try {
      await navigator.clipboard.writeText(text);
    } catch (error) {
      // The clipboard API is blocked on http pages and by some site policies.
      ui.editor.focus();
      ui.editor.select();
      document.execCommand("copy");
    }
    showToast("Note copied");
  }

  function exportNotes() {
    const blob = new Blob([JSON.stringify(store.exportNotes(), null, 2)], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `memo-notes-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  }

  async function importFile() {
    const [file] = ui.file.files;
    ui.file.value = "";
    if (!file) return;
    try {
      const added = await store.importNotes(JSON.parse(await file.text()));
      render();
      showToast(added ? `${added} ${added === 1 ? "note" : "notes"} imported` : "Those notes are already here");
    } catch (error) {
      showToast(error instanceof SyntaxError ? "That file is not a Memo backup." : error.message);
    }
  }

  const ACTIONS = {
    close: () => close(),
    copy: copyNote,
    delete: deleteNote,
    export: exportNotes,
    full: () => setFull(root.dataset.view !== "full"),
    import: () => ui.file.click(),
    larger: () => resizeText(1),
    list: () => setList(!("list" in root.dataset)),
    mode: () => setMode(store.prefs().mode === "preview" ? "edit" : "preview"),
    new: newNote,
    open: (button) => openNote(button.dataset.id),
    restore: async (button) => {
      await store.restore(button.dataset.id);
      setList(false);
      render();
      focusNote();
    },
    smaller: () => resizeText(-1),
    theme: () => {
      store.setPrefs({ theme: currentTheme() === "dark" ? "light" : "dark" });
      renderPrefs();
    },
    toast: () => {
      const action = toastAction;
      hideToast();
      if (action) action();
    }
  };

  function resizeText(step) {
    store.setPrefs({ textSize: store.prefs().textSize + step });
    renderPrefs();
  }

  /* ---------- Events ---------- */

  function onClick(event) {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.dataset.format) format(button.dataset.format);
    else if (ACTIONS[button.dataset.action]) ACTIONS[button.dataset.action](button);
  }

  function onPointerDown(event) {
    // Keeps the text selection while a formatting button is pressed.
    if (event.target.closest(".format")) event.preventDefault();
    if ("list" in root.dataset && !event.target.closest('.list, [data-action="list"]')) setList(false);
  }

  function onInput() {
    const focused = shadow.activeElement;
    if (focused === ui.search) return renderRows();
    const note = store.active();
    if (ui.editor.value !== note.body) store.edit(note.id, { body: ui.editor.value });
    if (ui.title.value !== note.title) store.edit(note.id, { title: ui.title.value });
  }

  function moveFocus(items, current, step) {
    const next = items[(items.indexOf(current) + step + items.length) % items.length];
    if (next) next.focus();
    return next;
  }

  // The keyboard way to recent notes: Up from the chip, arrows between the cards.
  function onPeekKey(event, focused) {
    if (event.key === "Escape") {
      event.preventDefault();
      closePeek();
      chip.focus();
    } else if (focused === chip) {
      if (event.key !== "ArrowUp") return;
      event.preventDefault();
      if ("peek" in root.dataset) ui.peek.lastElementChild.focus();
      else openPeek({ instant: true });
    } else if (/^Arrow/.test(event.key)) {
      event.preventDefault();
      const columns = Number(ui.peek.style.getPropertyValue("--columns"));
      const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns }[event.key];
      const next = ui.peek.children[Array.from(ui.peek.children).indexOf(focused) + step];
      if (next) next.focus();
      else if (event.key === "ArrowDown") chip.focus();
    }
  }

  function onKeyDown(event) {
    if (event.isComposing) return;
    const focused = shadow.activeElement;
    if (focused === chip || (ui && ui.peek && ui.peek.contains(focused))) return onPeekKey(event, focused);
    if (!ui) return;
    const command = isMac ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey;

    if (event.key === "Escape") {
      event.preventDefault();
      if ("list" in root.dataset) {
        setList(false);
        focusNote();
      } else if (root.dataset.view === "full") setFull(false);
      else close();
      return;
    }

    if (focused === ui.editor && command && !event.shiftKey && !event.altKey) {
      const type = { b: "bold", i: "italic", k: "link" }[event.key.toLowerCase()];
      if (type) {
        event.preventDefault();
        format(type);
      }
      return;
    }

    if (focused === ui.editor && event.key === "Enter" && !event.shiftKey && !command && !event.altKey) {
      const { value, selectionStart, selectionEnd } = ui.editor;
      const edit = Memo.continueList(value, selectionStart, selectionEnd);
      if (edit) {
        event.preventDefault();
        applyEdit(edit);
      }
      return;
    }

    if (focused === ui.title && event.key === "Enter") {
      event.preventDefault();
      focusNote();
      return;
    }

    if (focused && ui.format.contains(focused) && /^Arrow(Left|Right)$/.test(event.key)) {
      event.preventDefault();
      focused.tabIndex = -1;
      moveFocus(Array.from(ui.format.querySelectorAll("button")), focused, event.key === "ArrowRight" ? 1 : -1).tabIndex = 0;
      return;
    }

    if (focused && ui.list.contains(focused) && /^Arrow(Up|Down)$/.test(event.key)) {
      event.preventDefault();
      moveFocus([ui.search, ...ui.rows.querySelectorAll("button")], focused, event.key === "ArrowDown" ? 1 : -1);
    }
  }

  guard.host = host;
  guard.onEvent = (event) => {
    if (event.type === "keydown") onKeyDown(event);
    else if (event.type === "input" && ui) onInput();
  };

  // Pressing the chip must not take focus, or there would be nothing to return to.
  chip.addEventListener("pointerdown", (event) => event.preventDefault());
  chip.addEventListener("mousedown", (event) => event.preventDefault());
  onHold(chip, () => chip, () => openPeek());
  chip.addEventListener("click", () => open());
  darkQuery.addEventListener("change", renderPrefs);

  // Leaving the page is the last chance to save, and coming back may mean
  // another tab has moved on.
  window.addEventListener("pagehide", () => store.flush());
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") store.flush();
    else if (ui && Memo.isContextAlive()) store.refresh({ followActive: true }).catch(() => {});
  });

  /* ---------- Staying in step with other tabs and the browser ---------- */

  async function applyVisibility() {
    if (isPage) return;
    const data = await area.get([KEYS.enabled, KEYS.hiddenSites, KEYS.prefs]);
    const hidden = data[KEYS.hiddenSites] || [];
    chip.hidden = data[KEYS.enabled] === false || hidden.includes(location.hostname);
    if (!ui) root.dataset.theme = (data[KEYS.prefs] && data[KEYS.prefs].theme) || (darkQuery.matches ? "dark" : "light");
  }

  // Piko publishes the half width of its bottom menu, so the chip can sit beside
  // it instead of on top of it.
  function sitBesidePiko() {
    const half = Number(document.documentElement.dataset.pikoDock) || 0;
    const room = window.innerWidth / 2 - 50;
    const shift = half ? Math.min(half + 50, room) : 0;
    root.style.setProperty("--dock-shift", `${shift}px`);
  }

  if (isExtension) {
    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName !== "local") return;
      if (changes[KEYS.enabled] || changes[KEYS.hiddenSites] || changes[KEYS.prefs]) applyVisibility().catch(() => {});
      if (!ui) return;
      store.handleChanges(changes);
      const active = changes[KEYS.active];
      if (active && active.newValue && !document.hasFocus()) {
        store.follow(active.newValue);
        render();
      }
    });

    chrome.runtime.onMessage.addListener((message, _sender, respond) => {
      if (message.action === "memo:toggle") toggle();
      else if (message.action === "memo:open") open();
      else return;
      respond({ ok: true });
    });
  }

  attach();
  if (isPage) {
    root.dataset.view = "page";
    open({ instant: true });
  } else {
    applyVisibility().catch(() => {});
    sitBesidePiko();
    window.addEventListener("resize", () => {
      sitBesidePiko();
      closePeek();
      if (ui && !("open" in root.dataset)) measure();
    }, { passive: true });
    new MutationObserver(attach).observe(document.documentElement, { childList: true });
    new MutationObserver(sitBesidePiko).observe(document.documentElement, { attributeFilter: ["data-piko-dock"] });
  }
})();
