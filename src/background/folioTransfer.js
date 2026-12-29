import { bytesToBase64 } from '../helpers/blobEncoding.js';

const folioUrl = 'https://youngcaptainkeos.github.io/Folio/';
const chunkSize = 512 * 1024;
const transfers = new Map();
const rejected = { ok: false };

function settle(job, ok) {
  clearTimeout(job.timer);
  clearTimeout(job.deadline);
  transfers.delete(job.token);
  job.resolve(ok);
}

function resetTimer(job, timeout) {
  clearTimeout(job.timer);
  job.timer = setTimeout(() => settle(job, false), timeout);
}

export function sendToFolio(blob) {
  if (!chrome.runtime.onMessageExternal || globalThis.browser?.runtime?.getBrowserInfo ||
      blob.size > 512 * 1024 * 1024) return Promise.resolve(false);
  const token = Array.from(crypto.getRandomValues(new Uint8Array(16)),
    byte => byte.toString(16).padStart(2, '0')).join('');
  return new Promise(resolve => {
    const job = { token, blob, resolve, offset: 0 };
    transfers.set(token, job);
    resetTimer(job, 20_000);
    job.deadline = setTimeout(() => settle(job, false), 180_000);
    const fragment = new URLSearchParams({ pesumate: chrome.runtime.id, transfer: token });
    job.opened = chrome.tabs.create({ url: folioUrl + '#' + fragment });
    job.opened.catch(() => settle(job, false));
  });
}

async function respondToTransfer(message, sender) {
  const job = transfers.get(message.token);
  if (!job || (await job.opened).id !== sender.tab.id || !transfers.has(job.token)) return rejected;
  if (message.action === 'info' && !job.receiving) {
    job.receiving = true;
    resetTimer(job, 30_000);
    return { ok: true, size: job.blob.size, chunkSize };
  }
  if (!job.receiving) return rejected;
  if (message.action === 'failed' || (message.action === 'done' && job.offset === job.blob.size)) {
    settle(job, message.action === 'done');
    return { ok: true };
  }
  if (message.action !== 'read' || job.reading || message.offset !== job.offset || job.offset >= job.blob.size) return rejected;
  job.reading = true;
  try {
    resetTimer(job, 30_000);
    const offset = job.offset;
    const bytes = new Uint8Array(await job.blob.slice(offset, offset + chunkSize).arrayBuffer());
    job.offset += bytes.length;
    return { ok: true, offset, data: bytesToBase64(bytes) };
  } finally { job.reading = false; }
}

chrome.runtime.onMessageExternal?.addListener((message, sender, respond) => {
  if (message?.type !== 'pesumate:folio' || sender.frameId !== 0 || !Number.isInteger(sender.tab?.id) ||
      sender.url?.split(/[?#]/)[0] !== folioUrl || typeof message.token !== 'string' ||
      !/^[a-f0-9]{32}$/.test(message.token)) return false;
  respondToTransfer(message, sender).then(respond, () => respond(rejected));
  return true;
});
