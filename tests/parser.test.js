import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  getYearofStudent,
  parseAttendance,
  parseCourseUnits,
  parseDownloadLinks,
  parseGpaData,
  parseSemesterDetails,
  parseSemesters,
  parseTextContent,
  parseUnitClasses,
  parseUserProfile,
  resolveDownloadUrl
} from "../src/helpers/parser.js";

const fixture = (name) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), "utf8");

describe("parseSemesters", () => {
  it("reads the option list PESU returns", () => {
    const html = '<option value="3540">Sem-5</option><option value="3201">Sem-4</option>';
    expect(parseSemesters(html)).toEqual([
      { value: "3540", semester: "Sem-5", number: 5 },
      { value: "3201", semester: "Sem-4", number: 4 }
    ]);
  });

  it("tolerates extra attributes, quotes and spacing", () => {
    const html = "<option selected value='12'> Sem - 3 </option>\n<option value=\"12\">Sem-3</option>";
    expect(parseSemesters(html)).toEqual([{ value: "12", semester: "Sem-3", number: 3 }]);
  });

  it("returns an empty list for empty or non-string input (expired session)", () => {
    expect(parseSemesters("")).toEqual([]);
    expect(parseSemesters(null)).toEqual([]);
    expect(parseSemesters({})).toEqual([]);
    expect(parseSemesters("<html><form>login</form></html>")).toEqual([]);
  });
});

describe("parseAttendance", () => {
  const rows = parseAttendance(fixture("attendance.html"));

  it("parses every course row", () => {
    expect(rows.map((row) => row.courseCode)).toEqual([
      "UE24AM342AA1",
      "UE24CS351A",
      "UE24CS399X",
      "UE24CS398X"
    ]);
  });

  it("keeps PESU's shown percentage and the exact one", () => {
    expect(rows[0]).toMatchObject({ attended: 44, total: 56, percentage: 78 });
    expect(rows[0].percentageExact).toBeCloseTo(78.571, 2);
  });

  it("collapses whitespace inside names", () => {
    expect(rows[1].courseName).toBe("Database Management System");
  });

  it("treats NA rows as having no data", () => {
    expect(rows[2]).toMatchObject({ attended: null, total: null, percentage: null, percentageExact: null });
  });

  it("drops impossible counts instead of producing NaN", () => {
    expect(rows[3]).toMatchObject({ attended: null, total: null, percentage: null });
  });

  it("returns an empty list for missing or unrelated HTML", () => {
    expect(parseAttendance("")).toEqual([]);
    expect(parseAttendance(undefined)).toEqual([]);
    expect(parseAttendance("<div>Session expired</div>")).toEqual([]);
  });
});

describe("parseGpaData", () => {
  it("reads earned/total credits, SGPA and CGPA from the summary bar", () => {
    expect(parseGpaData(fixture("gpa.html"))).toEqual({
      earnedCredits: 20,
      totalCredits: 24,
      sgpa: 6.54,
      cgpa: 7.04
    });
  });

  it("returns zeros when the summary is missing", () => {
    expect(parseGpaData("<div>nothing</div>")).toEqual({ earnedCredits: 0, totalCredits: 0, sgpa: 0, cgpa: 0 });
    expect(parseGpaData(null)).toEqual({ earnedCredits: 0, totalCredits: 0, sgpa: 0, cgpa: 0 });
  });
});

describe("parseUserProfile", () => {
  it("maps labelled fields and derives the campus", () => {
    expect(parseUserProfile(fixture("profile.html"))).toEqual({
      name: "TEST STUDENT",
      prn: "PES1202400001",
      srn: "PES1UG24CS001",
      program: "Bachelor of Technology",
      branch: "Computer Science",
      semester: "Sem-5",
      section: "Section B",
      email: "student@example.com",
      campusCode: 1,
      campus: "RR"
    });
  });

  it("returns null for pages without the profile block", () => {
    expect(parseUserProfile("<div>login</div>")).toBeNull();
    expect(parseUserProfile("   ")).toBeNull();
  });
});

