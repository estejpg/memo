import assert from "node:assert/strict";
import test from "node:test";

await import("../src/store.js");
await import("../src/markdown.js");
await import("../src/editor.js");
const Memo = globalThis.Memo;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const noteKeys = (area) => Object.keys(area.data).filter((key) => key.startsWith("memo:note:"));

// Two stores on one area behave like two tabs: each hears about the other's writes.
function tabs(count, area = Memo.memoryArea()) {
  const stores = [];
  const write = area.set;
  area.set = async (values) => {
    const before = await area.get(null);
    await write(values);
    const changes = {};
    Object.keys(values).forEach((key) => (changes[key] = { oldValue: before[key], newValue: values[key] }));
    stores.forEach((store) => !store.asleep && store.handleChanges(JSON.parse(JSON.stringify(changes))));
  };
  for (let index = 0; index < count; index += 1) stores.push(Memo.createStore(area));
  return { area, stores };
}

test("migration keeps every note and leaves the old copy as a backup", async () => {
  const old = {
    notes: [
      { id: "a", title: "Trip", body: "Pack", createdAt: 5, updatedAt: 9 },
      { id: "b", title: "Untitled", body: "loose text" },
      { id: "c", title: "Quick note", body: "" }
    ],
    activeId: "b",
    textSize: 19,
    theme: "dark"
  };
  const area = Memo.memoryArea({ memoState: old });
  const store = Memo.createStore(area);
  await store.load();
  assert.deepEqual(store.list().map((note) => note.id).sort(), ["a", "b"]);
  assert.equal(store.get("a").updatedAt, 9);
  assert.equal(store.active().id, "b");
  assert.equal(store.get("b").title, "");
  assert.equal(store.prefs().textSize, 19);
  assert.equal(store.prefs().theme, "dark");
  assert.deepEqual(area.data.memoState, old);
});

test("migration reads the oldest rich-text format and runs only once", async () => {
  const area = Memo.memoryArea({ notesContent: { ops: [{ insert: "Hello\n" }, { insert: { image: "https://x.test/a.png" } }] } });
  assert.equal(await Memo.migrate(area), true);
  assert.match(area.data["memo:note:legacy-note"].body, /Hello\n+!\[image\]\(https:\/\/x\.test\/a\.png\)/);
  area.data["memo:note:legacy-note"].body = "edited since";
  assert.equal(await Memo.migrate(area), false);
  delete area.data["memo:meta"];
  await Memo.migrate(area);
  assert.equal(area.data["memo:note:legacy-note"].body, "edited since");
});

test("tabs writing different notes never erase each other", async () => {
  const { area, stores: [a, b] } = tabs(2);
  await a.load();
  await b.load();
  a.edit(a.active().id, { body: "from A" });
  await a.flush();
  const second = b.create();
  b.edit(second.id, { body: "from B" });
  a.edit(a.active().id, { body: "from A, more" });
  await Promise.all([a.flush(), b.flush()]);
  const bodies = noteKeys(area).map((key) => area.data[key].body).sort();
  assert.deepEqual(bodies, ["from A, more", "from B"]);
  assert.equal(a.list().length, 2);
});

test("an edit made while a tab was asleep is kept as another version", async () => {
  const { area, stores: [a, b] } = tabs(2);
  await a.load();
  a.edit(a.active().id, { title: "Plan", body: "base" });
  await a.flush();
  await b.load();
  const { id } = a.active();
  b.asleep = true;
  b.edit(id, { body: "typed in B" });
  a.edit(id, { body: "typed in A" });
  await a.flush();
  b.asleep = false;
  await b.refresh();
  await b.flush();
  assert.equal(area.data[`memo:note:${id}`].body, "typed in B");
  const other = noteKeys(area).map((key) => area.data[key]).find((note) => note.id !== id);
  assert.equal(other.body, "typed in A");
  assert.equal(other.title, "Plan (other version)");
});

test("a late echo of an older save does not undo newer typing", async () => {
  const area = Memo.memoryArea();
  const store = Memo.createStore(area);
  await store.load();
  const { id } = store.active();
  store.edit(id, { body: "one" });
  await store.flush();
  const first = structuredClone(area.data[`memo:note:${id}`]);
  store.edit(id, { body: "one two" });
  await store.flush();
  store.handleChanges({ [`memo:note:${id}`]: { newValue: first } });
  assert.equal(store.get(id).body, "one two");
});

test("a failed save is reported, kept and retried", async () => {
  const area = Memo.memoryArea();
  const write = area.set;
  const seen = [];
  const store = Memo.createStore(area, { status: (state) => seen.push(state) });
  await store.load();
  area.set = async () => { throw new Error("QUOTA_BYTES quota exceeded"); };
  store.edit(store.active().id, { body: "keep me" });
  assert.equal(await store.flush(), false);
  assert.ok(store.hasUnsaved());
  area.set = write;
  await wait(1100);
  assert.equal(area.data[`memo:note:${store.active().id}`].body, "keep me");
  assert.deepEqual(seen, ["saving", "error", "saved"]);
});

test("saving starts in the same turn, so closing a page cannot outrun it", async () => {
  const area = Memo.memoryArea();
  const store = Memo.createStore(area);
  await store.load();
  store.edit(store.active().id, { body: "last words" });
  store.flush();
  assert.equal(noteKeys(area).length, 1);
});

