chrome.runtime.onMessage.addListener((message) => {
  if (message.checkboxChecked === undefined) {
    return;
  }

  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (!tabs[0] || !tabs[0].id) {
      return;
    }
    chrome.tabs.sendMessage(tabs[0].id, {
      action: "memoVisibility",
      value: message.checkboxChecked
    });
  });
});

chrome.commands.onCommand.addListener((command) => {
  if (command !== "open_memo") {
    return;
  }

  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (!tabs[0] || !tabs[0].id) {
      return;
    }
    chrome.tabs.sendMessage(tabs[0].id, { action: "enlargeClick" });
  });
});
