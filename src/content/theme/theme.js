import { ACADEMY_APP_PATH_PREFIX } from "../academyPage.js";
import { applyTheme, themeValues } from "./themeApply.js";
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
  if (!location.pathname.startsWith(ACADEMY_APP_PATH_PREFIX)) return;

  apply(await loadThemeValues());
  watchInlineAccent();
  subscribeToThemeValues(apply);
}
