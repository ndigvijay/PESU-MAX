import { DEFAULT_MERGE_MODE } from "../helpers/mergeModes.js";

export const fetchPesuData = ({ search, semester, page, limit }) => {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage({
      action: "getPESUDataPagination",
      type: "nested",
      search,
      semester,
      page,
      limit
    }, (response) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
        return;
      }
      if (response?.error) {
        reject(new Error(response.error));
        return;
      }
      resolve(response?.data || null);
    });
  });
};


export const fetchAllPesuData = () => {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage({ action: "getAllPESUData" }, (response) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
        return;
      }
      if (!response?.data) {
        reject(new Error("No data received"));
        return;
      }
      resolve(response.data);
    });
  });
};

export const refetchAllPesuData = () => {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage({ action: "refetchPESUData" }, (response) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
        return;
      }
      if (response?.error) {
        reject(new Error(response.error));
        return;
      }
      resolve(response?.data);
    });
  });
};


export const fetchSemesters = () => {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage({ action: "getSemestersData" }, (response) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
        return;
      }
      resolve(response?.data || [{ value: "all", label: "All Semesters" }]);
    });
  });
};


const MATERIAL_DOWNLOAD_PORT = "materialDownload";
const KEEP_ALIVE_MS = 20 * 1000;

// Runs the download over a port, pinging it so the background service worker
// isn't stopped during a long download (see handleMaterialDownloadPort).
export const downloadMaterials = (selectedItems, contentTypes, mergeOptions = {}, mergeMode = DEFAULT_MERGE_MODE, onProgress) => {
  return new Promise((resolve, reject) => {
    let settled = false;
    const port = chrome.runtime.connect({ name: MATERIAL_DOWNLOAD_PORT });
    const keepAlive = setInterval(() => {
      try {
        port.postMessage({ type: "ping" });
      } catch {
        // The port is gone; onDisconnect reports it.
      }
    }, KEEP_ALIVE_MS);

    const finish = (callback) => {
      if (settled) return;
      settled = true;
      clearInterval(keepAlive);
      try {
        port.disconnect();
      } catch {
        // Already closed.
      }
      callback();
    };

    port.onMessage.addListener((message) => {
      if (message?.type === "progress") onProgress?.(message.progress);
      else if (message?.type === "done") finish(() => resolve({ success: true, ...message.result }));
      else if (message?.type === "error") finish(() => reject(new Error(message.error || "Download failed")));
    });

    port.onDisconnect.addListener(() => {
      finish(() => reject(new Error(chrome.runtime.lastError?.message || "The download stopped unexpectedly. Please try again.")));
    });

    port.postMessage({
      type: "start",
      request: {
        selectedItems,
        contentTypes,
        mergeOptions,
        mergeMode,
        mergeSlides: Boolean(mergeOptions?.slides)
      }
    });
  });
};


export const getBackgroundFetchStatus = () => {
  return new Promise((resolve) => {
    chrome.storage.local.get("fetchStatus", (result) => {
      resolve(result.fetchStatus?.pesuData === true);
    });
  });
};


export const subscribeToStorageChanges = (onStatusChange, onDataChange) => {
  const listener = (changes) => {
    if (changes.fetchStatus && onStatusChange) {
      onStatusChange(changes.fetchStatus.newValue?.pesuData === true);
    }
    if (changes.pesuData && onDataChange) {
      onDataChange();
    }
  };
  chrome.storage.onChanged.addListener(listener);
  return () => chrome.storage.onChanged.removeListener(listener);
};
