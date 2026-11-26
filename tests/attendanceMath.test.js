import { describe, expect, it } from "vitest";
import {
  attendancePercent,
  attendanceStatus,
  classesCanSkip,
  classesNeeded,
  meetsTarget,
  normalizeTarget,
  projectAttendance
} from "../src/helpers/attendanceMath.js";

// Brute force reference: simulate one class at a time.
const skipByCounting = (a, t, target) => {
  let m = 0;
  while ((a * 100) / (t + m + 1) >= target) m += 1;
  return m;
};
const needByCounting = (a, t, target) => {
  let k = 0;
  while (((a + k) * 100) / (t + k) < target) k += 1;
  return k;
};

describe("attendancePercent", () => {
  it("is exact rather than truncated", () => {
    expect(attendancePercent(44, 56)).toBeCloseTo(78.5714, 3);
    expect(attendancePercent(0, 10)).toBe(0);
  });

  it("rejects impossible counts", () => {
    expect(attendancePercent(5, 0)).toBeNull();
    expect(attendancePercent(6, 5)).toBeNull();
    expect(attendancePercent(null, 5)).toBeNull();
    expect(attendancePercent(1.5, 5)).toBeNull();
  });
});

describe("normalizeTarget", () => {
  it("accepts 0 < target <= 100", () => {
    expect(normalizeTarget("75")).toBe(75);
    expect(normalizeTarget(85.5)).toBe(85.5);
    expect(normalizeTarget("100")).toBe(100);
  });

  it("rejects empty, zero and out-of-range input (no Infinity results)", () => {
    expect(normalizeTarget("")).toBeNull();
    expect(normalizeTarget("0")).toBeNull();
    expect(normalizeTarget(101)).toBeNull();
    expect(normalizeTarget("abc")).toBeNull();
  });
});

describe("classesCanSkip", () => {
  it("matches the real cases seen on PESU Academy", () => {
    expect(classesCanSkip(44, 56, 75)).toBe(2); // 44/58 = 75.86%, 44/59 = 74.6%
    expect(classesCanSkip(47, 55, 75)).toBe(7);
    expect(classesCanSkip(55, 77, 75)).toBe(0);
  });

  it("returns 0 exactly on the target and when below it", () => {
    expect(classesCanSkip(75, 100, 75)).toBe(0);
    expect(classesCanSkip(3, 4, 75)).toBe(0);
    expect(classesCanSkip(1, 10, 75)).toBe(0);
  });

  it("returns null for an unusable target instead of Infinity", () => {
    expect(classesCanSkip(10, 10, 0)).toBeNull();
    expect(classesCanSkip(10, 10, "")).toBeNull();
  });

  it("agrees with counting class by class", () => {
    for (let total = 1; total <= 60; total += 1) {
      for (let attended = 0; attended <= total; attended += 1) {
        for (const target of [50, 75, 80, 85, 90]) {
          expect(classesCanSkip(attended, total, target)).toBe(skipByCounting(attended, total, target));
        }
      }
    }
  });
});

describe("classesNeeded", () => {
  it("matches the real cases seen on PESU Academy", () => {
    expect(classesNeeded(55, 77, 75)).toBe(11);
    expect(classesNeeded(36, 50, 75)).toBe(6);
    expect(classesNeeded(44, 56, 75)).toBe(0);
  });

  it("is Infinity for 100% once a class was missed", () => {
    expect(classesNeeded(9, 10, 100)).toBe(Infinity);
    expect(classesNeeded(10, 10, 100)).toBe(0);
  });

  it("agrees with counting class by class", () => {
    for (let total = 1; total <= 60; total += 1) {
      for (let attended = 0; attended <= total; attended += 1) {
        for (const target of [50, 75, 80, 85, 90]) {
          expect(classesNeeded(attended, total, target)).toBe(needByCounting(attended, total, target));
        }
      }
    }
  });
});

describe("meetsTarget", () => {
  it("uses exact counts, not the truncated percentage", () => {
    expect(meetsTarget(3, 4, 75)).toBe(true);
    expect(meetsTarget(74, 99, 75)).toBe(false); // 74.75% shows as 74 on PESU
    expect(meetsTarget(151, 200, 75.5)).toBe(true);
  });
});

describe("projectAttendance", () => {
  it("works out what is still possible before the last working day", () => {
    const plan = projectAttendance({ attended: 55, total: 77, remaining: 4, target: 75 });
    expect(plan.reachable).toBe(false);
    expect(plan.bestPercent).toBeCloseTo((59 / 81) * 100, 6);
    expect(plan.mustAttend).toBe(4);
    expect(plan.canSkip).toBe(0);
  });

  it("counts how many remaining classes can be missed", () => {
    const plan = projectAttendance({ attended: 47, total: 55, remaining: 10, target: 75 });
    // Finish with 65 classes; need ceil(48.75) = 49 attended, have 47 + 10 possible.
    expect(plan.reachable).toBe(true);
    expect(plan.canSkip).toBe(8);
    expect(plan.mustAttend).toBe(2);
  });

  it("never lets you skip more than the classes left", () => {
    const plan = projectAttendance({ attended: 50, total: 50, remaining: 3, target: 75 });
    expect(plan.canSkip).toBe(3);
    expect(plan.worstPercent).toBeCloseTo((50 / 53) * 100, 6);
  });

  it("handles no classes left", () => {
    const plan = projectAttendance({ attended: 30, total: 40, remaining: 0, target: 75 });
    expect(plan).toMatchObject({ reachable: true, canSkip: 0, mustAttend: 0 });
  });

  it("returns null for bad input", () => {
    expect(projectAttendance({ attended: 5, total: 0, remaining: 1, target: 75 })).toBeNull();
    expect(projectAttendance({ attended: 5, total: 10, remaining: -1, target: 75 })).toBeNull();
  });
});

describe("attendanceStatus", () => {
  it("buckets percentages like the Attendance page colours", () => {
    expect(attendanceStatus(74.9)).toBe("low");
    expect(attendanceStatus(75)).toBe("borderline");
    expect(attendanceStatus(85)).toBe("borderline");
    expect(attendanceStatus(85.1)).toBe("safe");
    expect(attendanceStatus(null)).toBe("unknown");
  });
});
