// Living on other people's pages: isolation, keyboard, focus and visibility.
import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import { launch, until } from "./harness.mjs";

let memo;
before(async () => { memo = await launch(); });
after(() => memo.close());
beforeEach(async () => {
  await Promise.all(memo.context.pages().slice(1).map((page) => page.close()));
  memo.context.pageHtml = "";
  await memo.storage.clear();
});
const isOpen = (page) => page.locator(".memo").evaluate((node) => "open" in node.dataset);

test("pages cannot read notes", async () => {
  const real = await launch({ shadow: "closed", seed: { "memo:note:s": { id: "s", title: "", body: "secret", updatedAt: 1 } } });
  try {
    const page = await real.open();
    await page.bringToFront();
    await real.worker.evaluate(() => toggleInActiveTab());
    await page.waitForTimeout(300);
    const found = await page.evaluate(() => ({
      root: document.querySelector("memo-notebook").shadowRoot,
      text: document.documentElement.outerHTML.includes("secret") || document.documentElement.innerText.includes("secret")
    }));
    assert.deepEqual(found, { root: null, text: false });
  } finally {
    await real.close();
  }
});

test("typing in Memo is invisible to the page", async () => {
  const page = await memo.openMemo();
  await page.evaluate(() => (window.seen.length = 0));
  await page.locator(".editor").focus();
  await page.keyboard.type("jk?");
  assert.equal(await page.locator(".editor").inputValue(), "jk?");
  assert.deepEqual(await page.evaluate(() => window.seen), []);
});

test("Memo works while a page traps focus in its dialog", async () => {
  memo.context.pageHtml = `<!doctype html><div id="d"><input id="in"></div><script>
    const input = document.getElementById("in"); input.focus();
    document.addEventListener("focusin", e => { if (!d.contains(e.target)) input.focus(); });
    d.addEventListener("focusout", e => { if (e.relatedTarget && !d.contains(e.relatedTarget)) input.focus(); });</script>`;
  const page = await memo.openMemo();
  await page.keyboard.type("hello");
  assert.equal(await page.locator(".editor").inputValue(), "hello");
  assert.equal(await page.locator("#in").inputValue(), "");
});

test("aggressive page styles do not reach Memo", async () => {
  const look = (page) => page.locator('[data-action="new"]').evaluate((node) => {
    const style = getComputedStyle(node);
    return [style.width, style.height, style.backgroundColor, style.padding, style.fontFamily].join("|");
  });
  const expected = await look(await memo.openMemo());
  memo.context.pageHtml = `<!doctype html><style>*{font-family:serif!important;letter-spacing:9px!important}
    button{background:red!important;padding:30px!important} html>*{display:flex!important;position:static!important;opacity:.2!important}</style><p>hi`;
  const page = await memo.openMemo();
  assert.equal(await look(page), expected);
  assert.equal(await page.locator("memo-notebook").evaluate((node) => getComputedStyle(node).opacity), "1");
});

test("undo works after a formatting button", async () => {
  const page = await memo.openMemo();
  const editor = page.locator(".editor");
  await editor.pressSequentially("hello");
  await page.keyboard.press("ControlOrMeta+a");
  await page.locator('[data-format="bold"]').click();
  assert.equal(await editor.inputValue(), "**hello**");
  await page.keyboard.press("ControlOrMeta+z");
  assert.equal(await editor.inputValue(), "hello");
});

test("lists continue on Enter and shortcuts format", async () => {
  const page = await memo.openMemo();
  await page.locator(".editor").pressSequentially("- one");
  await page.keyboard.press("Enter");
  await page.keyboard.type("two");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await page.keyboard.press("ControlOrMeta+b");
  await page.keyboard.type("x");
  assert.equal(await page.locator(".editor").inputValue(), "- one\n- two\n**x**");
});

