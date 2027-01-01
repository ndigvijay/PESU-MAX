export const MENU_LIST_ID = "studentProfilePESUHomeMenu";
export const MENU_ITEM_ID_PREFIX = "menuTab_";
export const MENU_URL_ATTR = "data-url";
export const SIDE_MENU_SELECTOR = ".menu-left";
export const SIDE_MENU_CONTENT_SELECTOR = ".content-right";
export const SIDE_MENU_TOGGLE_SELECTOR = "a.lefttogglemenulink";
export const SIDE_MENU_NAME_SELECTOR = ".menu-name";
export const SIDE_MENU_ARROW_SELECTOR = ".dropdown-arrow";
export const SIDE_MENU_STATE_ATTR = "data-name";
export const SIDE_MENU_SHOWN = "shown";
export const SIDE_MENU_HIDDEN = "hidden";
export const ACADEMY_APP_PATH_PREFIX = "/Academy/s/";
const ACADEMY_LOGIN_PATHS = ["/Academy", "/Academy/"];
export const ACADEMY_HOME_URL_MARKER = "/Home/";
export const LOG_PREFIX = "[PESU-MAX]";
export const CSRF_META_SELECTOR = 'meta[name="csrf-token"]';
export const CSRF_INPUT_SELECTOR = 'input[name="_csrf"]';

const LOGIN_USERNAME_SELECTOR = 'input[name="j_username"]';
const LOGIN_PASSWORD_SELECTOR = 'input[name="j_password"]';
const LOGIN_CAPTCHA_SELECTOR = "#captchaInput, #captchaImg";
// PESU's handler calls form.submit(), which skips the submit event; Enter also lands here as a click.
const LOGIN_SUBMIT_SELECTOR = '[id^="postloginform"]';
const LEGACY_SITE_PASSWORD_STORAGE_KEY = "clientpassword";

export const isAcademyLoginPath = (pathname) => ACADEMY_LOGIN_PATHS.includes(pathname);
export const isAcademyThemePath = (pathname) =>
  pathname.startsWith(ACADEMY_APP_PATH_PREFIX) || isAcademyLoginPath(pathname);

export const menuItems = (list) =>
  [...list.children].filter((el) => el.tagName === "LI" && el.id.startsWith(MENU_ITEM_ID_PREFIX));

export const isHome = (item) =>
  !!item && (item.getAttribute(MENU_URL_ATTR) || "").includes(ACADEMY_HOME_URL_MARKER);

export const menuItemFor = (marker) => {
  const list = document.getElementById(MENU_LIST_ID);
  if (!list) return null;

  const item = menuItems(list).find((entry) =>
    (entry.getAttribute(MENU_URL_ATTR) || "").includes(marker)
  );

  return item || null;
};

const MATERIAL_TABLE_SELECTOR = "#CourseContentId table";

export const materialTables = () =>
  [...document.querySelectorAll(MATERIAL_TABLE_SELECTOR)].filter((table) => {
    const head = table.tHead && table.tHead.rows[0];
    return Boolean(head) && [...head.cells].some((cell) => /^\d+$/.test(cell.id));
  });

export const MATERIAL_ICON_SELECTOR = 'span[class*="pesu-icon"]';
export const MATERIAL_NOTE_SELECTOR = ".info-note";
export const MATERIAL_LEGEND_SELECTOR = "#CourseContentId .indications";

const passwordField = () => document.querySelector(LOGIN_PASSWORD_SELECTOR);

export function hasLoginForm() {
  return Boolean(passwordField());
}

export function loginFormEngaged() {
  const password = passwordField();
  if (!password) return false;

  const username = document.querySelector(LOGIN_USERNAME_SELECTOR);
  const form = password.closest("form");

  return Boolean(username && username.value) ||
    Boolean(password.value) ||
    Boolean(form && document.activeElement && form.contains(document.activeElement));
}

export function readLoginSubmission(target) {
  const button = target instanceof Element ? target.closest(LOGIN_SUBMIT_SELECTOR) : null;
  const form = button && button.form;
  if (!form) return null;

  const username = form.querySelector(LOGIN_USERNAME_SELECTOR);
  const password = form.querySelector(LOGIN_PASSWORD_SELECTOR);
  const credentials = {
    username: username ? username.value.trim() : "",
    password: password ? password.value : ""
  };

  return credentials.username && credentials.password ? credentials : null;
}

// PESU Academy no longer writes this key, but older logins left the plaintext password behind.
export function clearLegacySitePassword() {
  localStorage.removeItem(LEGACY_SITE_PASSWORD_STORAGE_KEY);
}

export function hasCaptchaGate() {
  return Boolean(document.querySelector(LOGIN_CAPTCHA_SELECTOR));
}
