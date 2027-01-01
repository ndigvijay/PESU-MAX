import { ACADEMY_BASE_URL, ACADEMY_PROFILE_PATH } from "../helpers/academyAuth.js";
import { IS_EXTENSION_PAGE } from "../utils/extensionPage.js";

const ACADEMY_ORIGIN = new URL(ACADEMY_BASE_URL).origin;
const ACADEMY_START_URL = `${ACADEMY_BASE_URL}${ACADEMY_PROFILE_PATH}`;

const callTabs = (method, ...args) =>
  new Promise((resolve, reject) => {
    chrome.tabs[method](...args, (result) => {
      const error = chrome.runtime.lastError;
      if (error) reject(new Error(error.message));
      else resolve(result);
    });
  });

export const isAcademyTab = (tab) => {
  try {
    return new URL(tab.url).origin === ACADEMY_ORIGIN;
  } catch (error) {
    return false;
  }
};

export const getActiveTab = async () => {
  const [tab] = await callTabs("query", { active: true, currentWindow: true });
  return tab || null;
};

export const subscribeToActiveTab = (onChange) => {
  const handleUpdated = (tabId, changeInfo, tab) => {
    if (tab.active && (changeInfo.url || changeInfo.status)) onChange();
  };
  const handleActivated = () => onChange();

  chrome.tabs.onUpdated.addListener(handleUpdated);
  chrome.tabs.onActivated.addListener(handleActivated);
  return () => {
    chrome.tabs.onUpdated.removeListener(handleUpdated);
    chrome.tabs.onActivated.removeListener(handleActivated);
  };
};

export const goToAcademyTab = async () => {
  const [tab] = await callTabs("query", { url: `${ACADEMY_ORIGIN}/*` });
  if (!tab) {
    await callTabs("create", { url: ACADEMY_START_URL });
    return;
  }
  await callTabs("update", tab.id, { active: true });
  chrome.windows.update(tab.windowId, { focused: true });
};

export const openAcademySignIn = async () => {
  if (!IS_EXTENSION_PAGE) {
    window.location.assign(ACADEMY_START_URL);
    return;
  }
  const tab = await getActiveTab();
  await callTabs("update", tab.id, { url: ACADEMY_START_URL });
  window.close();
};

export const reloadActiveTab = async () => {
  const tab = await getActiveTab();
  await callTabs("reload", tab.id);
};

export const sendToActiveTab = async (message) => {
  const tab = await getActiveTab();
  const response = await callTabs("sendMessage", tab.id, message);
  if (response?.error) throw new Error(response.error);
  return response?.data;
};
