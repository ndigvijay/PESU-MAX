import { createBulkMaterialExport, downloadNotificationFiles } from './downloadHelper.js';
import { blobToDataUrl } from './blobEncoding.js';
import { CONTENT_TYPE_IDS } from './pesuAPI.js';
import { DEFAULT_MERGE_MODE } from './mergeModes.js';
import { sendToFolio } from '../background/folioTransfer.js';

const DEFAULT_CONTENT_TYPES = [CONTENT_TYPE_IDS.slides];

export async function handleBulkDownload(selectedItems, contentTypes, mergeOptions = {}, mergeSlides = false, mergeMode = DEFAULT_MERGE_MODE, sender, sendResponse, format = 'zip') {
  if (!selectedItems || selectedItems.length === 0) {
    sendResponse({ error: "No items selected" });
    return;
  }

  const typesToDownload = (contentTypes && contentTypes.length > 0) 
    ? contentTypes 
    : DEFAULT_CONTENT_TYPES;

  // Track download progress
  let port = null;
  if (sender.tab?.id) {
    try {
      port = chrome.tabs.connect(sender.tab.id, { name: "downloadProgress" });
    } catch (e) {
      console.log("Could not establish progress port");
    }
  }

  const progressCallback = (progress) => {
    if (port) {
      try {
        port.postMessage(progress);
      } catch (e) {
        // Port may be disconnected
      }
    }
  };

  try {
    const output = ['zip', 'folio', 'open-folio'].includes(format) ? format : 'zip';
    const result = await createBulkMaterialExport(selectedItems, progressCallback, typesToDownload, {
      mergeOptions, mergeSlides, mergeMode, format: output
    });
    if (output === 'open-folio') {
      progressCallback({ current: 1, total: 1, currentItem: 'Opening Folio Web…', status: 'packing' });
      if (await sendToFolio(result.blob)) {
        sendResponse({ success: true, delivery: 'opened-folio', stats: result.stats });
        return;
      }
    }
    const zip = output === 'zip';
    const dataUrl = await blobToDataUrl(result.blob, zip ? 'application/zip' : 'application/octet-stream');
    const downloadId = await triggerChromeDownload(dataUrl, `PESU_Materials_${Date.now()}.${zip ? 'zip' : 'folio'}`, true);
    const delivery = output === 'open-folio' ? 'folio-fallback' : output;
    sendResponse({ success: true, downloadId, delivery, stats: result.stats });
  } catch (error) {
    console.error("Bulk download error:", error);
    sendResponse({ error: error.message });
  } finally {
    try { port?.disconnect(); } catch { /* already disconnected */ }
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