test("deleted notes can be restored and are only purged after 30 days", async () => {
  const area = Memo.memoryArea();
  const store = Memo.createStore(area);
  await store.load();
  const { id } = store.active();
  store.edit(id, { body: "precious" });
  await store.flush();
  await store.remove(id);
  assert.equal(store.list().some((note) => note.id === id), false);
  assert.equal(store.trash()[0].body, "precious");
  const day = 86400000;
  assert.equal(await Memo.purgeTrash(area, Date.now() + 29 * day), 0);
  await store.restore(id);
  assert.equal(store.active().body, "precious");
  assert.equal(await Memo.purgeTrash(area, Date.now() + 90 * day), 0);
  await store.remove(id);
  assert.equal(await Memo.purgeTrash(area, Date.now() + 31 * day), 1);
});

test("blank notes are not written to storage", async () => {
  const area = Memo.memoryArea();
  const store = Memo.createStore(area);
  await store.load();
  store.create();
  store.create();
  await store.flush();
  assert.equal(noteKeys(area).length, 0);
});

test("a backup can be imported twice without duplicates", async () => {
  const first = Memo.createStore(Memo.memoryArea());
  await first.load();
  first.edit(first.active().id, { title: "A", body: "one" });
  await first.flush();
  const backup = JSON.parse(JSON.stringify(first.exportNotes()));
  const second = Memo.createStore(Memo.memoryArea());
  await second.load();
  assert.equal(await second.importNotes(backup), 1);
  assert.equal(await second.importNotes(backup), 0);
  await assert.rejects(second.importNotes({ hello: 1 }), /not a Memo backup/);
});

test("Markdown renders blocks, nesting and checklists", () => {
  const html = Memo.renderMarkdown("# Title\n\ntext\nmore\n\n- a\n  - b\n- [x] done\n\n3. three\n\n> q\n\n---\n\n```\n<b>\n```");
  assert.equal(
    html,
    '<h1>Title</h1><p>text<br>more</p><ul><li>a<ul><li>b</li></ul></li><li class="task"><label><input type="checkbox" data-line="7" checked><span>done</span></label></li></ul><ol start="3"><li>three</li></ol><blockquote>q</blockquote><hr><pre><code>&lt;b&gt;</code></pre>'
  );
  assert.equal(Memo.toggleTask("a\n- [ ] b", 1), "a\n- [x] b");
});

test("Markdown handles the inputs that used to break it", () => {
  assert.equal(Memo.renderInline("a `x$&y` b"), "a <code>x$&amp;y</code> b");
  assert.match(Memo.renderInline("[a](https://x.test/*b*?c==d==)"), /href="https:\/\/x\.test\/\*b\*\?c==d=="/);
  assert.equal(Memo.renderInline("2 * 3 * 4"), "2 * 3 * 4");
  assert.equal(Memo.renderInline("**bold *and* more**"), "<strong>bold <em>and</em> more</strong>");
  assert.match(Memo.renderInline("see https://x.test/a_b."), /href="https:\/\/x\.test\/a_b"[^>]*>https:\/\/x\.test\/a_b<\/a>\.$/);
});

test("Markdown never lets note text become live HTML", () => {
  const attacks = [
    "<img src=x onerror=alert(1)>",
    "[x](javascript:alert(1))",
    "[x](java\tscript:alert(1))",
    '[x](https://a.test/"onmouseover="alert(1))',
    "[<img src=x onerror=alert(1)>](https://a.test)",
    "`<script>alert(1)</script>`",
    "\uE0000\uE001<svg onload=alert(1)>",
    "<u><script>alert(1)</script></u>",
    "- [ ] <iframe src=javascript:alert(1)>"
  ];
  attacks.forEach((source) => {
    const html = Memo.renderMarkdown(source);
    assert.doesNotMatch(html, /<(img|script|svg|iframe)/i, source);
    assert.doesNotMatch(html, /href="\s*javascript/i, source);
    assert.doesNotMatch(html, /"\s*onmouseover=/i, source);
  });
});

test("formatting toggles on and off", () => {
  const run = (type, value, start, end) => {
    const edit = Memo.formatText(type, value, start, end);
    const next = value.slice(0, edit.from) + edit.text + value.slice(edit.to);
    return [next, next.slice(edit.start, edit.end)];
  };
  assert.deepEqual(run("bold", "say hi", 4, 6), ["say **hi**", "hi"]);
  assert.deepEqual(run("bold", "say **hi**", 6, 8), ["say hi", "hi"]);
  assert.deepEqual(run("italic", "**hi**", 2, 4), ["***hi***", "hi"]);
  assert.deepEqual(run("bold", "**hi**", 0, 6), ["hi", "hi"]);
  assert.deepEqual(run("h1", "## Hi", 5, 5), ["# Hi", ""]);
  assert.deepEqual(run("h1", "# Hi", 4, 4), ["Hi", ""]);
  assert.deepEqual(run("number", "a\nb", 0, 3), ["1. a\n2. b", "1. a\n2. b"]);
  assert.deepEqual(run("bullet", "- a\n- b", 0, 7), ["a\nb", "a\nb"]);
  assert.deepEqual(run("task", "- a", 3, 3), ["- [ ] a", ""]);
  assert.deepEqual(run("link", "site", 0, 4), ["[site](https://)", "https://"]);
  assert.deepEqual(run("link", "https://x.test", 0, 14), ["[link](https://x.test)", "link"]);
});

test("Enter continues lists and ends them on an empty item", () => {
  const press = (value) => {
    const edit = Memo.continueList(value, value.length, value.length);
    return edit && value.slice(0, edit.from) + edit.text + value.slice(edit.to);
  };
  assert.equal(press("- a"), "- a\n- ");
  assert.equal(press("  9. a"), "  9. a\n  10. ");
  assert.equal(press("- [x] a"), "- [x] a\n- [ ] ");
  assert.equal(press("- a\n- "), "- a\n");
  assert.equal(press("plain"), null);
});
