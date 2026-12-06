import { createBulkDownloadZip, downloadNotificationFiles } from './downloadHelper.js';
import { blobToDownloadUrl, revokeDownloadUrl } from './blobEncoding.js';
import { CONTENT_TYPE_IDS } from './pesuAPI.js';
import { DEFAULT_MERGE_MODE } from './mergeModes.js';

const DEFAULT_CONTENT_TYPES = [CONTENT_TYPE_IDS.slides];

export async function handleBulkDownload(selectedItems, contentTypes, mergeOptions = {}, mergeSlides = false, mergeMode = DEFAULT_MERGE_MODE, sender, sendResponse) {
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
    const result = await createBulkDownloadZip(selectedItems, progressCallback, typesToDownload, {
      mergeOptions,
      mergeSlides,
      mergeMode
    });
    
    // Freed once the browser has written the file, not on a timer, so a Save dialog
    // left open for a while doesn't lose the zip.
    const dataUrl = await blobToDownloadUrl(result.blob, 'application/zip', { autoRevoke: false });
    const releaseWhenDone = (downloadId) => {
      const listener = (delta) => {
        if (delta.id !== downloadId || !delta.state || delta.state.current === 'in_progress') return;
        chrome.downloads.onChanged.removeListener(listener);
        revokeDownloadUrl(dataUrl);
      };
      chrome.downloads.onChanged.addListener(listener);
    };

    chrome.downloads.download({
      url: dataUrl,
      filename: `PESU_Materials_${Date.now()}.zip`,
      saveAs: true
    }, (downloadId) => {
      if (chrome.runtime.lastError) {
        console.error("Download error:", chrome.runtime.lastError);
        revokeDownloadUrl(dataUrl);
        sendResponse({ 
          error: chrome.runtime.lastError.message,
          stats: result.stats 
        });
      } else {
        releaseWhenDone(downloadId);
        sendResponse({
          success: true,
          downloadId: downloadId,
          stats: result.stats
        });
      }
      
      if (port) {
        try {
          port.disconnect();
        } catch (e) {}
      }
    });
  } catch (error) {
    console.error("Bulk download error:", error);
    sendResponse({ error: error.message });
    
    if (port) {
      try {
        port.disconnect();
      } catch (e) {}
    }
  }
}


function triggerChromeDownload(url, filename) {
  return new Promise((resolve, reject) => {
    chrome.downloads.download(
      {
        url,
        filename,
        saveAs: false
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
        const dataUrl = await blobToDownloadUrl(file.blob, file.mimeType || 'application/octet-stream');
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
