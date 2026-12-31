// Notes storage, shared by the pages, the popup and the service worker.
//
// Every note lives under its own key, so a tab only ever writes the note it
// changed. The first version kept the whole notebook in one value, which let any
// tab with an old copy erase notes written elsewhere.
(function (root) {
  "use strict";

  const Memo = root.Memo || (root.Memo = {});

  const KEYS = {
    note: "memo:note:",
    prefs: "memo:prefs",
    active: "memo:active",
    meta: "memo:meta",
    hiddenSites: "memo:hiddenSites",
    enabled: "checkboxChecked",
    legacyState: "memoState",
    legacyDelta: "notesContent"
  };
  const SCHEMA = 2;
  const TRASH_DAYS = 30;
  const SAVE_DELAY = 300;
  const MAX_SAVE_DELAY = 2000;
  const TEXT_SIZE = { min: 13, max: 24, initial: 16 };

  const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  const noteKey = (id) => KEYS.note + id;

  function contextLost() {
    return Object.assign(new Error("Memo was updated. Reload this page to keep saving."), { code: "CONTEXT_LOST" });
  }

  function isContextAlive() {
    try {
      return Boolean(root.chrome && chrome.runtime && chrome.runtime.id);
    } catch (error) {
      return false;
    }
  }

  // Promise wrapper that reports failures. After an extension update, the script
  // left behind in open pages keeps running but every chrome call throws.
  function chromeArea() {
    const call = (method, argument) =>
      new Promise((resolve, reject) => {
        if (!isContextAlive()) return reject(contextLost());
        try {
          chrome.storage.local[method](argument, (result) => {
            const error = chrome.runtime.lastError;
            if (error) reject(new Error(error.message));
            else resolve(result);
          });
        } catch (error) {
          reject(isContextAlive() ? error : contextLost());
        }
      });
    return {
      get: (keys) => call("get", keys),
      set: (values) => call("set", values),
      remove: (keys) => call("remove", keys)
    };
  }

  function memoryArea(initial) {
    const data = { ...(initial || {}) };
    const copy = (value) => (value === undefined ? undefined : JSON.parse(JSON.stringify(value)));
    return {
      data,
      async get(keys) {
        if (keys === null || keys === undefined) return copy(data);
        const found = {};
        [].concat(keys).forEach((key) => {
          if (key in data) found[key] = copy(data[key]);
        });
        return found;
      },
      async set(values) {
        Object.assign(data, copy(values));
      },
      async remove(keys) {
        [].concat(keys).forEach((key) => delete data[key]);
      }
    };
  }

  function firstLine(body) {
    const line = String(body || "")
      .split("\n")
      .map((text) => text.replace(/^\s*(#{1,6}|>|[-*]|\d+\.)\s+(\[[ xX]\]\s+)?/, "").trim())
      .find(Boolean);
    return line ? line.slice(0, 80) : "";
  }

  const displayTitle = (note) => (note.title || "").trim() || firstLine(note.body) || "Untitled";
  const isBlank = (note) => !(note.title || "").trim() && !(note.body || "").trim();

  function normalizeNote(raw, fallbackId) {
    const time = Date.now();
    const note = {
      id: String((raw && raw.id) || fallbackId || uid()),
      title: typeof (raw && raw.title) === "string" ? raw.title : "",
      body: typeof (raw && raw.body) === "string" ? raw.body : "",
      createdAt: Number(raw && raw.createdAt) || time,
      updatedAt: Number(raw && raw.updatedAt) || time,
      rev: String((raw && raw.rev) || "")
    };
    if (raw && raw.deletedAt) note.deletedAt = Number(raw.deletedAt) || time;
    return note;
  }

  function normalizePrefs(raw) {
    const size = Number(raw && raw.textSize);
    return {
      theme: raw && (raw.theme === "dark" || raw.theme === "light") ? raw.theme : "",
      textSize: Number.isFinite(size) && size ? Math.min(TEXT_SIZE.max, Math.max(TEXT_SIZE.min, size)) : TEXT_SIZE.initial,
      mode: raw && raw.mode === "preview" ? "preview" : "edit"
    };
  }

  function deltaToMarkdown(delta) {
    if (!delta || !Array.isArray(delta.ops)) return "";
    return delta.ops
      .map((op) => {
        if (typeof op.insert === "string") return op.insert;
        return op.insert && op.insert.image ? `\n![image](${op.insert.image})\n` : "";
      })
      .join("")
      .trim();
  }

  // Copies notes from the older formats. Ids are stable and existing notes are
  // never replaced, so it is safe if several tabs run it at once. The old values
  // stay in storage as a backup.
  async function migrate(area) {
    const data = await area.get(null);
    if (data[KEYS.meta] && data[KEYS.meta].schema >= SCHEMA) return false;

    const old = data[KEYS.legacyState];
    const writes = { [KEYS.meta]: { schema: SCHEMA, migratedAt: Date.now() } };
    let source = [];
    if (old && Array.isArray(old.notes)) {
      source = old.notes;
    } else {
      const body = deltaToMarkdown(data[KEYS.legacyDelta]);
      if (body) source = [{ id: "legacy-note", body }];
    }

    source.forEach((raw, index) => {
      const note = normalizeNote(raw, `legacy-${index}`);
      if (note.title === "Untitled") note.title = "";
      if (!note.body.trim() && (!note.title || note.title === "Quick note")) return;
      if (!data[noteKey(note.id)]) writes[noteKey(note.id)] = note;
    });

    if (!data[KEYS.prefs]) writes[KEYS.prefs] = normalizePrefs({ theme: data.theme, ...(old || {}) });
    if (!data[KEYS.active] && old && old.activeId && writes[noteKey(old.activeId)]) writes[KEYS.active] = old.activeId;
    await area.set(writes);
    return true;
  }

  async function purgeTrash(area, time) {
    const cutoff = (time || Date.now()) - TRASH_DAYS * 86400000;
    const data = await area.get(null);
    const expired = Object.keys(data).filter(
      (key) => key.startsWith(KEYS.note) && data[key] && data[key].deletedAt && data[key].deletedAt < cutoff
    );
    if (expired.length) await area.remove(expired);
    return expired.length;
  }

  function createStore(area, handlers) {
    const on = { change() {}, status() {}, ...(handlers || {}) };
    const tab = uid();
    const notes = new Map();
    const stored = new Map();
    const dirty = new Set();
    let prefs = normalizePrefs(null);
    let activeId = "";
    let writes = 0;
    let saveTimer = null;
    let dirtySince = 0;
    let retryDelay = 1000;

    const live = () => Array.from(notes.values()).filter((note) => !note.deletedAt);
    const list = () => live().sort((a, b) => b.updatedAt - a.updatedAt);
    const trash = () =>
      Array.from(notes.values())
        .filter((note) => note.deletedAt)
        .sort((a, b) => b.deletedAt - a.deletedAt);
    const isDraft = (id) => !stored.has(id) && !dirty.has(id);

    function addDraft() {
      const note = normalizeNote(null);
      notes.set(note.id, note);
      return note;
    }

    // There is always a note to type into. An untouched one stays in memory only,
    // so opening pages never fills the notebook with blanks.
    function ensureActive() {
      const current = notes.get(activeId);
      if (current && !current.deletedAt) return current;
      const next = list()[0] || addDraft();
      activeId = next.id;
      return next;
    }

    function dropUntouchedDrafts() {
      notes.forEach((note, id) => {
        if (id !== activeId && isDraft(id)) notes.delete(id);
      });
    }

    function readAll(data) {
      const seen = new Set();
      Object.keys(data).forEach((key) => {
        if (!key.startsWith(KEYS.note)) return;
        const note = normalizeNote(data[key], key.slice(KEYS.note.length));
        seen.add(note.id);
        receive(note);
      });
      stored.forEach((_note, id) => {
        if (seen.has(id) || dirty.has(id)) return;
        stored.delete(id);
        notes.delete(id);
      });
      prefs = normalizePrefs(data[KEYS.prefs]);
    }

    async function load() {
      await migrate(area);
      const data = await area.get(null);
      readAll(data);
      activeId = data[KEYS.active] || activeId;
      ensureActive();
    }

    // Catches up after the page was asleep and missed change events.
    async function refresh(options) {
      const data = await area.get(null);
      readAll(data);
      if (options && options.followActive && data[KEYS.active]) follow(data[KEYS.active]);
      ensureActive();
      on.change();
    }

    function follow(id) {
      const target = notes.get(id);
      if (!target || target.deletedAt || dirty.has(activeId)) return;
      activeId = id;
      dropUntouchedDrafts();
    }

    // Takes in a note from storage. If it was also edited here in the meantime,
    // this tab keeps its text and the other version is saved as a separate note.
    function receive(note) {
      const [writer, count] = note.rev.split(":");
      if (writer === tab && Number(count) < writes) return;

      const mine = notes.get(note.id);
      const base = stored.get(note.id);
      stored.set(note.id, note);
      if (!mine || !dirty.has(note.id)) {
        notes.set(note.id, { ...note });
        return;
      }
      const changedElsewhere = writer !== tab && note.body !== (base ? base.body : "") && note.body !== mine.body;
      if (changedElsewhere && note.body.trim()) {
        const copy = normalizeNote({ title: `${displayTitle(note)} (other version)`, body: note.body });
        notes.set(copy.id, copy);
        dirty.add(copy.id);
      }
    }

    function handleChanges(changes) {
      let touched = false;
      Object.keys(changes).forEach((key) => {
        const { newValue } = changes[key];
        if (key.startsWith(KEYS.note)) {
          const id = key.slice(KEYS.note.length);
          if (newValue) receive(normalizeNote(newValue, id));
          else if (!dirty.has(id)) {
            stored.delete(id);
            notes.delete(id);
          }
          touched = true;
        } else if (key === KEYS.prefs) {
          prefs = normalizePrefs(newValue);
          touched = true;
        }
      });
      if (!touched) return;
      const current = notes.get(activeId);
      if (current && isDraft(activeId) && isBlank(current) && list().some((note) => note.id !== activeId)) {
        notes.delete(activeId);
      }
      ensureActive();
      on.change();
    }

    function schedule() {
      const time = Date.now();
      if (!dirtySince) dirtySince = time;
      clearTimeout(saveTimer);
      const wait = Math.max(0, Math.min(SAVE_DELAY, dirtySince + MAX_SAVE_DELAY - time));
      saveTimer = setTimeout(flush, wait);
    }

    // Starts the write in the same turn it is called, which is what lets it finish
    // when the page is being closed.
    async function flush() {
      clearTimeout(saveTimer);
      saveTimer = null;
      dirtySince = 0;
      if (!dirty.size) return true;

      const values = {};
      const saving = new Map();
      dirty.forEach((id) => {
        const note = notes.get(id);
        if (!note) return;
        writes += 1;
        note.rev = `${tab}:${writes}`;
        const saved = { ...note };
        saving.set(id, stored.get(id));
        stored.set(id, saved);
        values[noteKey(id)] = saved;
      });
      dirty.clear();
      if (notes.has(activeId) && stored.has(activeId)) values[KEYS.active] = activeId;

      try {
        await area.set(values);
        retryDelay = 1000;
        on.status("saved");
        return true;
      } catch (error) {
        saving.forEach((previous, id) => {
          if (previous) stored.set(id, previous);
          else stored.delete(id);
          dirty.add(id);
        });
        const lost = error.code === "CONTEXT_LOST";
        on.status(lost ? "lost" : "error", error);
        if (!lost) {
          saveTimer = setTimeout(flush, retryDelay);
          retryDelay = Math.min(30000, retryDelay * 2);
        }
        return false;
      }
    }

    function edit(id, patch) {
      const note = notes.get(id);
      if (!note) return;
      Object.assign(note, patch, { updatedAt: Date.now() });
      dirty.add(id);
      on.status("saving");
      schedule();
    }

    async function setActive(id) {
      const note = notes.get(id);
      if (!note || note.deletedAt) return;
      activeId = id;
      dropUntouchedDrafts();
      if (!stored.has(id)) return;
      try {
        await area.set({ [KEYS.active]: id });
      } catch (error) {
        on.status(error.code === "CONTEXT_LOST" ? "lost" : "error", error);
      }
    }

    function create() {
      const current = notes.get(activeId);
      if (current && isBlank(current) && !current.deletedAt) return current;
      const note = addDraft();
      activeId = note.id;
      return note;
    }

    async function remove(id) {
      const note = notes.get(id);
      if (!note) return false;
      if (isBlank(note) && isDraft(id)) {
        notes.delete(id);
        ensureActive();
        return false;
      }
      edit(id, { deletedAt: Date.now() });
      ensureActive();
      await flush();
      return true;
    }

    async function restore(id) {
      const note = notes.get(id);
      if (!note) return;
      delete note.deletedAt;
      edit(id, {});
      activeId = id;
      dropUntouchedDrafts();
      await flush();
    }

    async function setPrefs(patch) {
      prefs = normalizePrefs({ ...prefs, ...patch });
      try {
        await area.set({ [KEYS.prefs]: prefs });
      } catch (error) {
        on.status(error.code === "CONTEXT_LOST" ? "lost" : "error", error);
      }
    }

    const exportNotes = () => ({ app: "memo", schema: SCHEMA, exportedAt: new Date().toISOString(), notes: list() });

    async function importNotes(file) {
      const incoming = file && Array.isArray(file.notes) ? file.notes : null;
      if (!incoming) throw new Error("That file is not a Memo backup.");
      let added = 0;
      incoming.forEach((raw) => {
        const note = normalizeNote(raw);
        delete note.deletedAt;
        if (isBlank(note)) return;
        const same = notes.get(note.id);
        if (same && !same.deletedAt && same.body === note.body && same.title === note.title) return;
        if (same) note.id = uid();
        notes.set(note.id, note);
        dirty.add(note.id);
        added += 1;
      });
      if (!(await flush())) throw new Error("The notes could not be saved.");
      return added;
    }

    return {
      active: () => ensureActive(),
      create,
      edit,
      exportNotes,
      flush,
      follow,
      get: (id) => notes.get(id),
      handleChanges,
      hasUnsaved: () => dirty.size > 0,
      importNotes,
      list,
      load,
      prefs: () => prefs,
      refresh,
      remove,
      restore,
      setActive,
      setPrefs,
      trash
    };
  }

  Object.assign(Memo, {
    KEYS,
    TEXT_SIZE,
    chromeArea,
    createStore,
    displayTitle,
    isContextAlive,
    memoryArea,
    migrate,
    purgeTrash
  });
})(globalThis);
