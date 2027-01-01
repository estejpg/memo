// Loads the real extension in Chromium. Memo's shadow root is closed so pages
// cannot read notes. Tests use a copy with it open, except where that is the
// thing being tested.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SHIPPED = ["manifest.json", "background.js", "notebook.html", "popup.html", "popup.css", "popup.js", "images", "src"];

const PAGE = `<!doctype html><title>Page</title><body style="font:16px system-ui;padding:40px">
  <h1>An article</h1><p>Text to read.</p><input id="field" value="page field">
  <script>window.seen=[];["keydown","input","focusin"].forEach(t=>window.addEventListener(t,e=>seen.push(t+":"+(e.key||e.data||e.target.tagName)),true));</script>`;

export async function launch({ shadow = "open", seed } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "memo-test-"));
  const extension = path.join(dir, "extension");
  SHIPPED.forEach((name) => fs.cpSync(path.join(root, name), path.join(extension, name), { recursive: true }));
  const app = path.join(extension, "src/app.js");
  fs.writeFileSync(app, fs.readFileSync(app, "utf8").replace('SHADOW_MODE = "closed"', `SHADOW_MODE = "${shadow}"`));

  const context = await chromium.launchPersistentContext(path.join(dir, "profile"), {
    channel: "chromium",
    headless: true,
    viewport: { width: 1280, height: 800 },
    args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`]
  });
  context.setDefaultTimeout(5000);
  const worker = context.serviceWorkers()[0] || (await context.waitForEvent("serviceworker"));
  await context.route("https://page.test/**", (route) =>
    route.fulfill({ contentType: "text/html", body: context.pageHtml || PAGE })
  );

  const storage = {
    all: () => worker.evaluate(() => chrome.storage.local.get(null)),
    set: (values) => worker.evaluate((input) => chrome.storage.local.set(input), values),
    clear: () => worker.evaluate(() => chrome.storage.local.clear()),
    notes: async () =>
      Object.entries(await storage.all())
        .filter(([key]) => key.startsWith("memo:note:"))
        .map(([, note]) => note)
  };
  if (seed) await storage.set(seed);

  return {
    context,
    id: new URL(worker.url()).host,
    storage,
    worker,
    async open(url = "https://page.test/") {
      const page = await context.newPage();
      await page.goto(url);
      await page.locator("memo-notebook").waitFor({ state: "attached" });
      return page;
    },
    async openMemo(url) {
      const page = await this.open(url);
      await page.locator(".chip").click();
      await page.locator(".editor, .preview").first().waitFor({ state: "attached" });
      await page.locator(".memo[data-open]").waitFor({ state: "attached" });
      return page;
    },
    async close() {
      await context.close();
      fs.rmSync(dir, { recursive: true, force: true });
    }
  };
}

export async function until(check, message, timeout = 3000) {
  const end = Date.now() + timeout;
  let last;
  while (Date.now() < end) {
    last = await check();
    if (last) return last;
    await new Promise((resolve) => setTimeout(resolve, 40));
  }
  throw new Error(`Timed out: ${message}`);
}
