import { ACADEMY_APP_PATH_PREFIX, hasLoginForm } from "./academyPage.js";

// Tells the background whether the user is signed in, so it only talks to
// PESU Academy while there is a session to use.
export function reportAcademyPageState() {
  let signedIn = null;
  if (hasLoginForm()) {
    signedIn = false;
  } else if (window.location.pathname.startsWith(ACADEMY_APP_PATH_PREFIX)) {
    signedIn = true;
  }

  if (signedIn === null) return;

  try {
    chrome.runtime.sendMessage({ action: "academyPageState", signedIn }, () => {
      // Read lastError so a sleeping or reloading background is not reported as an error.
      void chrome.runtime.lastError;
    });
  } catch {
    // The extension was reloaded under this page; nothing to report to.
  }
}
