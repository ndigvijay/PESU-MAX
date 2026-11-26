import { load } from "../utils/storage.js";
import {
  RELOGIN_GUARD_KEY,
  REJECT_COUNT_KEY,
  SESSION_KEEPER_KEY
} from "../utils/storageKeys.js";
import {
  ACADEMY_BASE_URL,
  ACADEMY_PROFILE_PATH
} from "../helpers/academyAuth.js";
import { forgetStoredCredentials } from "../helpers/academyCredentials.js";
import {
  loginToAcademy,
  probeSession,
  readSessionToken,
  rememberCredentials
} from "../services/academySession.js";
import { syncPageCsrfToken } from "./csrfSync/csrfSync.js";
import { PESU_SESSION_EXPIRED_KEY } from "../helpers/pesuAPI.js";
import {
  ACADEMY_APP_PATH_PREFIX,
  LOG_PREFIX,
  clearLegacySitePassword,
  hasCaptchaGate,
  hasLoginForm,
  loginFormEngaged,
  readLoginSubmission
} from "./academyPage.js";

// Check interval: 4 mins
const SESSION_PING_INTERVAL_MS = 4 * 60 * 1000;
const RELOGIN_MIN_GAP_MS = SESSION_PING_INTERVAL_MS;
const RELOGIN_BACKOFF_MS = 15 * 60 * 1000;
const MAX_RELOGIN_REJECTIONS = 3;
const LOGIN_PAGE_GRACE_MS = 1000;
// Without "Keep me signed in" we only check when the user comes back to the tab,
// so the extension does not keep idle sessions alive on its own.
const RETURN_CHECK_MIN_GAP_MS = 30 * 1000;
const IDLE_BEFORE_CHECK_MS = 10 * 60 * 1000;

// Returns "ok", "failed" or "skipped".
async function attemptReLogin(isCurrent) {
  if (!isCurrent()) return "skipped";
  const blockedUntil = Number(sessionStorage.getItem(RELOGIN_GUARD_KEY) || 0);
  if (Date.now() < blockedUntil) return "skipped";
  sessionStorage.setItem(RELOGIN_GUARD_KEY, String(Date.now() + RELOGIN_MIN_GAP_MS));

  let loggedIn = false;
  try {
    loggedIn = await loginToAcademy();
  } catch (error) {
    console.warn(`${LOG_PREFIX} academy re-login failed:`, error.message);
    return "failed";
  }

  if (!isCurrent() || loggedIn === null) return "skipped";

  if (loggedIn) {
    sessionStorage.removeItem(REJECT_COUNT_KEY);
    return "ok";
  }

  const rejections = Number(sessionStorage.getItem(REJECT_COUNT_KEY) || 0) + 1;
  sessionStorage.setItem(REJECT_COUNT_KEY, String(rejections));
  sessionStorage.setItem(RELOGIN_GUARD_KEY, String(Date.now() + RELOGIN_BACKOFF_MS));

  if (rejections >= MAX_RELOGIN_REJECTIONS) {
    await forgetStoredCredentials();
    console.warn(
      `${LOG_PREFIX} stored academy credentials were rejected repeatedly; cleared`
    );
  } else {
    console.warn(
      `${LOG_PREFIX} academy re-login rejected (${rejections}/${MAX_RELOGIN_REJECTIONS}); ` +
      "credentials kept"
    );
  }
  return "failed";
}

// The App's "Session expired" dialog double-checks and then sends the user to the login page.
function reportSessionExpired() {
  chrome.storage.local.set({ [PESU_SESSION_EXPIRED_KEY]: true });
}

async function readSessionState(keeperOn) {
  // The keeper needs the fresh CSRF token; a plain check only needs alive/dead.
  if (keeperOn) return readSessionToken();
  const alive = await probeSession();
  return alive === null ? null : { alive, csrfToken: null };
}

