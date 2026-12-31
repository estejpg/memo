// Markdown preview. Everything is escaped first and only known tags are added
// back, so note text can never become live HTML.
(function (root) {
  "use strict";

  const Memo = root.Memo || (root.Memo = {});
  const LIST_ITEM = /^(\s*)([-*]|\d+\.)\s+(?:\[([ xX])\]\s+)?(.*)$/;
  const HEADING = /^(#{1,6})\s+(.+?)\s*#*$/;
  const FENCE = /^\s*```/;
  const RULE = /^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/;
  const QUOTE = /^>\s?/;
  // Private-use characters mark finished pieces of HTML while the rest is parsed.
  const OPEN = "\uE000";
  const CLOSE = "\uE001";

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function sanitizeUrl(value) {
    const url = String(value || "").trim();
    if (/^(https?:\/\/|mailto:)\S+$/i.test(url)) return url;
    if (/^[\w-]+(\.[\w-]+)+([/:?#]\S*)?$/.test(url)) return `https://${url}`;
    return "";
  }

  function renderInline(source) {
    const pieces = [];
    const stash = (html) => `${OPEN}${pieces.push(html) - 1}${CLOSE}`;
    const link = (url) => stash(`<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">`);

    let text = String(source).replace(/[\uE000\uE001]/g, "");
    text = text.replace(/`([^`]+)`/g, (_match, code) => stash(`<code>${escapeHtml(code)}</code>`));
    text = text.replace(/!?\[([^\]\n]+)\]\(((?:[^()\s]|\([^()\s]*\))+)\)/g, (_match, label, url) => {
      const safe = sanitizeUrl(url);
      return safe ? link(safe) + label + stash("</a>") : label;
    });
    text = text.replace(/\bhttps?:\/\/[^\s<>"'\uE000\uE001]+/g, (match) => {
      const url = match.replace(/[.,;:!?)\]*~=]+$/, "");
      return link(url) + stash(escapeHtml(url)) + stash("</a>") + match.slice(url.length);
    });

    text = escapeHtml(text)
      .replace(/\*\*(?=\S)(.+?)(?<=\S)\*\*/g, "<strong>$1</strong>")
      .replace(/~~(?=\S)(.+?)(?<=\S)~~/g, "<s>$1</s>")
      .replace(/==(?=\S)(.+?)(?<=\S)==/g, "<mark>$1</mark>")
      .replace(/\*(?=\S)([^*]+?)(?<=\S)\*/g, "<em>$1</em>")
      .replace(/&lt;u&gt;(.*?)&lt;\/u&gt;/g, "<u>$1</u>");

    return text.replace(/\uE000(\d+)\uE001/g, (_match, index) => pieces[Number(index)]);
  }

  function renderList(items) {
    const depth = items[0].indent;
    const ordered = items[0].ordered;
    let html = "";
    let index = 0;
    while (index < items.length && items[index].ordered === ordered) {
      const item = items[index];
      index += 1;
      const children = [];
      while (index < items.length && items[index].indent > depth) {
        children.push(items[index]);
        index += 1;
      }
      const nested = children.length ? renderList(children) : "";
      const content = renderInline(item.text);
      html += item.task
        ? `<li class="task"><label><input type="checkbox" data-line="${item.line}"${item.checked ? " checked" : ""}><span>${content}</span></label>${nested}</li>`
        : `<li>${content}${nested}</li>`;
    }
    const start = ordered && items[0].number !== 1 ? ` start="${items[0].number}"` : "";
    const list = ordered ? `<ol${start}>${html}</ol>` : `<ul>${html}</ul>`;
    return list + (index < items.length ? renderList(items.slice(index)) : "");
  }

  function renderMarkdown(source) {
    const lines = String(source || "").replace(/\r\n?/g, "\n").split("\n");
    const html = [];
    let index = 0;

    const startsBlock = (line) =>
      !line.trim() || FENCE.test(line) || HEADING.test(line) || RULE.test(line) || QUOTE.test(line) || LIST_ITEM.test(line);

    while (index < lines.length) {
      const line = lines[index];
      if (!line.trim()) {
        index += 1;
      } else if (FENCE.test(line)) {
        const code = [];
        index += 1;
        while (index < lines.length && !FENCE.test(lines[index])) code.push(lines[index++]);
        index += 1;
        html.push(`<pre><code>${escapeHtml(code.join("\n"))}</code></pre>`);
      } else if (HEADING.test(line)) {
        const [, marks, text] = line.match(HEADING);
        html.push(`<h${marks.length}>${renderInline(text)}</h${marks.length}>`);
        index += 1;
      } else if (RULE.test(line)) {
        html.push("<hr>");
        index += 1;
      } else if (QUOTE.test(line)) {
        const quote = [];
        while (index < lines.length && QUOTE.test(lines[index])) quote.push(lines[index++].replace(QUOTE, ""));
        html.push(`<blockquote>${quote.map(renderInline).join("<br>")}</blockquote>`);
      } else if (LIST_ITEM.test(line)) {
        const items = [];
        while (index < lines.length && LIST_ITEM.test(lines[index]) && !RULE.test(lines[index])) {
          const [, space, marker, check, text] = lines[index].match(LIST_ITEM);
          items.push({
            indent: space.replace(/\t/g, "  ").length,
            ordered: /\d/.test(marker),
            number: parseInt(marker, 10) || 1,
            task: check !== undefined,
            checked: /x/i.test(check || ""),
            text,
            line: index
          });
          index += 1;
        }
        html.push(renderList(items));
      } else {
        const paragraph = [];
        while (index < lines.length && !startsBlock(lines[index])) paragraph.push(lines[index++]);
        html.push(`<p>${paragraph.map(renderInline).join("<br>")}</p>`);
      }
    }
    return html.join("");
  }

  function toggleTask(source, lineIndex) {
    const lines = String(source).split("\n");
    const line = lines[lineIndex];
    if (line === undefined) return source;
    lines[lineIndex] = line.replace(/^(\s*(?:[-*]|\d+\.)\s+)\[([ xX])\]/, (_match, prefix, mark) =>
      `${prefix}[${mark === " " ? "x" : " "}]`
    );
    return lines.join("\n");
  }

  Object.assign(Memo, { escapeHtml, renderInline, renderMarkdown, sanitizeUrl, toggleTask });
})(globalThis);
