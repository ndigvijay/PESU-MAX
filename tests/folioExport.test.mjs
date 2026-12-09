import assert from 'node:assert/strict';
import { test } from 'node:test';
import JSZip from 'jszip';
import { PDFDocument } from 'pdf-lib';
import { createFolioExport } from '../src/helpers/folioExport.js';

async function unpack(blob) {
  const bytes = await blob.arrayBuffer();
  const size = new DataView(bytes).getUint32(0);
  const manifest = JSON.parse(new TextDecoder().decode(bytes.slice(4, 4 + size)));
  return { manifest, payload: bytes.slice(4 + size) };
}

const item = (unitId, subjectId = 'course', subjectName = 'Operating Systems') => ({
  subjectId, subjectName, unitId, unitNumber: unitId, className: 'Lecture'
});
const resultsFor = (unit, filesArray) => ({ item: unit, contentType: 2, filesArray });
const type = () => 'Slides';
const inspection = (_blob, extension) => ({ isPdf: extension === '.pdf', resolvedExtension: extension });
const file = (blob, name, extension) => ({ success: true, blob, extension, name });

test('keeps units and subjects separate while sharing identical PDF bytes', async () => {
  const pdf = await PDFDocument.create();
  pdf.addPage();
  const original = await pdf.save();
  const source = file(new Blob([original]), 'Lecture.pdf', '.pdf');
  const legacy = file(new Blob(['legacy']), 'Lecture.ppt', '.ppt');
  const failed = { success: false, error: 'Request timed out' };
  const { blob, stats } = await createFolioExport([
    resultsFor(item(1), [source, source, legacy, failed]),
    resultsFor(item(2), [source]),
    resultsFor(item(1, 'other', 'Networks'), [source]),
    resultsFor(item(3), [failed])
  ], inspection, type);
  const { manifest, payload } = await unpack(blob);
  assert.equal(manifest.openCollections, true);
  assert.deepEqual(Object.values(manifest.state.collections).filter(unit => !unit.deckTab)
    .map(unit => unit.title), ['Operating Systems · Unit 1', 'Operating Systems · Unit 2', 'Networks · Unit 1']);
  assert.equal(manifest.files.length, 1);
  assert.deepEqual(new Uint8Array(payload), original);
  assert.equal(stats.deckCount, 3);
  assert.equal(stats.duplicates, 1);
  assert.equal(stats.failed, 3);
});

test('converts PPTX using presentation slide order and reports unusable selections', async () => {
  const zip = new JSZip();
  zip.file('ppt/presentation.xml', '<p:presentation xmlns:p="p" xmlns:r="r"><p:sldIdLst>' +
    '<p:sldId r:id="b"/><p:sldId r:id="a"/></p:sldIdLst></p:presentation>');
  zip.file('ppt/_rels/presentation.xml.rels',
    '<Relationships><Relationship Id="a" Target="slides/slide1.xml"/>' +
    '<Relationship Id="b" Target="slides/slide2.xml"/></Relationships>');
  const xml = text => '<p:sld xmlns:p="p" xmlns:a="a"><a:p><a:t>' + text + '</a:t></a:p></p:sld>';
  zip.file('ppt/slides/slide1.xml', xml('Second'));
  zip.file('ppt/slides/slide2.xml', xml('First'));
  const pptx = file(new Blob([await zip.generateAsync({type: 'uint8array'})]), 'Lecture.pptx', '.pptx');
  const { blob } = await createFolioExport([resultsFor(item(1), [pptx])], inspection, type);
  const { payload } = await unpack(blob);
  assert.equal((await PDFDocument.load(payload)).getPageCount(), 2);
  await assert.rejects(createFolioExport([resultsFor(item(3), [])], inspection, type), /No readable/);
});
