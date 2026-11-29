import { describe, expect, it } from "vitest";
import {
  GRADE_POINTS,
  computeCgpa,
  computeSgpa,
  formatGpa,
  requiredSgpaForTarget,
  roundGpa,
  semesterWeight
} from "../src/helpers/gpaMath.js";

describe("GRADE_POINTS", () => {
  it("uses PESU's 10-point scale", () => {
    expect(GRADE_POINTS).toEqual({ S: 10, A: 9, B: 8, C: 7, D: 6, E: 5, F: 0 });
  });
});

describe("computeSgpa", () => {
  it("weights grades by credits", () => {
    const result = computeSgpa([
      { credits: "4", grade: "A" },
      { credits: "4", grade: "B" },
      { credits: 2, grade: "S" }
    ]);
    expect(result.credits).toBe(10);
    expect(result.sgpa).toBeCloseTo((36 + 32 + 20) / 10, 10);
  });

  it("counts failed courses towards the credits", () => {
    const result = computeSgpa([
      { credits: 4, grade: "A" },
      { credits: 4, grade: "F" }
    ]);
    expect(result.sgpa).toBe(4.5);
    expect(result.credits).toBe(8);
  });

  it("skips incomplete rows and returns null when nothing is usable", () => {
    expect(computeSgpa([{ credits: "", grade: "A" }, { credits: 3, grade: "" }])).toEqual({ sgpa: null, credits: 0 });
    expect(computeSgpa([])).toEqual({ sgpa: null, credits: 0 });
  });
});

describe("computeCgpa", () => {
  it("reproduces the CGPA PESU shows from semester SGPAs", () => {
    const semesters = [
      { credits: 24, totalCredits: 24, sgpa: 7.21 },
      { credits: 24, totalCredits: 24, sgpa: 6.54 },
      { credits: 24, totalCredits: 24, sgpa: 7.21 },
      { credits: 24, totalCredits: 24, sgpa: 7.21 }
    ];
    expect(formatGpa(computeCgpa(semesters).cgpa)).toBe("7.04");
  });

  it("weights a semester with a failed course by its registered credits", () => {
    // 20 of 24 credits earned: the SGPA was averaged over all 24.
    const semesters = [
      { credits: 24, totalCredits: 24, sgpa: 8 },
      { credits: 20, totalCredits: 24, sgpa: 6 }
    ];
    expect(computeCgpa(semesters)).toEqual({ cgpa: 7, credits: 48 });
  });

  it("falls back to credits for manually added semesters", () => {
    expect(semesterWeight({ credits: "22" })).toBe(22);
    expect(computeCgpa([{ credits: "20", sgpa: "9" }, { credits: 20, sgpa: 7 }]).cgpa).toBe(8);
  });

  it("ignores semesters without credits or with an impossible SGPA", () => {
    expect(computeCgpa([{ credits: 0, sgpa: 0 }, { credits: 10, sgpa: 11 }])).toEqual({ cgpa: null, credits: 0 });
  });
});

describe("requiredSgpaForTarget", () => {
  it("finds the SGPA needed next semester", () => {
    const result = requiredSgpaForTarget({ cgpa: 7.04, credits: 96, nextCredits: 24, targetCgpa: 7.5 });
    expect(result.required).toBeCloseTo((7.5 * 120 - 7.04 * 96) / 24, 10);
    expect(result.achievable).toBe(true);
  });

  it("flags targets that need more than a 10", () => {
    const result = requiredSgpaForTarget({ cgpa: 6, credits: 96, nextCredits: 24, targetCgpa: 8 });
    expect(result.achievable).toBe(false);
  });

  it("notices when the target is already met", () => {
    expect(requiredSgpaForTarget({ cgpa: 9, credits: 96, nextCredits: 24, targetCgpa: 7 }).alreadyThere).toBe(true);
  });

  it("returns null for unusable input", () => {
    expect(requiredSgpaForTarget({ cgpa: 7, credits: 96, nextCredits: 0, targetCgpa: 8 })).toBeNull();
    expect(requiredSgpaForTarget({ cgpa: 7, credits: 96, nextCredits: 20, targetCgpa: 11 })).toBeNull();
  });
});

describe("roundGpa / formatGpa", () => {
  it("rounds half up to two decimals", () => {
    expect(roundGpa(7.005)).toBe(7.01);
    expect(formatGpa(7)).toBe("7.00");
    expect(formatGpa(null)).toBe("—");
  });
});
