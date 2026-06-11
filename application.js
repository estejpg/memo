(function () {
  "use strict";

  const STORAGE_KEY = "memoState";
  const LEGACY_NOTES_KEY = "notesContent";
  const ENABLED_KEY = "checkboxChecked";
  const DEFAULT_TEXT_SIZE = 16;
  const TEXT_SIZE_MIN = 13;
  const TEXT_SIZE_MAX = 24;
  const ICONS = {
    clipboard: '<svg class="memo-brand-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M15 5H16C17.6569 5 19 6.34315 19 8V18C19 19.6569 17.6569 21 16 21H8C6.34315 21 5 19.6569 5 18V8C5 6.34315 6.34315 5 8 5H9M15 7V6C15 4.34315 13.6569 3 12 3C10.3431 3 9 4.34315 9 6V7H15Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
    collapse: '<svg class="memo-button-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M8 8L16 16M16 8L8 16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    dark: '<svg class="memo-button-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M20.9638 12.7674C19.8361 13.5447 18.4693 13.9998 16.9961 13.9998C13.1301 13.9998 9.99609 10.8657 9.99609 6.99975C9.99609 5.52667 10.4511 4.15987 11.2283 3.03223C6.61911 3.42277 3 7.28768 3 11.9979C3 16.9674 7.0286 20.996 11.9981 20.996C16.7084 20.996 20.5734 17.3767 20.9638 12.7674Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    decrease: '<svg class="memo-button-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M7 12H17" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    delete: '<svg class="memo-button-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M20 5.75C20 7.13071 16.4183 8.25 12 8.25C7.58172 8.25 4 7.13071 4 5.75C4 4.36929 7.58172 3.25 12 3.25C16.4183 3.25 20 4.36929 20 5.75Z" stroke="currentColor" stroke-width="2"/><path d="M4 5.75L5.20702 14.8026C5.40902 16.3177 5.51003 17.0752 5.77047 17.6928C6.3669 19.1072 7.57993 20.1692 9.0607 20.5735C9.70731 20.75 10.4715 20.75 12 20.75C13.5285 20.75 14.2927 20.75 14.9393 20.5735C16.4201 20.1692 17.6331 19.1072 18.2295 17.6928C18.49 17.0752 18.591 16.3177 18.793 14.8026L20 5.75" stroke="currentColor" stroke-width="2"/></svg>',
    expand: '<svg class="memo-button-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M13 18H16C17.1046 18 18 17.1046 18 16V13" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 11V8C6 6.89543 6.89543 6 8 6H11" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    increase: '<svg class="memo-button-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 7V12M12 12V17M12 12H7M12 12H17" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    light: '<svg class="memo-button-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M15.5355 8.46447C17.4882 10.4171 17.4882 13.5829 15.5355 15.5355C13.5829 17.4882 10.4171 17.4882 8.46447 15.5355C6.51184 13.5829 6.51184 10.4171 8.46447 8.46447C10.4171 6.51184 13.5829 6.51184 15.5355 8.46447Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill-rule="evenodd" clip-rule="evenodd"/><path d="M12 3V1M12 23V21M21 12H23M1 12H3M5.63603 5.63604L4.22182 4.22183M19.7782 19.7782L18.364 18.364M18.364 5.63606L19.7782 4.22184M4.22183 19.7782L5.63605 18.364" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    newNote: '<svg class="memo-button-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M11 4H8.8C7.11984 4 6.27976 4 5.63803 4.32698C5.07354 4.6146 4.6146 5.07354 4.32698 5.63803C4 6.27976 4 7.11984 4 8.8V15.2C4 16.8802 4 17.7202 4.32698 18.362C4.6146 18.9265 5.07354 19.3854 5.63803 19.673C6.27976 20 7.11984 20 8.8 20H15.2C16.8802 20 17.7202 20 18.362 19.673C18.9265 19.3854 19.3854 18.9265 19.673 18.362C20 17.7202 20 16.8802 20 15.2V13" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M13 11V7.99998L17.5 3.49998C18.3284 2.67156 19.6716 2.67156 20.5 3.49998C21.3284 4.32841 21.3284 5.67155 20.5 6.49998L16 11H13Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    preview: '<svg class="memo-button-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true"><ellipse cx="12" cy="5.5" rx="6" ry="2" stroke="currentColor" stroke-width="2"/><path d="M18 10C18 11.1046 15.3137 12 12 12C8.68629 12 6 11.1046 6 10" stroke="currentColor" stroke-width="2"/><path d="M6 5.5V10.4997L3.93225 14.98C3.3388 16.2659 3.34405 17.7931 4.49561 18.6174C5.7764 19.5343 8.06047 20.5 12 20.5C15.9395 20.5 18.2236 19.5343 19.5044 18.6174C20.6559 17.7931 20.6612 16.2659 20.0678 14.98L18 10.4997V5.5" stroke="currentColor" stroke-width="2"/></svg>'
  };

  let state = null;
  let root = null;
  let elements = {};
  let saveTimer = null;
  let lastWrittenAt = 0;
  let isApplyingRemoteState = false;

  const isExtensionContext = typeof chrome !== "undefined" && chrome.storage && chrome.storage.local;
  const isPageMode = document.body && document.body.dataset.memoPage === "true";

  function now() {
    return Date.now();
  }

  function makeId() {
    return `memo-${now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  }

  function storageGet(keys) {
    return new Promise((resolve) => {
      if (!isExtensionContext) {
        resolve({});
        return;
      }
      chrome.storage.local.get(keys, resolve);
    });
  }

  function storageSet(values) {
    return new Promise((resolve) => {
      if (!isExtensionContext) {
        resolve();
        return;
      }
      chrome.storage.local.set(values, resolve);
    });
  }

  function createNote(overrides) {
    const timestamp = now();
    return Object.assign({
      id: makeId(),
      title: "Untitled",
      body: "",
      createdAt: timestamp,
      updatedAt: timestamp
    }, overrides || {});
  }

  function titleFromBody(body) {
    const firstLine = (body || "")
      .split("\n")
      .map((line) => line.replace(/^#+\s+/, "").trim())
      .find(Boolean);
    return firstLine ? firstLine.slice(0, 80) : "Untitled";
  }

  function deltaToMarkdown(delta) {
    if (!delta || !Array.isArray(delta.ops)) {
      return "";
    }

    return delta.ops.map((op) => {
      if (typeof op.insert === "string") {
        return op.insert;
      }
      if (op.insert && op.insert.image) {
        return `\n![image](${op.insert.image})\n`;
      }
      return "";
    }).join("").trim();
  }

  function normalizeState(rawState, fallbackTheme) {
    const timestamp = now();
    const notes = Array.isArray(rawState && rawState.notes)
      ? rawState.notes.map((note) => createNote({
        id: note.id || makeId(),
        title: (note.title || titleFromBody(note.body)).trim() || "Untitled",
        body: typeof note.body === "string" ? note.body : "",
        createdAt: note.createdAt || timestamp,
        updatedAt: note.updatedAt || timestamp
      }))
      : [];

    if (!notes.length) {
      notes.push(createNote({
        title: "Quick note",
        body: ""
      }));
    }

    const activeId = notes.some((note) => note.id === rawState.activeId)
      ? rawState.activeId
      : notes[0].id;

    return {
      version: 1,
      notes,
      activeId,
      mode: rawState.mode === "preview" ? "preview" : "edit",
      textSize: clampNumber(rawState.textSize, TEXT_SIZE_MIN, TEXT_SIZE_MAX, DEFAULT_TEXT_SIZE),
      theme: rawState.theme || fallbackTheme || getPreferredTheme(),
      updatedAt: rawState.updatedAt || timestamp
    };
  }

  async function loadState() {
    const data = await storageGet([STORAGE_KEY, LEGACY_NOTES_KEY, "theme"]);
    if (data[STORAGE_KEY]) {
      return normalizeState(data[STORAGE_KEY], data.theme);
    }

    const migratedBody = deltaToMarkdown(data[LEGACY_NOTES_KEY]);
    return normalizeState({
      notes: [createNote({
        title: migratedBody ? titleFromBody(migratedBody) : "Quick note",
        body: migratedBody
      })],
      activeId: null,
      theme: data.theme
    }, data.theme);
  }

  function getPreferredTheme() {
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  function clampNumber(value, min, max, fallback) {
    const number = Number(value);
    if (!Number.isFinite(number)) {
      return fallback;
    }
    return Math.min(max, Math.max(min, number));
  }

  function getActiveNote() {
    return state.notes.find((note) => note.id === state.activeId) || state.notes[0];
  }

  function setTheme(theme) {
    const nextTheme = theme === "dark" ? "dark" : "light";
    state.theme = nextTheme;
    if (root) {
      root.setAttribute("data-theme", nextTheme);
    }
    if (elements.themeButton) {
      const targetTheme = nextTheme === "dark" ? "light" : "dark";
      elements.themeButton.innerHTML = ICONS[targetTheme];
      elements.themeButton.title = `Switch to ${targetTheme} theme`;
      elements.themeButton.setAttribute("aria-label", `Switch to ${targetTheme} theme`);
    }
  }

  function scheduleSave() {
    if (isApplyingRemoteState) {
      return;
    }
    window.clearTimeout(saveTimer);
    state.updatedAt = now();
    saveTimer = window.setTimeout(saveState, 250);
  }

  async function saveState() {
    lastWrittenAt = state.updatedAt;
    await storageSet({
      [STORAGE_KEY]: state
    });
  }

  function buildInterface() {
    root = document.createElement("div");
    root.id = "memo-hottest-body-alive";
    root.className = isPageMode ? "memo-root memo-page-root" : "memo-root";
    root.innerHTML = `
      <div class="memo-backdrop" id="memo-backdrop"></div>
      <section class="memo-shell ${isPageMode ? "memo-page-shell memo-open" : "memo-small"}" id="memo-shell" aria-label="Memo notebook">
        <button class="memo-chip" id="memo-chip" type="button" aria-label="Open Memo">memo</button>
        <div class="memo-panel" id="memo-panel">
          <header class="memo-header">
            <div class="memo-brand" aria-label="Memo">
              <span class="memo-brand-mark">${ICONS.clipboard}</span>
              <span class="memo-brand-name">Memo</span>
            </div>
            <div class="memo-header-actions">
              <button class="memo-tool-button memo-icon-button" type="button" data-action="new-note" title="New note" aria-label="New note">${ICONS.newNote}</button>
              <button class="memo-tool-button memo-icon-button" type="button" id="memo-theme-toggle" title="Switch theme" aria-label="Switch theme">${ICONS.dark}</button>
              <button class="memo-tool-button memo-icon-button" type="button" data-action="extend" title="Full screen" aria-label="Full screen">${ICONS.expand}</button>
              <button class="memo-tool-button memo-icon-button" type="button" data-action="close" title="Collapse Memo" aria-label="Collapse Memo">${ICONS.collapse}</button>
            </div>
          </header>
          <div class="memo-divider"></div>
          <div class="memo-note-bar">
            <select class="memo-note-select" id="memo-note-select" aria-label="Switch note"></select>
            <input class="memo-title-input" id="memo-title-input" type="text" aria-label="Note title" placeholder="Untitled">
            <button class="memo-tool-button memo-icon-button" type="button" data-action="delete-note" title="Delete note" aria-label="Delete note">${ICONS.delete}</button>
          </div>
          <div class="memo-format-bar" aria-label="Formatting tools">
            <button type="button" data-format="h1" title="Heading 1">H1</button>
            <button type="button" data-format="h2" title="Heading 2">H2</button>
            <button type="button" data-format="bold" title="Bold">B</button>
            <button type="button" data-format="italic" title="Italic">I</button>
            <button type="button" data-format="underline" title="Underline">U</button>
            <button type="button" data-format="strike" title="Strikethrough">S</button>
            <button type="button" data-format="mark" title="Highlight">Mark</button>
            <button type="button" data-format="bullet" title="Bulleted list">List</button>
            <button type="button" data-format="number" title="Numbered list">1.</button>
            <button type="button" data-format="quote" title="Quote">Quote</button>
            <button type="button" data-format="code" title="Code">Code</button>
            <button type="button" data-format="link" title="Link">Link</button>
          </div>
          <main class="memo-workspace">
            <textarea class="memo-editor" id="memo-editor" spellcheck="true"></textarea>
            <article class="memo-preview" id="memo-preview" aria-label="Markdown preview"></article>
          </main>
          <div class="memo-divider"></div>
          <footer class="memo-footer">
            <button class="memo-close-button" type="button" data-action="close">save and keep exploring</button>
            <div class="memo-footer-controls">
              <button class="memo-tool-button memo-icon-button" type="button" data-action="decrease-text" title="Decrease text size" aria-label="Decrease text size">${ICONS.decrease}</button>
              <span class="memo-size-label" id="memo-size-label">16px</span>
              <button class="memo-tool-button memo-icon-button" type="button" data-action="increase-text" title="Increase text size" aria-label="Increase text size">${ICONS.increase}</button>
              <button class="memo-tool-button memo-icon-button" type="button" id="memo-mode-toggle" title="Preview note" aria-label="Preview note">${ICONS.preview}</button>
            </div>
          </footer>
        </div>
      </section>
    `;

    document.body.appendChild(root);

    elements = {
      backdrop: root.querySelector("#memo-backdrop"),
      shell: root.querySelector("#memo-shell"),
      chip: root.querySelector("#memo-chip"),
      panel: root.querySelector("#memo-panel"),
      noteSelect: root.querySelector("#memo-note-select"),
      titleInput: root.querySelector("#memo-title-input"),
      editor: root.querySelector("#memo-editor"),
      preview: root.querySelector("#memo-preview"),
      modeToggle: root.querySelector("#memo-mode-toggle"),
      themeButton: root.querySelector("#memo-theme-toggle"),
      sizeLabel: root.querySelector("#memo-size-label")
    };

    bindEvents();
  }

  function bindEvents() {
    elements.chip.addEventListener("click", openPanel);
    elements.backdrop.addEventListener("click", closePanel);

    root.addEventListener("click", (event) => {
      const actionButton = event.target.closest("[data-action]");
      if (actionButton) {
        handleAction(actionButton.dataset.action);
        return;
      }

      const formatButton = event.target.closest("[data-format]");
      if (formatButton) {
        applyFormat(formatButton.dataset.format);
      }
    });

    elements.noteSelect.addEventListener("change", () => {
      state.activeId = elements.noteSelect.value;
      state.mode = "edit";
      renderNotebook();
      focusEditor();
      scheduleSave();
    });

    elements.titleInput.addEventListener("input", () => {
      const note = getActiveNote();
      note.title = elements.titleInput.value.trim() || "Untitled";
      note.updatedAt = now();
      renderNoteOptions();
      scheduleSave();
    });

    elements.editor.addEventListener("input", () => {
      const note = getActiveNote();
      note.body = elements.editor.value;
      note.updatedAt = now();
      renderPreview();
      scheduleSave();
    });

    elements.modeToggle.addEventListener("click", () => {
      state.mode = state.mode === "preview" ? "edit" : "preview";
      renderMode();
      scheduleSave();
      if (state.mode === "edit") {
        focusEditor();
      }
    });

    elements.themeButton.addEventListener("click", () => {
      setTheme(state.theme === "dark" ? "light" : "dark");
      scheduleSave();
    });
  }

  function handleAction(action) {
    if (action === "new-note") {
      addNote();
    } else if (action === "delete-note") {
      deleteActiveNote();
    } else if (action === "extend") {
      toggleExtended();
    } else if (action === "close") {
      closePanel();
    } else if (action === "increase-text") {
      setTextSize(state.textSize + 1);
    } else if (action === "decrease-text") {
      setTextSize(state.textSize - 1);
    }
  }

  function openPanel() {
    if (!elements.shell) {
      return;
    }
    elements.shell.classList.remove("memo-small");
    elements.shell.classList.add("memo-open");
    focusEditor();
  }

  function closePanel() {
    if (isPageMode) {
      return;
    }
    elements.shell.classList.remove("memo-open", "memo-extended");
    elements.shell.classList.add("memo-small");
    elements.backdrop.classList.remove("memo-visible");
    syncExtendButton(false);
    saveState();
  }

  function toggleExtended() {
    if (isPageMode) {
      return;
    }
    const isExtended = elements.shell.classList.toggle("memo-extended");
    elements.backdrop.classList.toggle("memo-visible", isExtended);
    syncExtendButton(isExtended);
    if (isExtended) {
      elements.shell.classList.add("memo-open");
      elements.shell.classList.remove("memo-small");
    }
  }

  function syncExtendButton(isExtended) {
    const extendButton = root.querySelector('[data-action="extend"]');
    if (!extendButton) {
      return;
    }
    extendButton.innerHTML = isExtended ? ICONS.collapse : ICONS.expand;
    extendButton.title = isExtended ? "Exit full screen" : "Full screen";
    extendButton.setAttribute("aria-label", extendButton.title);
  }

  function focusEditor() {
    if (state.mode !== "edit") {
      return;
    }
    window.setTimeout(() => {
      elements.editor.focus();
    }, 120);
  }

  function addNote() {
    const note = createNote({
      title: "Untitled",
      body: ""
    });
    state.notes.unshift(note);
    state.activeId = note.id;
    state.mode = "edit";
    renderNotebook();
    focusEditor();
    scheduleSave();
  }

  function deleteActiveNote() {
    if (state.notes.length === 1) {
      const note = getActiveNote();
      note.title = "Untitled";
      note.body = "";
      note.updatedAt = now();
    } else {
      const activeIndex = state.notes.findIndex((note) => note.id === state.activeId);
      state.notes = state.notes.filter((note) => note.id !== state.activeId);
      state.activeId = state.notes[Math.max(0, activeIndex - 1)].id;
    }
    state.mode = "edit";
    renderNotebook();
    scheduleSave();
  }

  function setTextSize(size) {
    state.textSize = clampNumber(size, TEXT_SIZE_MIN, TEXT_SIZE_MAX, DEFAULT_TEXT_SIZE);
    renderTextSize();
    scheduleSave();
  }

  function renderNotebook() {
    const note = getActiveNote();
    renderNoteOptions();
    elements.titleInput.value = note.title === "Untitled" ? "" : note.title;
    elements.editor.value = note.body;
    renderPreview();
    renderTextSize();
    renderMode();
  }

  function renderNoteOptions() {
    const currentValue = elements.noteSelect.value;
    elements.noteSelect.innerHTML = state.notes.map((note) => {
      const title = escapeHtml(note.title || titleFromBody(note.body));
      return `<option value="${escapeAttribute(note.id)}">${title}</option>`;
    }).join("");
    elements.noteSelect.value = state.notes.some((note) => note.id === currentValue) ? currentValue : state.activeId;
  }

  function renderTextSize() {
    elements.editor.style.fontSize = `${state.textSize}px`;
    elements.preview.style.fontSize = `${state.textSize}px`;
    elements.sizeLabel.textContent = `${state.textSize}px`;
  }

  function renderMode() {
    const isPreview = state.mode === "preview";
    elements.editor.classList.toggle("memo-hidden", isPreview);
    elements.preview.classList.toggle("memo-hidden", !isPreview);
    elements.modeToggle.classList.toggle("memo-active", isPreview);
    elements.modeToggle.title = isPreview ? "Edit note" : "Preview note";
    elements.modeToggle.setAttribute("aria-label", elements.modeToggle.title);
    renderPreview();
  }

  function renderPreview() {
    if (!elements.preview) {
      return;
    }
    const body = getActiveNote().body;
    elements.preview.innerHTML = renderMarkdown(body);
  }

  function applyFormat(type) {
    state.mode = "edit";
    renderMode();

    const textarea = elements.editor;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const value = textarea.value;
    const selected = value.slice(start, end);
    let nextValue = value;
    let nextStart = start;
    let nextEnd = end;

    function replaceSelection(replacement, selectOffsetStart, selectOffsetEnd) {
      nextValue = value.slice(0, start) + replacement + value.slice(end);
      nextStart = start + selectOffsetStart;
      nextEnd = start + replacement.length - selectOffsetEnd;
    }

    function prefixLines(prefixFactory) {
      const lineStart = value.lastIndexOf("\n", start - 1) + 1;
      const lineEnd = end < value.length ? value.indexOf("\n", end) : -1;
      const finalLineEnd = lineEnd === -1 ? value.length : lineEnd;
      const block = value.slice(lineStart, finalLineEnd);
      const lines = block.split("\n");
      const replacement = lines.map((line, index) => `${prefixFactory(index)}${line}`).join("\n");
      nextValue = value.slice(0, lineStart) + replacement + value.slice(finalLineEnd);
      nextStart = lineStart;
      nextEnd = lineStart + replacement.length;
    }

    if (type === "h1") {
      prefixLines(() => "# ");
    } else if (type === "h2") {
      prefixLines(() => "## ");
    } else if (type === "bold") {
      replaceSelection(`**${selected || "bold text"}**`, 2, 2);
    } else if (type === "italic") {
      replaceSelection(`*${selected || "italic text"}*`, 1, 1);
    } else if (type === "underline") {
      replaceSelection(`<u>${selected || "underlined text"}</u>`, 3, 4);
    } else if (type === "strike") {
      replaceSelection(`~~${selected || "struck text"}~~`, 2, 2);
    } else if (type === "mark") {
      replaceSelection(`==${selected || "highlighted text"}==`, 2, 2);
    } else if (type === "bullet") {
      prefixLines(() => "- ");
    } else if (type === "number") {
      prefixLines((index) => `${index + 1}. `);
    } else if (type === "quote") {
      prefixLines(() => "> ");
    } else if (type === "code") {
      if (selected.includes("\n")) {
        replaceSelection(`\`\`\`\n${selected || "code"}\n\`\`\``, 4, 4);
      } else {
        replaceSelection(`\`${selected || "code"}\``, 1, 1);
      }
    } else if (type === "link") {
      replaceSelection(`[${selected || "link"}](https://)`, 1, 11);
    }

    textarea.value = nextValue;
    textarea.focus();
    textarea.setSelectionRange(nextStart, nextEnd);
    const note = getActiveNote();
    note.body = nextValue;
    note.updatedAt = now();
    renderPreview();
    scheduleSave();
  }

  function renderMarkdown(markdown) {
    const lines = (markdown || "").replace(/\r\n?/g, "\n").split("\n");
    const html = [];
    let index = 0;

    while (index < lines.length) {
      const line = lines[index];

      if (!line.trim()) {
        index += 1;
        continue;
      }

      if (/^```/.test(line.trim())) {
        const codeLines = [];
        index += 1;
        while (index < lines.length && !/^```/.test(lines[index].trim())) {
          codeLines.push(lines[index]);
          index += 1;
        }
        index += 1;
        html.push(`<pre><code>${escapeHtml(codeLines.join("\n"))}</code></pre>`);
        continue;
      }

      const heading = line.match(/^(#{1,3})\s+(.+)$/);
      if (heading) {
        const level = heading[1].length;
        html.push(`<h${level}>${renderInline(heading[2])}</h${level}>`);
        index += 1;
        continue;
      }

      if (/^>\s?/.test(line)) {
        const quoteLines = [];
        while (index < lines.length && /^>\s?/.test(lines[index])) {
          quoteLines.push(lines[index].replace(/^>\s?/, ""));
          index += 1;
        }
        html.push(`<blockquote>${quoteLines.map(renderInline).join("<br>")}</blockquote>`);
        continue;
      }

      if (/^\s*[-*]\s+/.test(line)) {
        const items = [];
        while (index < lines.length && /^\s*[-*]\s+/.test(lines[index])) {
          items.push(lines[index].replace(/^\s*[-*]\s+/, ""));
          index += 1;
        }
        html.push(`<ul>${items.map((item) => `<li>${renderInline(item)}</li>`).join("")}</ul>`);
        continue;
      }

      if (/^\s*\d+\.\s+/.test(line)) {
        const items = [];
        while (index < lines.length && /^\s*\d+\.\s+/.test(lines[index])) {
          items.push(lines[index].replace(/^\s*\d+\.\s+/, ""));
          index += 1;
        }
        html.push(`<ol>${items.map((item) => `<li>${renderInline(item)}</li>`).join("")}</ol>`);
        continue;
      }

      const paragraphLines = [];
      while (
        index < lines.length &&
        lines[index].trim() &&
        !/^```/.test(lines[index].trim()) &&
        !/^(#{1,3})\s+/.test(lines[index]) &&
        !/^>\s?/.test(lines[index]) &&
        !/^\s*[-*]\s+/.test(lines[index]) &&
        !/^\s*\d+\.\s+/.test(lines[index])
      ) {
        paragraphLines.push(lines[index]);
        index += 1;
      }
      html.push(`<p>${paragraphLines.map(renderInline).join("<br>")}</p>`);
    }

    return html.join("") || `<p class="memo-empty-preview">Nothing to preview yet.</p>`;
  }

  function renderInline(rawText) {
    const placeholders = [];
    let text = String(rawText);

    text = text.replace(/`([^`]+)`/g, (_match, code) => {
      const token = `%%MEMO_CODE_${placeholders.length}%%`;
      placeholders.push(`<code>${escapeHtml(code)}</code>`);
      return token;
    });

    text = escapeHtml(text);

    text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_match, label, url) => {
      const safeUrl = sanitizeUrl(unescapeHtml(url));
      if (!safeUrl) {
        return label;
      }
      return `<a href="${escapeAttribute(safeUrl)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
    });

    text = text
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/~~([^~]+)~~/g, "<s>$1</s>")
      .replace(/==([^=]+)==/g, "<mark>$1</mark>")
      .replace(/\*([^*]+)\*/g, "<em>$1</em>")
      .replace(/&lt;u&gt;([\s\S]*?)&lt;\/u&gt;/g, "<u>$1</u>");

    placeholders.forEach((html, index) => {
      text = text.replace(`%%MEMO_CODE_${index}%%`, html);
    });

    return text;
  }

  function sanitizeUrl(url) {
    const trimmed = String(url || "").trim();
    if (!trimmed) {
      return "";
    }
    if (/^(https?:|mailto:)/i.test(trimmed)) {
      return trimmed;
    }
    if (/^[^\s.]+\.[^\s]+/.test(trimmed)) {
      return `https://${trimmed}`;
    }
    return "";
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function escapeAttribute(value) {
    return escapeHtml(value).replace(/`/g, "&#096;");
  }

  function unescapeHtml(value) {
    const textarea = document.createElement("textarea");
    textarea.innerHTML = value;
    return textarea.value;
  }

  async function applyEnabledPreference() {
    if (isPageMode || !root) {
      return;
    }
    const data = await storageGet(ENABLED_KEY);
    const enabled = data[ENABLED_KEY] !== false;
    root.style.display = enabled ? "block" : "none";
  }

  function bindRuntimeMessages() {
    if (!isExtensionContext || !chrome.runtime || !chrome.runtime.onMessage) {
      return;
    }

    chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
      if (message.action === "memoVisibility" || message.checkboxChecked !== undefined) {
        const visible = message.value !== undefined ? message.value : message.checkboxChecked;
        if (!isPageMode && root) {
          root.style.display = visible ? "block" : "none";
        }
        sendResponse({ checkboxChecked: visible });
      }

      if (message.action === "enlargeClick") {
        openPanel();
        sendResponse({ opened: true });
      }
    });

    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName !== "local") {
        return;
      }

      if (changes[STORAGE_KEY] && changes[STORAGE_KEY].newValue) {
        const incoming = normalizeState(changes[STORAGE_KEY].newValue, state.theme);
        if (incoming.updatedAt === lastWrittenAt || incoming.updatedAt <= state.updatedAt) {
          return;
        }
        if (document.activeElement === elements.editor || document.activeElement === elements.titleInput) {
          return;
        }
        isApplyingRemoteState = true;
        state = incoming;
        setTheme(state.theme);
        renderNotebook();
        isApplyingRemoteState = false;
      }
    });
  }

  async function init() {
    if (document.getElementById("memo-hottest-body-alive")) {
      return;
    }
    state = await loadState();
    buildInterface();
    setTheme(state.theme);
    renderNotebook();
    await applyEnabledPreference();
    bindRuntimeMessages();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
}());
