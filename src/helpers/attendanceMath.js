// Attendance maths shared by the Attendance page, its calculator and the planner.
// Everything works on whole classes: attended / total, with targets in percent.

export const DEFAULT_ATTENDANCE_TARGET = 75;

// Allow for floating point noise such as 0.75 * 100 = 75.00000000000001.
const EPSILON = 1e-9;

const isCount = (value) => Number.isInteger(value) && value >= 0;

export function isValidCounts(attended, total) {
  return isCount(attended) && isCount(total) && total > 0 && attended <= total;
}

// Exact percentage (not the whole number PESU Academy shows, which is truncated).
export function attendancePercent(attended, total) {
  if (!isValidCounts(attended, total)) return null;
  return (attended / total) * 100;
}

// Turns whatever the user typed into a usable target, or null if it is not one.
export function normalizeTarget(value) {
  const target = typeof value === "number" ? value : parseFloat(String(value ?? "").trim());
  if (!Number.isFinite(target) || target <= 0 || target > 100) return null;
  return target;
}

export function meetsTarget(attended, total, target) {
  const t = normalizeTarget(target);
  if (!isValidCounts(attended, total) || t === null) return false;
  return attended * 100 >= t * total - EPSILON;
}

// Most classes that can be missed in a row while staying at or above the target.
export function classesCanSkip(attended, total, target) {
  const t = normalizeTarget(target);
  if (!isValidCounts(attended, total) || t === null) return null;
  const skippable = Math.floor((attended * 100 - t * total) / t + EPSILON);
  return Math.max(0, skippable);
}

// Fewest classes that must be attended in a row to reach the target.
// Infinity when the target can never be reached (100% after missing a class).
export function classesNeeded(attended, total, target) {
  const t = normalizeTarget(target);
  if (!isValidCounts(attended, total) || t === null) return null;
  if (meetsTarget(attended, total, t)) return 0;
  if (t >= 100) return Infinity;
  return Math.ceil((t * total - attended * 100) / (100 - t) - EPSILON);
}

// What is still possible when only `remaining` more classes will be held.
export function projectAttendance({ attended, total, remaining, target }) {
  const t = normalizeTarget(target);
  if (!isValidCounts(attended, total) || t === null || !isCount(remaining)) return null;

  const finalTotal = total + remaining;
  const bestPercent = ((attended + remaining) / finalTotal) * 100;
  const worstPercent = (attended / finalTotal) * 100;
  const reachable = (attended + remaining) * 100 >= t * finalTotal - EPSILON;

  // Classes that can be missed out of the remaining ones and still finish on target.
  const canSkip = reachable
    ? Math.min(remaining, Math.floor(attended + remaining - (t * finalTotal) / 100 + EPSILON))
    : 0;

  return {
    remaining,
    finalTotal,
    bestPercent,
    worstPercent,
    reachable,
    canSkip: Math.max(0, canSkip),
    mustAttend: reachable ? remaining - Math.max(0, canSkip) : remaining
  };
}

export function attendanceStatus(percent, target = DEFAULT_ATTENDANCE_TARGET) {
  if (percent === null || percent === undefined) return "unknown";
  if (percent < target - EPSILON) return "low";
  if (percent <= target + 10 + EPSILON) return "borderline";
  return "safe";
}
