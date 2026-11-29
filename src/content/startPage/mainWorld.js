import { MENU_ITEM_ID_PREFIX, MENU_LIST_ID, isHome, menuItemFor } from "../academyPage.js";
import { isKnownPage, START_PAGE_ATTR, START_PAGE_HOME } from "./startPage.js";

// Runs in the page's world at document_start (manifest "world": "MAIN"), so the
// jQuery hook is in place before any of Academy's own scripts run (issue #34).

// How long a held-back Home click waits for the start page setting to arrive.
const PENDING_HOME_TIMEOUT_MS = 4000;
// After we open the start page, Academy may still fire its own Home click
// (for example from a late load handler). Swallow those for this long.
const AFTER_OPEN_GRACE_MS = 4000;
// Give up entirely if nothing has happened this long after the load event.
const AFTER_LOAD_TIMEOUT_MS = 8000;

const GUARD = "__pesuMaxStartPageHook";

let finished = false;
let openedAt = 0;
let pendingHome = null;
let pendingTimer = null;
let jquery = null;
let originalTrigger = null;

function stopWatching() {
  observer.disconnect();
  clearTimeout(pendingTimer);
  window.removeEventListener("load", onLoad);
}

function finish() {
  finished = true;
  stopWatching();
  document.removeEventListener("click", onUserNavigation, true);
}

function releaseHome() {
  const fallback = pendingHome;
  pendingHome = null;
  finish();
  if (fallback) originalTrigger.apply(fallback.target, fallback.args);
}

function onUserNavigation(event) {
  if (event.isTrusted && event.target.closest?.(`#${MENU_LIST_ID} li`)) {
    pendingHome = null;
    finish();
  }
}

function openStartPage(wanted) {
  pendingHome = null;
  stopWatching();
  openedAt = Date.now();
  originalTrigger.call(jquery(wanted), "click");
  // Keep swallowing automatic Home clicks for a short while, then step aside.
  setTimeout(finish, AFTER_OPEN_GRACE_MS);
}

function settleStartPage() {
  if (finished || openedAt || !jquery) return;
  const page = document.documentElement.getAttribute(START_PAGE_ATTR);
  if (!isKnownPage(page)) return;

  if (page === START_PAGE_HOME) {
    releaseHome();
    return;
  }

  // Wait for Academy's own Home click, or for the page to finish loading.
  if (!pendingHome && document.readyState !== "complete") return;
  const wanted = menuItemFor(page);
  if (!wanted) {
    // The menu has no such entry (for example a different program): show Home.
    if (pendingHome || document.readyState === "complete") releaseHome();
    return;
  }

  openStartPage(wanted);
}

function holdHome(target, args) {
  pendingHome = { target, args };
  clearTimeout(pendingTimer);
  pendingTimer = setTimeout(releaseHome, PENDING_HOME_TIMEOUT_MS);
  settleStartPage();
}

function hookTrigger(value) {
  if (!value?.fn || typeof value.fn.trigger !== "function" || jquery) return;
  jquery = value;
  originalTrigger = value.fn.trigger;
  value.fn.trigger = function (type) {
    const target = this[0];
    if (!finished && type === "click" && target instanceof Element &&
        target.id.startsWith(MENU_ITEM_ID_PREFIX) && isHome(target)) {
      if (openedAt) return this; // the start page is already showing
      holdHome(this, arguments);
      return this;
    }
    return originalTrigger.apply(this, arguments);
  };
  settleStartPage();
}

function onLoad() {
  settleStartPage();
  setTimeout(() => {
    if (!finished && !openedAt) releaseHome();
  }, AFTER_LOAD_TIMEOUT_MS);
}

const observer = new MutationObserver(settleStartPage);

function install() {
  if (window[GUARD]) return;
  window[GUARD] = true;

  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: [START_PAGE_ATTR]
  });
  document.addEventListener("click", onUserNavigation, true);
  window.addEventListener("load", onLoad);

  if (window.jQuery || window.$) {
    hookTrigger(window.jQuery || window.$);
    return;
  }

  let current;
  Object.defineProperty(window, "$", {
    configurable: true,
    get: () => current,
    set: (value) => {
      current = value;
      Object.defineProperty(window, "$", { configurable: true, writable: true, value });
      hookTrigger(value);
    }
  });
}

install();
