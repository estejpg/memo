// The chip: growing into the panel and back, full screen, and holding it for recent notes.
import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import { launch, until } from "./harness.mjs";

const note = (id, title, body, age) => ({ [`memo:note:${id}`]: { id, title, body, createdAt: 1, updatedAt: Date.now() - age * 60000, rev: "" } });
const seed = {
  "memo:meta": { schema: 2 },
  "memo:active": "n1",
  ...note("n1", "First", "one\n\n- [ ] task", 1),
  ...note("n2", "", "No title here\nsecond line", 2),
  ...note("n3", "Third", "three", 3),
  ...note("n4", "Fourth", "four", 4),
  ...note("n5", "Fifth", "five", 5),
  ...note("n6", "Sixth", "six", 6),
  ...note("n7", "Seventh", "seven", 7)
};

let memo;
before(async () => { memo = await launch(); });
after(() => memo.close());
beforeEach(async () => {
  await Promise.all(memo.context.pages().slice(1).map((page) => page.close()));
  await memo.storage.clear();
  await memo.storage.set(seed);
});

const has = (page, name) => page.locator(".memo").evaluate((node, key) => key in node.dataset, name);
const size = (page) => page.locator(".panel").evaluate((node) => {
  const box = node.getBoundingClientRect();
  return { x: box.x, y: box.y, width: box.width, height: box.height };
});
// Runs an action, stops every transition partway and returns the panel's size there.
const midway = (page, selector, time) => page.evaluate(([target, at]) => {
  const root = document.querySelector("memo-notebook").shadowRoot;
  root.querySelector(target).click();
  const animations = root.getAnimations();
  animations.forEach((animation) => { animation.pause(); animation.currentTime = at; });
  const box = root.querySelector(".panel").getBoundingClientRect();
  animations.forEach((animation) => animation.play());
  return { width: box.width, height: box.height };
}, [selector, time]);
async function press(page, locator, time = 500) {
  const box = await locator.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(time);
}
const settled = (page) => until(() => page.evaluate(() => !document.querySelector("memo-notebook").shadowRoot.getAnimations().length), "motion ends");

test("closing shrinks the panel into the chip", async () => {
  const page = await memo.openMemo();
  await settled(page);
  const open = await size(page);
  const part = await midway(page, '.head [data-action="close"]', 80);
  assert.ok(part.width < open.width && part.width > 84, `partway at ${part.width}`);
  await settled(page);
  const chip = await page.locator(".chip").boundingBox();
  assert.deepEqual(await size(page), chip);
  assert.equal(await page.locator(".panel").isVisible(), false);
});

test("closing beside Piko's menu lands on the chip's own place", async () => {
  const page = await memo.openMemo();
  await page.evaluate(() => (document.documentElement.dataset.pikoDock = "80"));
  await page.locator('.head [data-action="close"]').click();
  await settled(page);
  assert.deepEqual(await size(page), await page.locator(".chip").boundingBox());
});

test("full screen grows and shrinks smoothly, and can turn back midway", async () => {
  const page = await memo.openMemo();
  await settled(page);
  const grow = await midway(page, '[data-action="full"]', 60);
  assert.ok(grow.width > 620 && grow.width < 1280, `growing at ${grow.width}`);
  await settled(page);
  assert.deepEqual(await size(page), { x: 0, y: 0, width: 1280, height: 800 });
  assert.equal(await page.locator(".list").isVisible(), true);
  const shrink = await midway(page, '[data-action="full"]', 60);
  assert.ok(shrink.width > 620 && shrink.width < 1280, `shrinking at ${shrink.width}`);
  await settled(page);
  assert.equal((await size(page)).width, 620);
  assert.equal(await page.locator(".list").isVisible(), false);
});

test("closing from full screen reopens at the normal size", async () => {
  const page = await memo.openMemo();
  await page.locator('[data-action="full"]').click();
  await settled(page);
  await page.locator('.head [data-action="close"]').click();
  await settled(page);
  await until(() => page.locator('.memo[data-view="float"]').count(), "it goes back to floating");
  await page.locator(".chip").click();
  await settled(page);
  assert.equal((await size(page)).width, 620);
});

test("reduced motion fades without changing size", async () => {
  const page = await memo.openMemo();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await settled(page);
  assert.equal((await midway(page, '.head [data-action="close"]', 60)).width, 620);
  await settled(page);
  assert.equal(await page.locator(".panel").isVisible(), false);
});

test("holding the chip shows recent notes, and a click still opens Memo", async () => {
  const page = await memo.open();
  await press(page, page.locator(".chip"));
  await page.mouse.up();
  await page.waitForTimeout(60);
  assert.equal(await has(page, "open"), false);
  assert.deepEqual(await page.locator(".card > strong").allTextContents(), ["First", "No title here", "Third", "Fourth", "Fifth", "Sixth"]);
  assert.equal(await page.locator('.card[data-id="n2"] .page').innerText(), "second line");
  await page.mouse.click(20, 20);
  assert.equal(await has(page, "peek"), false);
  await page.locator(".chip").click();
  await until(() => has(page, "open"), "a click opens Memo");
});

test("holding a card only previews it, and a click opens that note", async () => {
  const page = await memo.open();
  await press(page, page.locator(".chip"));
  await page.mouse.up();
  await settled(page);
  await press(page, page.locator('.card[data-id="n1"]'));
  assert.equal(await page.locator(".glance").isVisible(), true);
  assert.match(await page.locator(".glance").innerText(), /First[\s\S]*one[\s\S]*task/);
  await page.mouse.up();
  await settled(page);
  assert.equal(await page.locator(".glance").isVisible(), false);
  assert.equal(await has(page, "open"), false);
  assert.equal(await has(page, "peek"), true);
  await page.locator('.card[data-id="n3"]').click();
  await until(() => has(page, "open"), "the note opens");
  assert.equal(await page.locator(".title").inputValue(), "Third");
  assert.equal(await has(page, "peek"), false);
});

test("moving away cancels a hold, and Escape closes the cards", async () => {
  const page = await memo.open();
  await press(page, page.locator(".chip"), 80);
  await page.mouse.move(300, 300);
  await page.waitForTimeout(450);
  await page.mouse.up();
  assert.equal(await has(page, "peek"), false);
  await press(page, page.locator(".chip"));
  await page.mouse.up();
  await page.keyboard.press("Escape");
  assert.equal(await has(page, "peek"), false);
});

test("recent notes work from the keyboard", async () => {
  const page = await memo.open();
  await page.locator(".chip").focus();
  await page.keyboard.press("ArrowUp");
  await until(() => has(page, "peek"), "the cards open");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowRight");
  assert.equal(await page.locator(".card:focus strong").first().textContent(), "Fifth");
  await page.keyboard.press("Enter");
  await until(() => has(page, "open"), "Enter opens the note");
  assert.equal(await page.locator(".title").inputValue(), "Fifth");
});

test("pages cannot read the recent notes either", async () => {
  const real = await launch({ shadow: "closed", seed });
  try {
    const page = await real.open();
    await page.mouse.move(640, 769);
    await page.mouse.down();
    await page.waitForTimeout(600);
    await page.mouse.up();
    const text = await page.evaluate(() => document.documentElement.outerHTML + document.documentElement.innerText);
    assert.doesNotMatch(text, /No title here|second line/);
  } finally {
    await real.close();
  }
});
