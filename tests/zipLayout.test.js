import { describe, expect, it } from "vitest";
import { courseFolderName, materialFolderPath, mergedPdfPath } from "../src/helpers/zipLayout.js";

const course = { subjectName: "Database Management System", subjectCode: "UE24CS351A" };
const C = "Database_Management_System_UE24CS351A";

describe("zip layout", () => {
  it("names the course folder <Name>_<CODE>", () => {
    expect(courseFolderName(course.subjectName, course.subjectCode)).toBe(C);
    expect(courseFolderName("Physics", "")).toBe("Physics");
  });

  it("puts files in Unit_n/<Type>, with QA and QB per course", () => {
    expect(materialFolderPath({ ...course, unitNumber: 2, contentTypeName: "Slides" })).toBe(`${C}/Unit_2/Slides`);
    expect(materialFolderPath({ ...course, unitNumber: 2, contentTypeName: "QB" })).toBe(`${C}/QB`);
  });

  it("names merged PDFs after the course: per unit in Unit_n, whole course at the root", () => {
    expect(mergedPdfPath({ ...course, scope: "unit", unitNumber: 1, contentTypeName: "Slides" }))
      .toBe(`${C}/Unit_1/Database_Management_System_Unit_1_All_Slides.pdf`);
    expect(mergedPdfPath({ ...course, scope: "unit", unitNumber: 1, contentTypeName: "QA" }))
      .toBe(`${C}/QA/Database_Management_System_Unit_1_All_QA.pdf`);
    expect(mergedPdfPath({ ...course, scope: "subject", contentTypeName: "Notes" }))
      .toBe(`${C}/Database_Management_System_All_Notes.pdf`);
  });
});
