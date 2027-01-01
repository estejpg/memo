importScripts("src/store.js");

const area = Memo.chromeArea();

chrome.runtime.onInstalled.addListener(async () => {
  await Memo.migrate(area);
  await Memo.purgeTrash(area);
});

chrome.runtime.onStartup.addListener(() => Memo.purgeTrash(area));

async function toggleInActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  try {
    await chrome.tabs.sendMessage(tab.id, { action: "memo:toggle" });
  } catch (error) {
    // Browser pages, the Web Store and tabs opened before Memo was installed
    // cannot show the floating notebook, so open the full page instead.
    await chrome.tabs.create({ url: chrome.runtime.getURL("notebook.html") });
  }
}

chrome.commands.onCommand.addListener((command) => {
  if (command === "open_memo") toggleInActiveTab();
});
