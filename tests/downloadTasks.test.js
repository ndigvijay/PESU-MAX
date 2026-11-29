import { describe, expect, it } from "vitest";
import { downloadTasksFor } from "../src/helpers/downloadTasks.js";

describe("downloadTasksFor", () => {
  it("skips types PESU Academy lists as empty for a topic", () => {
    const item = { classId: "1", resourceCounts: { 2: 3, 3: 0, 6: 0 } };
    expect(downloadTasksFor([item], [2, 3, 6]).map((task) => task.contentType)).toEqual([2]);
  });

  it("still requests types without a count, and items saved before counts were kept", () => {
    expect(downloadTasksFor([{ resourceCounts: { 2: 1 } }], [2, 7]).map((task) => task.contentType)).toEqual([2, 7]);
    expect(downloadTasksFor([{ classId: "x" }], [2, 3])).toHaveLength(2);
  });
});
