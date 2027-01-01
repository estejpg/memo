// Keeping notes safe, in a real browser.
import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import { launch, until } from "./harness.mjs";

let memo;
before(async () => { memo = await launch(); });
after(() => memo.close());
beforeEach(async () => {
  await Promise.all(memo.context.pages().slice(1).map((page) => page.close()));
  await memo.storage.clear();
});
const saved = (body) => until(async () => (await memo.storage.notes()).find((note) => note.body === body), `"${body}" is saved`);

test("a note written in one tab survives typing in another", async () => {
  const a = await memo.openMemo();
  await a.locator(".editor").fill("from A");
  await saved("from A");
  const b = await memo.openMemo();
  await b.locator('[data-action="new"]').click();
  await b.locator(".editor").fill("important, from B");
  await saved("important, from B");
  await a.bringToFront();
  await a.locator(".editor").focus();
  await a.keyboard.press("End");
  await a.keyboard.type("!");
  await until(async () => (await memo.storage.notes()).some((note) => note.body.endsWith("!")), "A is saved");
  assert.ok((await memo.storage.notes()).some((note) => note.body === "important, from B"));
});

test("the open note follows you to another tab, live", async () => {
  const a = await memo.openMemo();
  const b = await memo.openMemo();
  await a.bringToFront();
  await a.locator(".editor").fill("shared");
  await until(async () => (await b.locator(".editor").inputValue()) === "shared", "B shows A's text");
});

test("text typed right before leaving the page is kept", async () => {
  const page = await memo.openMemo();
  await page.locator(".editor").pressSequentially("last words");
  await page.goto("https://page.test/next");
  await saved("last words");
});

test("text typed right before closing the tab is kept", async () => {
  const page = await memo.openMemo();
  await page.locator(".editor").pressSequentially("closing time");
  await page.close({ runBeforeUnload: true });
  await saved("closing time");
});

test("deleting offers undo, and the note waits in Recently deleted", async () => {
  const page = await memo.openMemo();
  await page.locator(".editor").fill("precious");
  await saved("precious");
  await page.locator('[data-action="delete"]').click();
  assert.equal(await page.locator(".editor").inputValue(), "");
  await page.locator(".toast").getByText("Undo").click();
  await until(async () => (await page.locator(".editor").inputValue()) === "precious", "undo brings it back");
  await page.locator('[data-action="delete"]').click();
  await page.locator('[data-action="list"]').click();
  await page.getByRole("button", { name: "Restore precious" }).click();
  await until(async () => (await page.locator(".editor").inputValue()) === "precious", "restore brings it back");
});

test("notes from the previous version are still there", async () => {
  await memo.storage.set({
    memoState: { notes: [{ id: "x1", title: "Old note", body: "still here" }], activeId: "x1", theme: "dark", textSize: 18 }
  });
  const page = await memo.openMemo();
  assert.equal(await page.locator(".editor").inputValue(), "still here");
  assert.equal(await page.locator(".title").inputValue(), "Old note");
  assert.equal(await page.locator(".memo").getAttribute("data-theme"), "dark");
  assert.equal(await page.locator(".size").textContent(), "18");
});

test("the full page and pages share the same notes", async () => {
  const page = await memo.openMemo();
  await page.locator(".editor").fill("- [ ] buy milk");
  await saved("- [ ] buy milk");
  const tab = await memo.open(`chrome-extension://${memo.id}/notebook.html`);
  await until(async () => (await tab.locator(".editor").inputValue()) === "- [ ] buy milk", "the full page shows it");
  await tab.locator('[data-action="mode"]').click();
  await tab.locator('.preview input[type="checkbox"]').check();
  await saved("- [x] buy milk");
});

test("a backup exports and imports", async () => {
  const tab = await memo.open(`chrome-extension://${memo.id}/notebook.html`);
  await tab.locator(".editor").fill("back me up");
  await saved("back me up");
  const [download] = await Promise.all([tab.waitForEvent("download"), tab.locator('[data-action="export"]').click()]);
  const file = await download.path();
  await memo.storage.clear();
  await tab.reload();
  await tab.locator(".file").setInputFiles(file);
  await saved("back me up");
  await tab.locator(".file").setInputFiles({ name: "x.json", mimeType: "application/json", buffer: Buffer.from("nope") });
  await tab.getByText("That file is not a Memo backup.").waitFor();
});
