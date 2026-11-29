import { createBulkDownloadZip, downloadNotificationFiles } from './downloadHelper.js';
import { blobToDownloadUrl, revokeDownloadUrl } from './blobEncoding.js';
import { CONTENT_TYPE_IDS } from './pesuAPI.js';
import { DEFAULT_MERGE_MODE } from './mergeModes.js';

const DEFAULT_CONTENT_TYPES = [CONTENT_TYPE_IDS.slides];

export const MATERIAL_DOWNLOAD_PORT = "materialDownload";

// Resolves once the browser has finished writing the file (or rejects if the
// download failed or the Save dialog was cancelled).
function waitForDownloadToFinish(downloadId) {
  return new Promise((resolve, reject) => {
    const listener = (delta) => {
      if (delta.id !== downloadId || !delta.state || delta.state.current === 'in_progress') return;
      chrome.downloads.onChanged.removeListener(listener);
      if (delta.state.current === 'complete') resolve();
      else reject(new Error(delta.error?.current === 'USER_CANCELED'
        ? 'The Save dialog was closed, so the zip was not saved.'
        : `Download interrupted (${delta.error?.current || 'unknown reason'})`));
    };
    chrome.downloads.onChanged.addListener(listener);
  });
}

function startDownload(options) {
  return new Promise((resolve, reject) => {
    chrome.downloads.download(options, (downloadId) => {
      if (chrome.runtime.lastError || downloadId === undefined) {
        reject(new Error(chrome.runtime.lastError?.message || 'Download failed'));
      } else {
        resolve(downloadId);
      }
    });
  });
}

// Where the browser saved a finished download (the user may pick another folder or
// name in the Save dialog).
async function savedFilePath(downloadId) {
  try {
    const [item] = await chrome.downloads.search({ id: downloadId });
    return item?.filename || null;
  } catch {
    return null;
  }
}

// "2026-11-29_1239": readable, and sorts by date.
export function zipDateStamp(date = new Date()) {
  const pad = (value) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}_${pad(date.getHours())}${pad(date.getMinutes())}`;
}

export async function runBulkDownload({ selectedItems, contentTypes, mergeOptions = {}, mergeSlides = false, mergeMode = DEFAULT_MERGE_MODE }, onProgress) {
  if (!selectedItems || selectedItems.length === 0) {
    throw new Error("No items selected");
  }

  const typesToDownload = (contentTypes && contentTypes.length > 0)
    ? contentTypes
    : DEFAULT_CONTENT_TYPES;

  const result = await createBulkDownloadZip(selectedItems, onProgress, typesToDownload, {
    mergeOptions,
    mergeSlides,
    mergeMode
  });

  // Freed once the browser has written the file, not on a timer, so a Save dialog
  // left open for a while doesn't lose the zip.
  const url = await blobToDownloadUrl(result.blob, 'application/zip', { autoRevoke: false });
  try {
    const filename = `PESU_Materials_${zipDateStamp()}.zip`;
    const downloadId = await startDownload({ url, filename, saveAs: true, conflictAction: 'uniquify' });
    await waitForDownloadToFinish(downloadId);
    return { success: true, downloadId, savedTo: (await savedFilePath(downloadId)) || filename, stats: result.stats };
  } finally {
    revokeDownloadUrl(url);
  }
}

// A semester's worth of material takes longer than Chrome lets a service worker
// wait on a single message (it is stopped after about 5 minutes), so the download
// stopped midway with nothing saved. The page now opens a port and pings it every
// 20 s; each message counts as activity and keeps the worker alive until the zip
// has been written.
export function handleMaterialDownloadPort(port) {
  let disconnected = false;
  port.onDisconnect.addListener(() => { disconnected = true; });
  const send = (message) => {
    if (disconnected) return;
    try {
      port.postMessage(message);
    } catch {
      disconnected = true;
    }
  };

  port.onMessage.addListener((message) => {
    if (message?.type !== 'start') return;
    runBulkDownload(message.request || {}, (progress) => send({ type: 'progress', progress }))
      .then((result) => send({ type: 'done', result }))
      .catch((error) => send({ type: 'error', error: error?.message || 'Download failed' }));
  });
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
