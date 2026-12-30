import { getMenuReorderSnapshot, startMenuEdit } from "./menuReorder.js";

export const MENU_REORDER_STATE_ACTION = "getMenuReorderState";
export const START_MENU_EDIT_ACTION = "startMenuEdit";

export function listenForMenuReorderMessages() {
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === MENU_REORDER_STATE_ACTION) {
      sendResponse({ data: getMenuReorderSnapshot() });
    }
    if (request.action === START_MENU_EDIT_ACTION) {
      sendResponse({ data: startMenuEdit() });
    }
  });
}
