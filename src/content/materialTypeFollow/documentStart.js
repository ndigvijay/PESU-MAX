import { ACADEMY_APP_PATH_PREFIX } from "../academyPage.js";

function injectMainWorld() {
  const script = document.createElement("script");
  script.src = chrome.runtime.getURL("content/materialTypeFollowMain.js");
  script.async = false;
  script.onload = script.onerror = () => script.remove();
  (document.head || document.documentElement).appendChild(script);
}

if (location.pathname.startsWith(ACADEMY_APP_PATH_PREFIX)) injectMainWorld();
