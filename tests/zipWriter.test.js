import { describe, expect, it } from "vitest";
import JSZip from "jszip";
import { crc32OfBlob, createZipWriter } from "../src/helpers/zipWriter.js";

const text = (value) => new Blob([value]);

describe("crc32OfBlob", () => {
  it("matches the standard check value", async () => {
    expect(await crc32OfBlob(text("123456789"))).toBe(0xcbf43926);
    expect(await crc32OfBlob(text(""))).toBe(0);
  });
});

describe("createZipWriter", () => {
  it("makes a zip other tools can read, folders and non-ASCII names included", async () => {
    const writer = createZipWriter({ now: new Date(2026, 10, 29, 12, 30) });
    await Promise.all([
      writer.add("Machine_Learning_UE24CS352A/Unit_1/Slides/1.1.1_Intro.pdf", text("%PDF-1.4 slides")),
      writer.add("Machine_Learning_UE24CS352A/QB/3.7.1_Naïve_Bayes.docx", text("question bank")),
      writer.add("Machine_Learning_UE24CS352A/UE24CS352A_All_Slides.pdf", text("combined"))
    ]);
    const zip = await JSZip.loadAsync(await writer.finish().arrayBuffer());

    const files = Object.values(zip.files).filter((entry) => !entry.dir).map((entry) => entry.name).sort();
    expect(files).toEqual([
      "Machine_Learning_UE24CS352A/QB/3.7.1_Naïve_Bayes.docx",
      "Machine_Learning_UE24CS352A/UE24CS352A_All_Slides.pdf",
      "Machine_Learning_UE24CS352A/Unit_1/Slides/1.1.1_Intro.pdf"
    ]);
    expect(await zip.file("Machine_Learning_UE24CS352A/QB/3.7.1_Naïve_Bayes.docx").async("string")).toBe("question bank");
    expect(zip.file("Machine_Learning_UE24CS352A/UE24CS352A_All_Slides.pdf").date.getFullYear()).toBe(2026);
  });

  it("adds each path once", async () => {
    const writer = createZipWriter();
    expect(await writer.add("a/b.pdf", text("first"))).toBe(true);
    expect(await writer.add("a/b.pdf", text("second"))).toBe(false);
    expect(writer.fileCount).toBe(1);
    const zip = await JSZip.loadAsync(await writer.finish().arrayBuffer());
    expect(await zip.file("a/b.pdf").async("string")).toBe("first");
  });

  it("stores a large file without re-encoding it", async () => {
    const bytes = new Uint8Array(3 * 1024 * 1024).map((_, index) => index % 251);
    const writer = createZipWriter();
    await writer.add("big.bin", new Blob([bytes]));
    const blob = writer.finish();
    expect(blob.size).toBe(writer.size);
    const zip = await JSZip.loadAsync(await blob.arrayBuffer());
    const read = await zip.file("big.bin").async("uint8array");
    expect(read.length).toBe(bytes.length);
    expect(read.every((value, index) => value === bytes[index])).toBe(true);
  });

  it("makes a valid empty zip", async () => {
    const zip = await JSZip.loadAsync(await createZipWriter().finish().arrayBuffer());
    expect(Object.keys(zip.files)).toEqual([]);
  });
});

describe("zipDateStamp", () => {
  it("formats the zip name's date readably", async () => {
    const { zipDateStamp } = await import("../src/helpers/downloadController.js");
    expect(zipDateStamp(new Date(2026, 10, 29, 9, 5))).toBe("2026-11-29_0905");
  });
});
