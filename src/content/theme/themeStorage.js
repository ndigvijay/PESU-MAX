import { load } from "../../utils/storage.js";
import {
  THEME_DARK_ACCENT_KEY,
  THEME_DARK_KEY,
  THEME_FONT_KEY,
  THEME_PALETTE_KEY,
} from "../../utils/storageKeys.js";

const THEME_KEYS = [THEME_PALETTE_KEY, THEME_FONT_KEY, THEME_DARK_KEY, THEME_DARK_ACCENT_KEY];

export const loadThemeValues = () =>
  Promise.all(THEME_KEYS.map((key) => load(key))).then(([theme, font, dark, darkAccent]) => ({
    theme,
    font,
    dark,
    darkAccent,
  }));

export function subscribeToThemeValues(onChange) {
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local" || !THEME_KEYS.some((key) => changes[key])) return;
    loadThemeValues().then(onChange).catch(() => {});
  });
}