describe("parseSemesterDetails", () => {
  it("keeps enrolled courses with a code and name", () => {
    expect(parseSemesterDetails(fixture("semester-details.html"))).toEqual([
      {
        id: "101",
        subjectCode: "UE24CS351A",
        subjectName: "Database Management System",
        courseType: "Core",
        status: "Enrolled"
      }
    ]);
  });

  it("returns an empty list for empty input", () => {
    expect(parseSemesterDetails("")).toEqual([]);
  });
});

describe("parseCourseUnits", () => {
  it("reads unit ids and names from handleclassUnit links", () => {
    const html = `
      <a onclick="handleclassUnit('55','x')">Unit 1: Introduction</a>
      <a onclick="handleclassUnit(&quot;56&quot;)" title="Unit 2: Trees"></a>
      <a onclick="somethingElse('57')">Not a unit</a>`;
    expect(parseCourseUnits(html)).toEqual([
      { id: "55", name: "Unit 1: Introduction", unit: "Unit 1: Introduction", unitNumber: "Unit 1" },
      { id: "56", name: "Unit 2: Trees", unit: "Unit 2: Trees", unitNumber: "Unit 2" }
    ]);
  });
});

describe("parseUnitClasses", () => {
  it("reads classes and resource counts", () => {
    const html = `<table><tr onclick="handleclasscoursecontentunit('9','1','5','3',2,'x')">
      <td><span class="short-title">Normalization</span></td>
      <td onclick="handleclasscoursecontentunit('9','1','5','3',2,'x')"><a>2 Slides</a></td>
      <td onclick="handleclasscoursecontentunit('9','1','5','3',3,'x')"><a>-</a></td>
    </tr></table>`;
    expect(parseUnitClasses(html)).toEqual([
      {
        id: "9",
        courseId: "1",
        unitId: "5",
        classNo: "3",
        className: "Normalization",
        classType: "Lecture",
        contentTypes: [2, 3],
        resourceCounts: { 2: 2, 3: 0 }
      }
    ]);
  });
});

describe("parseDownloadLinks", () => {
  it("normalises and de-duplicates material links", () => {
    const html = `
      <a onclick="loadIframe('/Academy/a/referenceMeterials/downloadcoursedoc/abc#view')">Doc</a>
      <a onclick="downloadcoursedoc('abc')">Doc again</a>
      <a onclick="downloadslidecoursedoc('def')">Slides</a>`;
    expect(parseDownloadLinks(html)).toEqual([
      { url: "/Academy/s/referenceMeterials/downloadslidecoursedoc/abc", type: "coursedoc", docId: "abc", name: "Doc" },
      { url: "/Academy/s/referenceMeterials/downloadslidecoursedoc/def", type: "slidecoursedoc", docId: "def", name: "Slides" }
    ]);
  });
});

describe("resolveDownloadUrl", () => {
  it("resolves relative Academy paths", () => {
    expect(resolveDownloadUrl("/Academy/s/x")).toBe("https://www.pesuacademy.com/Academy/s/x");
    expect(resolveDownloadUrl("s/x")).toBe("https://www.pesuacademy.com/Academy/s/x");
    expect(resolveDownloadUrl("https://files.pesuacademy.com/y")).toBe("https://files.pesuacademy.com/y");
  });
});

describe("getYearofStudent", () => {
  it("reads the admission year from an SRN", () => {
    expect(getYearofStudent("PES1UG24CS001")).toBe(2024);
    expect(getYearofStudent("PES2PG23MC100")).toBe(2023);
    expect(getYearofStudent("nonsense")).toBeNull();
    expect(getYearofStudent(null)).toBeNull();
  });
});

describe("parseTextContent", () => {
  it("extracts a title and paragraphs from a QA/QB block", () => {
    const html = `<div class="content-type-area"><h4>Question 1</h4><p>What is <b>2NF</b>?</p><p></p></div>`;
    expect(parseTextContent(html)).toEqual({
      title: "Question 1",
      blocks: [{ type: "paragraph", runs: [{ text: "What is " }, { text: "2NF", bold: true }, { text: "?" }] }]
    });
  });

  it("returns null when there is nothing to keep", () => {
    expect(parseTextContent("<div class='content-type-area'><h4>Empty</h4></div>")).toBeNull();
    expect(parseTextContent("")).toBeNull();
  });
});
