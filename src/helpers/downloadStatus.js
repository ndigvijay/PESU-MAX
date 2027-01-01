import { load, save } from "../utils/storage.js";
import { MATERIAL_DOWNLOAD_STATUS_KEY, PYQ_DOWNLOAD_STATUS_KEY } from "../utils/storageKeys.js";

export const DOWNLOAD_RUNNING = "running";
export const DOWNLOAD_FINISHED = "finished";

const STATUS_KEYS = [MATERIAL_DOWNLOAD_STATUS_KEY, PYQ_DOWNLOAD_STATUS_KEY];
const INTERRUPTED_ERROR = "The download was interrupted. Please start it again.";
const PROGRESS_SAVE_INTERVAL_MS = 500;
const KEEP_ALIVE_INTERVAL_MS = 20 * 1000;

let interruptedSettled = null;

async function settleInterrupted(key) {
  const status = await load(key);
  if (status?.state !== DOWNLOAD_RUNNING) return;
  await save(key, {
    state: DOWNLOAD_FINISHED,
    result: { success: false, error: INTERRUPTED_ERROR }
  });
}

export function settleInterruptedDownloads() {
  interruptedSettled ??= Promise.all(STATUS_KEYS.map(settleInterrupted)).catch(() => {});
  return interruptedSettled;
}

export async function keepWorkerAlive(task) {
  const timer = setInterval(() => chrome.runtime.getPlatformInfo(() => {}), KEEP_ALIVE_INTERVAL_MS);
  try {
    return await task();
  } finally {
    clearInterval(timer);
  }
}

export async function trackDownload(key) {
  await settleInterruptedDownloads();
  await save(key, { state: DOWNLOAD_RUNNING, progress: null });

  let savedAt = 0;
  let savedStatus = null;

  return {
    update(progress) {
      const now = Date.now();
      if (progress.status === savedStatus && now - savedAt < PROGRESS_SAVE_INTERVAL_MS) return;
      savedAt = now;
      savedStatus = progress.status;
      save(key, { state: DOWNLOAD_RUNNING, progress }).catch(() => {});
    },
    finish: (result) => save(key, { state: DOWNLOAD_FINISHED, result }).catch(() => {})
  };
}
