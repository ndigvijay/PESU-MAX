import JSZip from 'jszip';
import { load } from 'cheerio';
import { PDFDocument, StandardFonts } from 'pdf-lib';

const encoder = new TextEncoder();
const hash = async data => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', data)),
  byte => byte.toString(16).padStart(2, '0')).join('');

async function pptxToPdf(bytes) {
  const office = await JSZip.loadAsync(bytes);
  const nodes = ($, name) => $('*').toArray().filter(element => element.name.split(':').pop() === name);
  const descendants = ($, element, name) => $(element).find('*').toArray()
    .filter(child => child.name.split(':').pop() === name);
  const readXml = async name => {
    const entry = office.file(name);
    if (!entry) throw new Error('PowerPoint is missing ' + name);
    return load(await entry.async('string'), { xml: true });
  };
  const ppt = await readXml('ppt/presentation.xml');
  const relationships = await readXml('ppt/_rels/presentation.xml.rels');
  const relationshipTargets = xml => new Map(nodes(xml, 'Relationship').map(node => [xml(node).attr('Id'), xml(node).attr('Target')]));
  const targets = relationshipTargets(relationships);
  const slides = nodes(ppt, 'sldId');
  if (!slides.length) throw new Error('PowerPoint has no slides.');
  const pdf = await PDFDocument.create({ updateMetadata: false });
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  function printable(value) {
    return Array.from(value, char => {
      try { font.encodeText(char); return char; } catch (_) { return '?'; }
    }).join('');
  }
  function wrap(value) {
    const lines = [];
    let line = '', width = 0;
    for (const word of printable(value).split(/\s+/)) {
      const wordWidth = font.widthOfTextAtSize(word, 15);
      const space = line ? font.widthOfTextAtSize(' ', 15) : 0;
      if (width + space + wordWidth > 730 && line) {
        lines.push(line);
        line = '';
        width = 0;
      }
      if (wordWidth > 730) {
        for (const char of word) {
          const advance = font.widthOfTextAtSize(char, 15);
          if (width + advance > 730) {
            lines.push(line);
            line = '';
            width = 0;
          }
          line += char;
          width += advance;
        }
      } else {
        line += line ? ' ' + word : word;
        width = font.widthOfTextAtSize(line, 15);
      }
    }
    if (line) lines.push(line);
    return lines;
  }
  async function readImages(xml, path) {
    const refs = nodes(xml, 'blip').map(node => xml(node).attr('r:embed')).filter(Boolean);
    const relsPath = 'ppt/slides/_rels/' + path.split('/').pop() + '.rels';
    if (!refs.length || !office.file(relsPath)) return [];
    const rels = relationshipTargets(await readXml(relsPath));
    const images = [];
    for (const id of new Set(refs)) {
      const target = rels.get(id);
      if (!target) continue;
      const resolved = new URL(target, 'https://powerpoint.invalid/' + path);
      if (resolved.origin !== 'https://powerpoint.invalid' || !resolved.pathname.startsWith('/ppt/media/')) continue;
      const info = office.file(resolved.pathname.slice(1));
      if (!info || !/\.(png|jpe?g)$/i.test(info.name)) continue;
      try {
        const bytes = await info.async('uint8array');
        images.push(await (/\.png$/i.test(info.name) ? pdf.embedPng(bytes) : pdf.embedJpg(bytes)));
      } catch (_) { /* a broken image should not discard the slide text */ }
    }
    return images;
  }
  let contentCount = 0;
  for (const [index, slide] of slides.entries()) {
    const id = ppt(slide).attr('r:id');
    const target = targets.get(id);
    const path = target?.startsWith('/') ? target.slice(1) : 'ppt/' + target;
    if (!/^ppt\/slides\/[^/]+\.xml$/i.test(path)) throw new Error('PowerPoint contains an invalid slide reference.');
    const xml = await readXml(path);
    const lines = nodes(xml, 'p').map(node => descendants(xml, node, 't').map(run => xml(run).text()).join('').trim()).filter(Boolean);
    const images = await readImages(xml, path);
    contentCount += lines.length + images.length;
    let page, y;
    const startPage = () => {
      page = pdf.addPage([800, 450]);
      page.drawText('Slide ' + (index + 1) + ' · Simplified PowerPoint', { x: 35, y: 416, size: 13, font });
      y = 386;
    };
    if (lines.length || !images.length) {
      startPage();
      for (const line of lines.length ? lines : ['See the original PowerPoint for this slide.']) {
        for (const row of wrap(line)) {
          if (y < 28) startPage();
          page.drawText(row, { x: 35, y, size: 15, font });
          y -= 21;
        }
        y -= 5;
      }
    }
    for (const image of images) {
      startPage();
      const size = image.scaleToFit(730, 370);
      page.drawImage(image, { x: (800 - size.width) / 2, y: 24 + (370 - size.height) / 2, ...size });
    }
  }
  if (!contentCount) throw new Error('PowerPoint contains no supported text or images.');
  return pdf.save();
}

