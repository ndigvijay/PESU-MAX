// Every (topic, content type) pair a download asks PESU Academy for.
//
// Pairs where Academy's own count for that topic is 0 are skipped: they always
// came back empty and were listed as "No files or text content found for this
// topic", hundreds of times for a full semester. Types Academy shows no count
// for (or data saved before counts were kept) are still requested.
export function downloadTasksFor(selectedItems = [], contentTypes = []) {
  const tasks = [];
  for (const item of selectedItems) {
    for (const contentType of contentTypes) {
      if (item?.resourceCounts?.[contentType] === 0) continue;
      tasks.push({ item, contentType });
    }
  }
  return tasks;
}
