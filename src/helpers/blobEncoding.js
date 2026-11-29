// Slice and chunk sizes must stay multiples of 3 so only the final chunk carries base64 padding.
const BLOB_SLICE_BYTES = 3 * 256 * 1024;
const CHAR_CODE_CHUNK_BYTES = 3 * 8 * 1024;

function bytesToBase64(bytes) {
  let binary = '';

  for (let offset = 0; offset < bytes.length; offset += CHAR_CODE_CHUNK_BYTES) {
    binary += String.fromCharCode.apply(null, bytes.subarray(offset, offset + CHAR_CODE_CHUNK_BYTES));
  }

  return btoa(binary);
}

export async function blobToDataUrl(blob, mimeType) {
  const parts = [`data:${mimeType};base64,`];

  for (let offset = 0; offset < blob.size; offset += BLOB_SLICE_BYTES) {
    const slice = blob.slice(offset, offset + BLOB_SLICE_BYTES);
    parts.push(bytesToBase64(new Uint8Array(await slice.arrayBuffer())));
  }

  return parts.join('');
}

const OBJECT_URL_LIFETIME_MS = 5 * 60 * 1000;

// A URL that chrome.downloads.download accepts in both browsers. Chrome's service
// worker has no URL.createObjectURL, so it gets a data URL; Firefox refuses data
// URLs for downloads ("Access denied for URL data:"), so it gets a blob URL.
// Above this size Chrome's background hands the file to the offscreen page instead of
// building a data: URL, which fails past Chrome's ~512 MB string limit.
const OFFSCREEN_MIN_BYTES = 32 * 1024 * 1024;
// 12 MiB of bytes is 16 MiB of base64, well under Chrome's 64 MiB message cap.
const OFFSCREEN_CHUNK_BYTES = 12 * 1024 * 1024;
const OFFSCREEN_PORT = 'pesuMaxBlob';
const OFFSCREEN_PAGE = 'offscreen/index.html';
const offscreenUrls = new Set();

const canUseOffscreen = () => typeof chrome !== 'undefined' && Boolean(chrome.offscreen?.createDocument);

async function ensureOffscreenDocument() {
  if (chrome.offscreen.hasDocument && await chrome.offscreen.hasDocument()) return;
  try {
    await chrome.offscreen.createDocument({
      url: OFFSCREEN_PAGE,
      reasons: ['BLOBS'],
      justification: 'Create download links for large zip files'
    });
  } catch (error) {
    // Another download created it first.
    if (!/single offscreen document/i.test(error?.message || '')) throw error;
  }
}

// Sends one message and waits for the reply of the given type.
function request(port, message, replyType) {
  return new Promise((resolve, reject) => {
    const onMessage = (reply) => {
      if (reply?.type !== replyType) return;
      port.onMessage.removeListener(onMessage);
      port.onDisconnect.removeListener(onDisconnect);
      resolve(reply);
    };
    const onDisconnect = () => {
      port.onMessage.removeListener(onMessage);
      reject(new Error('The download helper page closed unexpectedly'));
    };
    port.onMessage.addListener(onMessage);
    port.onDisconnect.addListener(onDisconnect);
    port.postMessage(message);
  });
}

async function connectToOffscreen() {
  await ensureOffscreenDocument();
  // The page may still be starting up; give it a few tries.
  for (let attempt = 0; attempt < 5; attempt++) {
    const port = chrome.runtime.connect({ name: OFFSCREEN_PORT });
    try {
      await Promise.race([
        request(port, { type: 'hello' }, 'ready'),
        new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 1000))
      ]);
      return port;
    } catch {
      try { port.disconnect(); } catch { /* already closed */ }
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
  }
  throw new Error('Could not start the download helper page');
}

async function blobToOffscreenUrl(blob, mimeType) {
  const port = await connectToOffscreen();
  try {
    for (let offset = 0; offset < blob.size; offset += OFFSCREEN_CHUNK_BYTES) {
      const bytes = new Uint8Array(await blob.slice(offset, offset + OFFSCREEN_CHUNK_BYTES).arrayBuffer());
      await request(port, { type: 'chunk', data: bytesToBase64(bytes) }, 'ack');
    }
    const { url } = await request(port, { type: 'finish', mimeType }, 'url');
    offscreenUrls.add(url);
    return url;
  } finally {
    try { port.disconnect(); } catch { /* already closed */ }
  }
}

async function revokeOffscreenUrl(url) {
  offscreenUrls.delete(url);
  try {
    const port = await connectToOffscreen();
    const { remaining } = await request(port, { type: 'revoke', url }, 'revoked');
    port.disconnect();
    if (remaining === 0 && offscreenUrls.size === 0) await chrome.offscreen.closeDocument();
  } catch {
    // Nothing to clean up if the page is already gone.
  }
}

// A URL that chrome.downloads.download accepts in both browsers:
// - Firefox's background page can make blob: URLs (Firefox refuses data: URLs here).
// - Chrome's service worker can't, so small files become data: URLs and large ones get a
//   blob: URL from the offscreen page.
// Pass { autoRevoke: false } to free the blob yourself (with revokeDownloadUrl) once
// the download has finished, which matters for very large files.
export async function blobToDownloadUrl(blob, mimeType, { autoRevoke = true } = {}) {
  if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
    const typed = mimeType && blob.type !== mimeType ? new Blob([blob], { type: mimeType }) : blob;
    const url = URL.createObjectURL(typed);
    if (autoRevoke) setTimeout(() => URL.revokeObjectURL(url), OBJECT_URL_LIFETIME_MS);
    return url;
  }
  if (blob.size >= OFFSCREEN_MIN_BYTES && canUseOffscreen()) {
    const url = await blobToOffscreenUrl(blob, mimeType);
    if (autoRevoke) setTimeout(() => void revokeOffscreenUrl(url), OBJECT_URL_LIFETIME_MS);
    return url;
  }
  return blobToDataUrl(blob, mimeType);
}

export function revokeDownloadUrl(url) {
  if (typeof url !== 'string' || !url.startsWith('blob:')) return;
  if (offscreenUrls.has(url)) {
    void revokeOffscreenUrl(url);
  } else if (typeof URL.revokeObjectURL === 'function') {
    URL.revokeObjectURL(url);
  }
}