test("Escape closes in steps and returns focus to the page", async () => {
  const page = await memo.open();
  await page.locator("#field").focus();
  await page.locator(".chip").click();
  await page.locator('[data-action="list"]').click();
  await page.keyboard.press("Escape");
  assert.equal(await isOpen(page), true);
  await page.keyboard.press("Escape");
  assert.equal(await isOpen(page), false);
  assert.equal(await page.evaluate(() => document.activeElement.id), "field");
});

test("the notes list shows the open note and works from the keyboard", async () => {
  const page = await memo.openMemo();
  await page.locator(".title").fill("First");
  await page.locator('[data-action="new"]').click();
  await page.locator(".title").fill("Second");
  await page.locator('[data-action="list"]').click();
  assert.equal(await page.locator('.row[aria-current="true"] strong').textContent(), "Second");
  await page.keyboard.type("fir");
  assert.deepEqual(await page.locator(".row strong").allTextContents(), ["First"]);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  assert.equal(await page.locator(".title").inputValue(), "First");
});

test("the popup hides Memo everywhere or on one site, in every open tab", async () => {
  const [a, b] = [await memo.open(), await memo.open("https://page.test/other")];
  const popup = await memo.context.newPage();
  await popup.goto(`chrome-extension://${memo.id}/popup.html`);
  assert.equal(await popup.locator("#site-row").isVisible(), false);
  await popup.locator("#enabled").uncheck();
  await until(async () => !(await a.locator(".chip").isVisible()) && !(await b.locator(".chip").isVisible()), "both chips hide");
  await popup.locator("#enabled").check();
  await until(() => a.locator(".chip").isVisible(), "the chip returns");
  await memo.storage.set({ "memo:hiddenSites": ["page.test"] });
  await until(async () => !(await a.locator(".chip").isVisible()), "the chip hides on this site");
});

test("the keyboard command toggles Memo, or opens the full page where it cannot float", async () => {
  const page = await memo.open();
  await page.bringToFront();
  const command = () => memo.worker.evaluate(() => toggleInActiveTab());
  await command();
  await until(() => isOpen(page), "it opens");
  await command();
  await until(async () => !(await isOpen(page)), "it closes");
  const blank = await memo.context.newPage();
  await blank.goto("chrome://version");
  const [tab] = await Promise.all([memo.context.waitForEvent("page"), command()]);
  assert.match(tab.url(), /notebook\.html/);
});

test("new tabs are left alone, and the popup opens the full page", async () => {
  const blank = await memo.context.newPage();
  await blank.goto("chrome://newtab");
  assert.equal(await blank.evaluate(() => document.documentElement.dataset.memoPage), undefined);
  assert.doesNotMatch(blank.url(), /notebook/);
  const popup = await memo.context.newPage();
  await popup.goto(`chrome-extension://${memo.id}/popup.html`);
  const [page] = await Promise.all([memo.context.waitForEvent("page"), popup.locator("#page").click()]);
  assert.match(page.url(), /notebook\.html/);
  await page.locator('[data-action="export"]').waitFor();
});

test("the chip moves beside Piko's menu and survives page rewrites", async () => {
  const page = await memo.open();
  const x = async () => (await page.locator(".chip").boundingBox()).x;
  const start = await x();
  await page.evaluate(() => (document.documentElement.dataset.pikoDock = "80"));
  await until(async () => (await x()) >= start + 129, "it moves aside");
  await page.evaluate(() => document.querySelector("memo-notebook").remove());
  await until(() => page.locator(".chip").isVisible(), "it comes back");
});

test("losing the extension mid-edit is explained, not silent", async () => {
  const own = await launch();
  try {
    const page = await own.openMemo();
    await own.worker.evaluate(() => chrome.runtime.reload()).catch(() => {});
    await page.waitForTimeout(600);
    await page.locator(".editor").pressSequentially("typed after the update");
    await page.getByText("Memo was updated.").waitFor();
    assert.equal(await page.locator(".status").textContent(), "Not saved");
    assert.match(await page.locator(".editor").inputValue(), /^typed/);
  } finally {
    await own.close();
  }
});
