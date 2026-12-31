// Runs before any page script. Typing in Memo must not trigger the page's own
// shortcuts, and pages must not be able to watch it, so these events are stopped
// at the window and handed to Memo directly. The browser still inserts the text.
(function (root) {
  "use strict";

  const Memo = root.Memo || (root.Memo = {});
  const guard = { host: null, onEvent: null };
  const types = [
    "keydown", "keypress", "keyup", "beforeinput", "input", "copy", "cut", "paste",
    "compositionstart", "compositionupdate", "compositionend", "focusin", "focusout"
  ];

  function intercept(event) {
    if (!guard.host) return;
    if (event.target === guard.host) {
      event.stopImmediatePropagation();
      if (guard.onEvent) guard.onEvent(event);
    } else if (event.type === "focusout" && event.relatedTarget === guard.host) {
      // Otherwise dialogs that trap focus would pull it straight back out of Memo.
      event.stopImmediatePropagation();
    }
  }

  types.forEach((type) => window.addEventListener(type, intercept, true));
  Memo.guard = guard;
})(globalThis);
