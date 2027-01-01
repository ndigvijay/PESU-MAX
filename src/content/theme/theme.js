import { isAcademyLoginPath, isAcademyThemePath } from "../academyPage.js";
import { LOGIN_ATTR, applyTheme, themeValues } from "./themeApply.js";
import { applyInlineAccent, watchInlineAccent } from "./themeInlineAccent.js";
import { writeThemeMirror } from "./themeMirror.js";
import { loadThemeValues, subscribeToThemeValues } from "./themeStorage.js";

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

  apply(await loadThemeValues());
  watchInlineAccent();
  subscribeToThemeValues(apply);
}
