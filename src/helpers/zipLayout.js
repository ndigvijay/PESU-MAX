// Where files go inside a course material zip:
//
//   <Course_Name>_<CODE>/
//     Unit_1/Slides/1.2.1_<file>.pdf             (Notes and Assignments likewise)
//     Unit_1/<Course_Name>_Unit_1_All_Slides.pdf  (per-unit merge)
//     QB/<files>, QB/<Course_Name>_Unit_1_All_QB.pdf   (QA likewise; kept per course)
//     <Course_Name>_All_Slides.pdf                (whole-course merge, at the course root)
//
// Merged PDFs are named after the course rather than its code, so they read well
// once they leave the zip.

export const sanitizePathPart = (name) => String(name || 'file')
  .replace(/[<>:"/\|?*]/g, '_')
  .replace(/\s+/g, '_')
  .substring(0, 100);

export const courseFolderName = (subjectName, subjectCode) => {
  const name = sanitizePathPart(subjectName);
  return subjectCode ? `${name}_${sanitizePathPart(subjectCode)}` : name;
};

const unitNumberOf = (unitNumber) => {
  const number = Number(unitNumber);
  return Number.isInteger(number) && number > 0 ? number : 1;
};

export const unitFolderName = (unitNumber) => `Unit_${unitNumberOf(unitNumber)}`;

// QB and QA are kept per course, not per unit.
const COURSE_LEVEL_TYPES = new Set(['QA', 'QB']);

export function materialFolderPath({ subjectName, subjectCode, unitNumber, contentTypeName }) {
  const course = courseFolderName(subjectName, subjectCode);
  const type = sanitizePathPart(contentTypeName);
  return COURSE_LEVEL_TYPES.has(type)
    ? `${course}/${type}`
    : `${course}/${unitFolderName(unitNumber)}/${type}`;
}

// scope: 'unit' or 'subject'.
export function mergedPdfPath({ scope, subjectName, subjectCode, unitNumber, contentTypeName }) {
  const course = courseFolderName(subjectName, subjectCode);
  const type = sanitizePathPart(contentTypeName);
  const prefix = sanitizePathPart(subjectName);
  if (scope !== 'unit') return `${course}/${prefix}_All_${type}.pdf`;

  const unit = unitFolderName(unitNumber);
  const fileName = `${prefix}_${unit}_All_${type}.pdf`;
  return COURSE_LEVEL_TYPES.has(type) ? `${course}/${type}/${fileName}` : `${course}/${unit}/${fileName}`;
}
