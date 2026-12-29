import { load } from "../../utils/storage.js";
import {
  THEME_DARK_ACCENT_KEY,
  THEME_DARK_KEY,
  THEME_FONT_KEY,
  THEME_PALETTE_KEY,
} from "../../utils/storageKeys.js";
import { isAcademyLoginPath, isAcademyThemePath } from "../academyPage.js";
import { LOGIN_ATTR, applyTheme, themeValues } from "./themeApply.js";
import { applyInlineAccent, watchInlineAccent } from "./themeInlineAccent.js";
import { writeThemeMirror } from "./themeMirror.js";

const THEME_KEYS = [THEME_PALETTE_KEY, THEME_FONT_KEY, THEME_DARK_KEY, THEME_DARK_ACCENT_KEY];

const loadValues = () =>
  Promise.all(THEME_KEYS.map((key) => load(key))).then(([theme, font, dark, darkAccent]) => ({
    theme,
    font,
    dark,
    darkAccent,
  }));

const apply = (values) => {
  const normalized = themeValues(values);
  applyTheme(normalized);
  applyInlineAccent();
  writeThemeMirror(normalized);
};

// Off by default
export async function initTheme() {
  if (!isAcademyThemePath(location.pathname)) return;

  if (isAcademyLoginPath(location.pathname)) {
    document.documentElement.setAttribute(LOGIN_ATTR, "");
    const logo = document.querySelector(".login-header img[src*=\"logoPesu\"]");
    if (logo) logo.setAttribute("alt", "PESU-MAX");
  }

  apply(await loadValues());
  watchInlineAccent();

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local" || !THEME_KEYS.some((key) => changes[key])) return;
    loadValues().then(apply).catch(() => {});
  });
}
