import { load } from "../utils/storage.js";
import { TOOLBAR_ICON_CLICKED_KEY } from "../utils/storageKeys.js";

const BADGE_COLOR = "#f5821f";

function showBadge(clicked) {
  chrome.action.setBadgeBackgroundColor({ color: BADGE_COLOR });
  chrome.action.setBadgeText({ text: clicked === true ? "" : "NEW" });
}

export function initNewFeatureBadge() {
  load(TOOLBAR_ICON_CLICKED_KEY)
    .then(showBadge)
    .catch((error) => console.error("Could not load the new feature badge:", error));

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes[TOOLBAR_ICON_CLICKED_KEY]) {
      showBadge(changes[TOOLBAR_ICON_CLICKED_KEY].newValue);
    }
  });
}