async function settleAppPage(isCurrent, keeperOn) {
  const session = await readSessionState(keeperOn);
  if (!isCurrent() || session === null) return;
  if (session.alive) {
    // User Logged in
    if (keeperOn) syncPageCsrfToken(session.csrfToken);
    return;
  }

  if (keeperOn) {
    const result = await attemptReLogin(isCurrent);
    if (result === "skipped") return;
    if (result === "ok") {
      const restored = await readSessionToken();
      if (isCurrent() && restored?.alive) syncPageCsrfToken(restored.csrfToken);
      return;
    }
  }

  if (isCurrent()) reportSessionExpired();
}

async function settleLoginPage(isCurrent) {
  if (loginFormEngaged()) return;

  // captcha error
  if (hasCaptchaGate()) {
    console.warn(
      `${LOG_PREFIX} academy login is captcha-gated right now; waiting for a manual login. This is a temp fix used by PESUAcademy to stop DDOS attacks`
    );
    sessionStorage.setItem(RELOGIN_GUARD_KEY, String(Date.now() + RELOGIN_BACKOFF_MS));
    return;
  }

  const result = await attemptReLogin(isCurrent);

  if (!isCurrent()) return;

  if (result === "ok") {
    location.replace(`${ACADEMY_BASE_URL}${ACADEMY_PROFILE_PATH}`);
    return;
  }

  if (result === "failed") location.reload();
}

let generation = 0;
let keeperEnabled = false;

// The login page unloads right after this click, so the background worker does the storing.
function rememberLoginSubmission(event) {
  if (!keeperEnabled) return;
  const credentials = readLoginSubmission(event.target);
  if (credentials) void rememberCredentials(credentials).catch(() => {});
}

let lastCheckAt = 0;

async function settleSession({ keeperOnly = false } = {}) {
  const currentGeneration = generation;
  const isCurrent = () => generation === currentGeneration;
  // Default: OFF
  const keeperOn = (await load(SESSION_KEEPER_KEY)) === true;
  if (keeperOnly && !keeperOn) return;

  if (hasLoginForm()) {
    if (keeperOn) await settleLoginPage(isCurrent);
    return;
  }

  if (!location.pathname.startsWith(ACADEMY_APP_PATH_PREFIX)) return;
  lastCheckAt = Date.now();
  await settleAppPage(isCurrent, keeperOn);
}

function checkOnReturn() {
  if (Date.now() - lastCheckAt < RETURN_CHECK_MIN_GAP_MS) return;
  void settleSession().catch(() => {});
}

function checkAfterIdle() {
  if (Date.now() - lastCheckAt < IDLE_BEFORE_CHECK_MS) return;
  void settleSession().catch(() => {});
}

export function startSessionKeeper() {
  clearLegacySitePassword();
  void load(SESSION_KEEPER_KEY).then((enabled) => {
    keeperEnabled = enabled === true;
  }).catch(() => {});
  document.addEventListener("click", rememberLoginSubmission, true);

  lastCheckAt = Date.now();
  if (hasLoginForm()) {
    setTimeout(() => void settleSession({ keeperOnly: true }).catch(() => {}), LOGIN_PAGE_GRACE_MS);
  } else if (location.pathname.startsWith(ACADEMY_APP_PATH_PREFIX)) {
    void settleSession({ keeperOnly: true }).catch(() => {});
  }

  setInterval(() => void settleSession({ keeperOnly: true }).catch(() => {}), SESSION_PING_INTERVAL_MS);

  // Session expiry (#47): check when the user comes back, and on the first
  // click or key press after a long idle stretch on the same tab.
  window.addEventListener("focus", checkOnReturn);
  document.addEventListener("pointerdown", checkAfterIdle, true);
  document.addEventListener("keydown", checkAfterIdle, true);

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes[SESSION_KEEPER_KEY]) {
      keeperEnabled = changes[SESSION_KEEPER_KEY].newValue === true;
      generation += 1;
      void settleSession({ keeperOnly: true }).catch(() => {});
    }
  });

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) checkOnReturn();
  });
}
