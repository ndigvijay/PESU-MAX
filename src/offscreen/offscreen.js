// Chrome-only helper page. Chrome's service worker can't call URL.createObjectURL, and
// turning a large zip into a data: URL fails once it passes Chrome's ~512 MB string limit
// ("Invalid string length"). The background streams the zip here in chunks and gets back a
// blob: URL that chrome.downloads can save.

const PORT_NAME = "pesuMaxBlob";
const urls = new Set();

function base64ToBytes(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== PORT_NAME) return;
  const parts = [];

  port.onMessage.addListener((message) => {
    if (message?.type === "hello") {
      port.postMessage({ type: "ready" });
    } else if (message?.type === "chunk") {
      // Wrap each chunk in a Blob right away: the browser keeps blob data outside this
      // page's memory (on disk if it is large), so a 2 GB zip doesn't pile up here.
      parts.push(new Blob([base64ToBytes(message.data)]));
      port.postMessage({ type: "ack" });
    } else if (message?.type === "finish") {
      const url = URL.createObjectURL(new Blob(parts, { type: message.mimeType || "application/octet-stream" }));
      parts.length = 0;
      urls.add(url);
      port.postMessage({ type: "url", url });
    } else if (message?.type === "revoke" && urls.has(message.url)) {
      URL.revokeObjectURL(message.url);
      urls.delete(message.url);
      port.postMessage({ type: "revoked", remaining: urls.size });
    }
  });
});
