// Runs before the page paints, so the full page never flashes the wrong theme.
document.documentElement.dataset.theme =
  localStorage.getItem("memo-theme") || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