function unitTitle(item) {
  const subject = item.subjectName || item.subjectCode || 'Course';
  return (subject + ' · ' + (item.unitName || 'Unit ' + item.unitNumber)).slice(0, 120);
}

function deckName(title, number) {
  const stem = title.replace(/\.[^.]+$/, '').replace(/[<>:"/\\|?*\x00-\x1f]/g, '_')
    .trim().replace(/^[. ]+|[. ]+$/g, '').slice(0, 100) || 'Deck';
  return String(number).padStart(3, '0') + ' - ' + stem + '.pdf';
}

export async function createFolioExport(results, inspectFile, describeType, progress) {
  const state = { settings: {}, docs: {}, collections: {}, scopes: {} };
  const units = new Map();
  const descriptors = [], payload = [], failedItems = [];
  let deckCount = 0, duplicates = 0;

  for (const { item, contentType, filesArray } of results) {
    const key = JSON.stringify([item.subjectId, item.unitId]);
    if (!units.has(key)) units.set(key, { title: unitTitle(item), entries: [], ids: new Set() });
    const unit = units.get(key);
    const contentName = describeType(contentType);
    const files = filesArray?.length ? filesArray : [{ error: 'No files returned' }];

    for (const [index, file] of files.entries()) {
      const title = String(file?.name || item.className + ' · ' + contentName +
        (files.length > 1 ? ' ' + (index + 1) : '')).slice(0, 120);
      try {
        if (!file?.success || !file.blob?.size) throw new Error(file?.error || 'No file returned.');
        const inspection = await inspectFile(file.blob, file.extension);
        const original = await file.blob.arrayBuffer();
        let bytes;
        if (inspection.isPdf) {
          const pdf = await PDFDocument.load(original, { updateMetadata: false });
          if (!pdf.getPageCount()) throw new Error('PDF has no pages.');
          bytes = file.blob;
        } else if (inspection.resolvedExtension === '.pptx') {
          progress?.('Converting ' + title + ' locally…');
          bytes = await pptxToPdf(original);
        } else {
          throw new Error('This format is available in the ZIP download.');
        }
        const id = await hash(bytes instanceof Blob ? original : bytes);
        if (unit.ids.has(id)) {
          duplicates++;
          continue;
        }
        unit.ids.add(id);
        const path = 'pdf:' + id;
        const entry = { id, path, title, filename: deckName(title, unit.entries.length + 1) };
        unit.entries.push(entry);
        deckCount++;
        if (Object.hasOwn(state.docs, id)) continue;
        state.docs[id] = { marks: {}, notes: {} };
        state.collections[path] = { path, kind: 'file', title, originalTitle: title, entries: [entry], deckTab: true };
        descriptors.push({ id, size: bytes instanceof Blob ? bytes.size : bytes.byteLength });
        payload.push(bytes);
      } catch (error) {
        failedItems.push({ ...item, contentType: contentName, error: title + ': ' + error.message });
      }
    }
  }

  let unitCount = 0;
  for (const [key, unit] of units) {
    if (!unit.entries.length) continue;
    const { title, entries } = unit;
    const path = 'group:' + await hash(encoder.encode(JSON.stringify([key, entries.map(entry => entry.id)])));
    state.collections[path] = {
      kind: 'folder', path, title, originalTitle: title, entries, resume: entries[0].id, touched: Date.now()
    };
    state.scopes[path] = { docs: {}, intervals: [], epoch: 0 };
    unitCount++;
  }
  if (!unitCount) throw new Error('No readable slides or documents for Folio. Use Download ZIP for the originals.');
  const metadata = encoder.encode(JSON.stringify({
    format: 'folio-web-library', version: 1, openCollections: true, state, files: descriptors
  }));
  if (metadata.byteLength > 32 * 1024 * 1024) throw new Error('The Folio index is too large. Try fewer units.');
  const header = new Uint8Array(4);
  new DataView(header.buffer).setUint32(0, metadata.byteLength);
  return { blob: new Blob([header, metadata, ...payload], { type: 'application/octet-stream' }),
    stats: { deckCount, unitCount, duplicates, failed: failedItems.length, failedItems } };
}
