import { createBulkDownloadZip, downloadNotificationFiles } from './downloadHelper.js';
import { blobToDataUrl } from './blobEncoding.js';
import { CONTENT_TYPE_IDS } from './pesuAPI.js';
import { DEFAULT_MERGE_MODE } from './mergeModes.js';
import { trackDownload } from './downloadStatus.js';
import { MATERIAL_DOWNLOAD_STATUS_KEY } from '../utils/storageKeys.js';

const DEFAULT_CONTENT_TYPES = [CONTENT_TYPE_IDS.slides];

export async function handleBulkDownload(selectedItems, contentTypes, mergeOptions = {}, mergeSlides = false, mergeMode = DEFAULT_MERGE_MODE, trackStatus, sender, sendResponse) {
  if (!selectedItems || selectedItems.length === 0) {
    sendResponse({ error: "No items selected" });
    return;
  }

  const typesToDownload = (contentTypes && contentTypes.length > 0) 
    ? contentTypes 
    : DEFAULT_CONTENT_TYPES;

  const tracker = trackStatus ? await trackDownload(MATERIAL_DOWNLOAD_STATUS_KEY) : null;
  tracker?.update({
    current: 0,
    total: selectedItems.length * typesToDownload.length,
    currentItem: "Starting...",
    status: "downloading"
  });
  let port = null;
  if (!tracker && sender.tab?.id) {
    try {
      port = chrome.tabs.connect(sender.tab.id, { name: "downloadProgress" });
    } catch (e) {
      console.log("Could not establish progress port");
    }
  }

  const progressCallback = (progress) => {
    tracker?.update(progress);
    if (port) {
      try {
        port.postMessage(progress);
      } catch (e) {
        // Port may be disconnected
      }
    }
  };

  let response;
  let stats;
  try {
    const result = await createBulkDownloadZip(selectedItems, progressCallback, typesToDownload, {
      mergeOptions,
      mergeSlides,
      mergeMode
    });
    stats = result.stats;

    const dataUrl = await blobToDataUrl(result.blob, 'application/zip');
    const downloadId = await triggerChromeDownload(dataUrl, `PESU_Materials_${Date.now()}.zip`, true);
    response = { success: true, downloadId, stats };
  } catch (error) {
    console.error("Bulk download error:", error);
    response = { success: false, error: error.message, stats };
  }

  await tracker?.finish(response);
  sendResponse(response);

  if (port) {
    try {
      port.disconnect();
    } catch (e) {}
  }
}


function triggerChromeDownload(url, filename, saveAs = false) {
  return new Promise((resolve, reject) => {
    chrome.downloads.download(
      {
        url,
        filename,
        saveAs
      },
      (downloadId) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }
        resolve(downloadId);
      }
    );
  });
}

export async function handleNotificationDownload(notification, sendResponse) {
  if (!notification) {
    sendResponse({ error: "No notification provided" });
    return;
  }

  try {
    const { files, failed } = await downloadNotificationFiles(notification);
    let downloadedCount = 0;

    for (const file of files) {
      try {
        const dataUrl = await blobToDataUrl(file.blob, file.mimeType || 'application/octet-stream');
        await triggerChromeDownload(dataUrl, file.filename);
        downloadedCount++;
      } catch (error) {
        failed.push({
          name: file.filename,
          error: error.message || "Could not save this file"
        });
      }
    }

    sendResponse({
      success: true,
      downloadedCount,
      failedCount: failed.length,
      failed
    });
  } catch (error) {
    sendResponse({ error: error.message || "Could not download file" });
  }
}
