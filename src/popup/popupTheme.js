import { applyTheme, themeValues } from "../content/theme/themeApply.js";
import { readThemeMirror, writeThemeMirror } from "../content/theme/themeMirror.js";
import { loadThemeValues, subscribeToThemeValues } from "../content/theme/themeStorage.js";

const apply = (values) => {
  const normalized = themeValues(values);
  applyTheme(normalized);
  writeThemeMirror(normalized);
};

export function initPopupTheme() {
  applyTheme(themeValues(readThemeMirror()));
  loadThemeValues().then(apply).catch(() => {});
  subscribeToThemeValues(apply);
}
