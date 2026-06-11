document.addEventListener("DOMContentLoaded", () => {
  const checkbox = document.getElementById("memo-enable");
  const countLabel = document.getElementById("memo-count");

  chrome.storage.local.get(["checkboxChecked", "memoState"], (data) => {
    checkbox.checked = data.checkboxChecked !== false;

    const notes = data.memoState && Array.isArray(data.memoState.notes)
      ? data.memoState.notes
      : [];
    countLabel.textContent = `${notes.length || 1} ${notes.length === 1 ? "note" : "notes"}`;
  });

  checkbox.addEventListener("change", () => {
    chrome.storage.local.set({ checkboxChecked: checkbox.checked });
    chrome.runtime.sendMessage({ checkboxChecked: checkbox.checked });
  });
});
