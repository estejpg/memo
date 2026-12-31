// Runs before the page paints, so a new tab never flashes the wrong theme.
document.documentElement.dataset.theme =
  localStorage.getItem("memo-theme") || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
