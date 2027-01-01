const PAPER_MARKER = /question paper\s*\]/i;
const MONTH = "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
const SESSION = new RegExp(
  `\\b(${MONTH})(?![a-z])(?:\\s*[-–/&]\\s*(${MONTH})(?![a-z]))?[\\s.,-]*((?:19|20)\\d{2}|\\d{2})?(?:\\s*[-–/]\\s*(\\d{2})\\b)?`,
  "gi"
);
const VARIANT = /\b(?:solutions?|scheme|answers?|make\s*-?\s*up|supplementary|model)\b/i;

const shortMonth = (month) => month[0].toUpperCase() + month.slice(1, 3).toLowerCase();

const examType = (text) => {
  if (/summer term/i.test(text)) return "Summer Term";
  return /\bESA\b|end semester/i.test(text) ? "ESA" : "Exam";
};

export function pyqHeading({ title = "", year }) {
  const marker = title.match(PAPER_MARKER);
  const text = marker ? title.slice(marker.index + marker[0].length) : "";
  const session = [...text.matchAll(SESSION)].pop();
  if (!session || VARIANT.test(text)) {
    return title;
  }

  const [, firstMonth, lastMonth, startYear, endYear] = session;
  const titleYear = endYear || startYear;
  const sessionYear = titleYear ? `20${titleYear.slice(-2)}` : year;
  const months = [firstMonth, lastMonth].filter(Boolean).map(shortMonth).join("-");
  return [examType(text), [months, sessionYear].filter(Boolean).join(" ")].join(" · ");
}

export function pyqSubjectName(title = "") {
  const markerIndex = title.toLowerCase().indexOf("[e resource");
  return markerIndex > 0 ? title.slice(0, markerIndex).trim() : "";
}

const comparable = (name) => String(name || "").toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]/g, "");

export function isSameSubject(first, second) {
  return comparable(first) === comparable(second);
}
