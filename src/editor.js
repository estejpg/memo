// Text edits for the formatting tools. Each returns the range to replace, the new
// text and the selection afterwards. The page applies it as typed input, which
// keeps the browser's own undo history working.
(function (root) {
  "use strict";

  const Memo = root.Memo || (root.Memo = {});

  const WRAPS = {
    bold: ["**", "**", "bold text"],
    italic: ["*", "*", "italic text"],
    underline: ["<u>", "</u>", "underlined text"],
    strike: ["~~", "~~", "struck text"],
    mark: ["==", "==", "highlighted text"],
    code: ["`", "`", "code"]
  };
  const PREFIXES = {
    h1: { match: /^# /, clear: /^#{1,6} /, make: () => "# " },
    h2: { match: /^## /, clear: /^#{1,6} /, make: () => "## " },
    task: { match: /^\s*[-*] \[[ xX]\] /, clear: /^\s*(?:[-*]|\d+\.) (?:\[[ xX]\] )?/, make: () => "- [ ] " },
    bullet: { match: /^\s*[-*] (?!\[[ xX]\] )/, clear: /^\s*(?:[-*]|\d+\.) (?:\[[ xX]\] )?/, make: () => "- " },
    number: { match: /^\s*\d+\. /, clear: /^\s*(?:[-*]|\d+\.) (?:\[[ xX]\] )?/, make: (index) => `${index + 1}. ` },
    quote: { match: /^> /, clear: /^> /, make: () => "> " }
  };

  function wrap(value, start, end, [before, after, placeholder]) {
    const selected = value.slice(start, end);
    const outside = value.slice(start - before.length, start) === before && value.slice(end, end + after.length) === after;
    // A single * next to another * belongs to bold, not italic.
    const partOfBold = before === "*" && value[start - 2] === "*" && value[start - 3] !== "*";
    if (outside && !partOfBold) {
      const from = start - before.length;
      return { from, to: end + after.length, text: selected, start: from, end: from + selected.length };
    }
    const inside = selected.length >= before.length + after.length && selected.startsWith(before) && selected.endsWith(after);
    if (inside && !(before === "*" && selected.startsWith("**") && !selected.startsWith("***"))) {
      const text = selected.slice(before.length, selected.length - after.length);
      return { from: start, to: end, text, start, end: start + text.length };
    }
    const inner = selected || placeholder;
    return {
      from: start,
      to: end,
      text: before + inner + after,
      start: start + before.length,
      end: start + before.length + inner.length
    };
  }

  function prefix(value, start, end, rule) {
    const from = value.lastIndexOf("\n", start - 1) + 1;
    const lineEnd = value.indexOf("\n", end > start && value[end - 1] === "\n" ? end - 1 : end);
    const to = lineEnd === -1 ? value.length : lineEnd;
    const lines = value.slice(from, to).split("\n");
    const remove = lines.every((line) => rule.match.test(line));
    const text = lines.map((line, index) => (remove ? "" : rule.make(index)) + line.replace(rule.clear, "")).join("\n");
    if (lines.length > 1) return { from, to, text, start: from, end: from + text.length };
    const caret = Math.max(from, end + text.length - (to - from));
    return { from, to, text, start: caret, end: caret };
  }

  function formatText(type, value, start, end) {
    const selected = value.slice(start, end);
    if (type === "code" && selected.includes("\n")) {
      const text = `\`\`\`\n${selected}\n\`\`\``;
      return { from: start, to: end, text, start: start + 4, end: start + 4 + selected.length };
    }
    if (type === "link") {
      const isUrl = /^https?:\/\/\S+$/.test(selected);
      const label = isUrl || !selected ? "link" : selected;
      const url = isUrl ? selected : "https://";
      const urlStart = start + label.length + 3;
      const selectLabel = isUrl || !selected;
      return {
        from: start,
        to: end,
        text: `[${label}](${url})`,
        start: selectLabel ? start + 1 : urlStart,
        end: selectLabel ? start + 1 + label.length : urlStart + url.length
      };
    }
    if (WRAPS[type]) return wrap(value, start, end, WRAPS[type]);
    if (PREFIXES[type]) return prefix(value, start, end, PREFIXES[type]);
    return null;
  }

  // Enter inside a list starts the next item. On an empty item it ends the list.
  function continueList(value, start, end) {
    if (start !== end) return null;
    const from = value.lastIndexOf("\n", start - 1) + 1;
    const line = value.slice(from, start);
    const item = line.match(/^(\s*)([-*]|(\d+)\.)\s(\[[ xX]\]\s)?/);
    const quote = line.match(/^> /);
    const marker = item ? item[0] : quote ? quote[0] : "";
    if (!marker) return null;
    if (!line.slice(marker.length).trim()) {
      const next = value.indexOf("\n", start);
      if (value.slice(start, next === -1 ? value.length : next).trim()) return null;
      return { from, to: start, text: "", start: from, end: from };
    }
    const bullet = item ? (item[3] ? `${Number(item[3]) + 1}.` : item[2]) : "";
    const text = item ? `\n${item[1]}${bullet} ${item[4] ? "[ ] " : ""}` : "\n> ";
    return { from: start, to: start, text, start: start + text.length, end: start + text.length };
  }

  Object.assign(Memo, { continueList, formatText });
})(globalThis);
