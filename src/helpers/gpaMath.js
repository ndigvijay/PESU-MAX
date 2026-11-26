// GPA maths for the SGPA/CGPA calculators and the target planner.

// PESU grade points.
export const GRADE_POINTS = {
  S: 10,
  A: 9,
  B: 8,
  C: 7,
  D: 6,
  E: 5,
  F: 0
};

const toNumber = (value) => {
  const number = typeof value === "number" ? value : parseFloat(String(value ?? "").trim());
  return Number.isFinite(number) ? number : null;
};

// Rounds to 2 decimals the way PESU displays GPAs, avoiding 7.005 -> 7.00 float surprises.
export function roundGpa(value) {
  if (!Number.isFinite(value)) return null;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatGpa(value) {
  const rounded = roundGpa(value);
  return rounded === null ? "—" : rounded.toFixed(2);
}

// courses: [{ credits, grade }]. Failed (F) courses count towards the credits.
export function computeSgpa(courses = []) {
  let credits = 0;
  let points = 0;

  for (const course of courses) {
    const courseCredits = toNumber(course?.credits);
    const gradePoints = GRADE_POINTS[course?.grade];
    if (courseCredits === null || courseCredits <= 0 || gradePoints === undefined) continue;
    credits += courseCredits;
    points += courseCredits * gradePoints;
  }

  return credits > 0 ? { sgpa: points / credits, credits } : { sgpa: null, credits: 0 };
}

// The credits an SGPA was averaged over. PESU counts failed courses in the SGPA,
// so a semester's registered credits are its weight, not the credits earned.
export function semesterWeight(semester) {
  const registered = toNumber(semester?.totalCredits);
  if (registered !== null && registered > 0) return registered;
  const credits = toNumber(semester?.credits);
  return credits !== null && credits > 0 ? credits : 0;
}

// semesters: [{ credits, totalCredits?, sgpa }]. Semesters without results are skipped.
export function computeCgpa(semesters = []) {
  let credits = 0;
  let points = 0;

  for (const semester of semesters) {
    const weight = semesterWeight(semester);
    const sgpa = toNumber(semester?.sgpa);
    if (weight <= 0 || sgpa === null || sgpa < 0 || sgpa > 10) continue;
    credits += weight;
    points += weight * sgpa;
  }

  return credits > 0 ? { cgpa: points / credits, credits } : { cgpa: null, credits: 0 };
}

// SGPA needed over the next `nextCredits` credits to reach `targetCgpa`.
// Returns { required, achievable } or null when the inputs are not usable.
export function requiredSgpaForTarget({ cgpa, credits, nextCredits, targetCgpa }) {
  const current = toNumber(cgpa);
  const done = toNumber(credits);
  const upcoming = toNumber(nextCredits);
  const target = toNumber(targetCgpa);
  if (current === null || done === null || done < 0 || upcoming === null || upcoming <= 0) return null;
  if (target === null || target < 0 || target > 10) return null;

  const required = (target * (done + upcoming) - current * done) / upcoming;
  return {
    required,
    achievable: required <= 10 + 1e-9,
    alreadyThere: required <= 0
  };
}
