(function () {
  "use strict";

  const { KEYS, chromeArea, createStore } = Memo;
  const area = chromeArea();
  const store = createStore(area);
  const $ = (id) => document.getElementById(id);
  let tab = null;
  let site = "";

  function hostOf(url) {
    try {
      const { protocol, hostname } = new URL(url || "");
      return /^https?:$/.test(protocol) ? hostname : "";
    } catch (error) {
      return "";
    }
  }

  async function render() {
    const data = await area.get([KEYS.enabled, KEYS.hiddenSites]);
    const enabled = data[KEYS.enabled] !== false;
    $("enabled").checked = enabled;
    $("site-row").hidden = !site;
    $("site").textContent = site.replace(/^www\./, "");
    $("site-enabled").checked = enabled && !(data[KEYS.hiddenSites] || []).includes(site);
    $("site-enabled").disabled = !enabled;
    const count = store.list().filter((note) => note.title.trim() || note.body.trim()).length;
    $("count").textContent = `${count} ${count === 1 ? "note" : "notes"}`;
  }

  async function openMemo() {
    try {
      await chrome.tabs.sendMessage(tab.id, { action: "memo:open" });
    } catch (error) {
      return openPage();
    }
    window.close();
  }

  async function openPage() {
    await chrome.tabs.create({ url: chrome.runtime.getURL("notebook.html") });
    window.close();
  }

  async function saveSite() {
    const data = await area.get(KEYS.hiddenSites);
    const hidden = new Set(data[KEYS.hiddenSites] || []);
    if ($("site-enabled").checked) hidden.delete(site);
    else hidden.add(site);
    await area.set({ [KEYS.hiddenSites]: Array.from(hidden) });
  }

  const guarded = (run) => async () => {
    try {
      await run();
      await render();
    } catch (error) {
      $("message").textContent = `Could not save that: ${error.message}`;
    }
  };

  async function init() {
    [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    site = hostOf(tab && tab.url);
    await store.load();
    await render();
    const [command] = await chrome.commands.getAll().then((all) => all.filter(({ name }) => name === "open_memo"));
    $("shortcut").textContent = (command && command.shortcut) || "Set shortcut";
  }

  $("open").addEventListener("click", openMemo);
  $("page").addEventListener("click", openPage);
  $("enabled").addEventListener("change", guarded(() => area.set({ [KEYS.enabled]: $("enabled").checked })));
  $("site-enabled").addEventListener("change", guarded(saveSite));
  $("shortcut").addEventListener("click", () => chrome.tabs.create({ url: "chrome://extensions/shortcuts" }));
  init().catch((error) => {
    $("message").textContent = error.message;
  });
})();
