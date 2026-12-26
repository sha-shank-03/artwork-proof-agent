export type Theme = "light" | "dark";
const KEY = "site-theme";
const BAR_COLOUR: Record<Theme, string> = { light: "#fbfbfe", dark: "#08071a" };

/** The reader's own choice if they made one, otherwise what their device uses. */
export function currentTheme(): Theme {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    /* Storage can be blocked. The device setting still works. */
  }
  return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}
export function showTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", BAR_COLOUR[theme]);
}
export function saveTheme(theme: Theme) {
  showTheme(theme);
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    /* The choice lasts until the page is closed. */
  }
}
