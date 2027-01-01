import { load, remove } from "../utils/storage.js";

export const subscribeToDownloadStatus = (key, onStatus) => {
  let changed = false;
  const listener = (changes, areaName) => {
    if (areaName !== "local" || !changes[key]) return;
    changed = true;
    if (changes[key].newValue) onStatus(changes[key].newValue);
  };

  chrome.storage.onChanged.addListener(listener);
  load(key)
    .then((status) => {
      if (status && !changed) onStatus(status);
    })
    .catch(() => {});

  return () => chrome.storage.onChanged.removeListener(listener);
};

export const clearDownloadStatus = (key) => remove(key).catch(() => {});
