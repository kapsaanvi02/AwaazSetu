import { PDFCheckBox, PDFDocument, PDFDropdown, PDFRadioGroup, PDFTextField, StandardFonts, degrees, rgb } from 'pdf-lib';
import type { FieldBBox, FormFieldSchema, FormSchema, PageImagePreview, RequiredDocumentUpload } from '../../src/types/forms.ts';

export interface PdfSpatialLine {
  page: number;
  text: string;
  nx: number;
  ny: number;
  nWidth: number;
  nHeight: number;
  answerBBox: FieldBBox;
  pageWidth: number;
  pageHeight: number;
}

export interface PdfAcroFieldInfo {
  acroFieldName: string;
  kind: 'text' | 'checkbox' | 'dropdown' | 'radio';
  options?: string[];
  page: number;
  bbox?: FieldBBox;
}

export interface PdfInspectionResult {
  pageCount: number;
  pageDimensions: Array<{ page: number; width: number; height: number }>;
  lines: PdfSpatialLine[];
  fullText: string;
  isScanned: boolean;
  hasInteractiveAcroForm: boolean;
  acroFields: PdfAcroFieldInfo[];
}

const DEVANAGARI_MAP: Record<string, string> = {
  'अ': 'a', 'आ': 'aa', 'इ': 'i', 'ई': 'ee', 'उ': 'u', 'ऊ': 'oo', 'ऋ': 'ri',
  'ए': 'e', 'ऐ': 'ai', 'ओ': 'o', 'औ': 'au', 'अं': 'an', 'अः': 'ah',
  'क': 'k', 'ख': 'kh', 'ग': 'g', 'घ': 'gh', 'ङ': 'n',
  'च': 'ch', 'छ': 'chh', 'ज': 'j', 'झ': 'jh', 'ञ': 'n',
  'ट': 't', 'ठ': 'th', 'ड': 'd', 'ढ': 'dh', 'ण': 'n',
  'त': 't', 'थ': 'th', 'द': 'd', 'ध': 'dh', 'न': 'n',
  'प': 'p', 'फ': 'ph', 'ब': 'b', 'भ': 'bh', 'म': 'm',
  'य': 'y', 'र': 'r', 'ल': 'l', 'व': 'v', 'श': 'sh', 'ष': 'sh', 'स': 's', 'ह': 'h',
  'क्ष': 'ksh', 'त्र': 'tr', 'ज्ञ': 'gy', 'ड़': 'r', 'ढ़': 'rh', 'ज़': 'z', 'फ़': 'f', 'ख़': 'kh', 'ग़': 'g', 'क़': 'q',
  'ा': 'a', 'ि': 'i', 'ी': 'ee', 'ु': 'u', 'ू': 'oo', 'ृ': 'ri',
  'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ं': 'n', 'ँ': 'n', 'ः': 'h', '्': '', '़': '',
  '०': '0', '१': '1', '२': '2', '३': '3', '४': '4', '५': '5', '६': '6', '७': '7', '८': '8', '९': '9',
  '।': '.',
};

function transliterateDevanagariIfNeeded(input: string): string {
  if (!/[\u0900-\u097F]/.test(input)) return input;
  let out = '';
  for (let i = 0; i < input.length; i++) {
    const two = input.slice(i, i + 2);
    if (DEVANAGARI_MAP[two] !== undefined) {
      out += DEVANAGARI_MAP[two];
      i++;
      continue;
    }
    const ch = input[i];
    out += DEVANAGARI_MAP[ch] !== undefined ? DEVANAGARI_MAP[ch] : ch;
  }
  return out;
}

export function sanitizePdfText(input: string): string {
  const normalized = transliterateDevanagariIfNeeded(input)
    .replace(/[\r\n]+/g, ' ')
    .replace(/[^\x20-\x7E\u00A0-\u00FF]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return normalized;
}

export async function inspectUploadedPdf(
  buffer: Buffer,
  maxPages = 10
): Promise<PdfInspectionResult> {
  // 1. Verify PDF is readable and NOT encrypted / password-protected
  let acroFields: PdfAcroFieldInfo[] = [];
  let hasInteractiveAcroForm = false;
  let libPageSizes: Array<{ width: number; height: number }> = [];

  try {
    const pdfDoc = await PDFDocument.load(buffer, { ignoreEncryption: false });
    if (pdfDoc.isEncrypted) {
      throw new Error('This PDF is password-protected or encrypted. Please upload an unencrypted copy.');
    }
    const pages = pdfDoc.getPages();
    libPageSizes = pages.map((p) => p.getSize());

    try {
      const form = pdfDoc.getForm();
      const rawFields = form.getFields();
      if (rawFields.length > 0) {
        hasInteractiveAcroForm = true;
        for (const f of rawFields) {
          const name = f.getName();
          const widgets = f.acroField.getWidgets();
          let pageNum = 1;
          let bbox: FieldBBox | undefined;

          if (widgets.length > 0) {
            const widget = widgets[0];
            const rect = widget.getRectangle();
            const pageRef = widget.P();
            const pIdx = pages.findIndex((p) => p.ref === pageRef);
            pageNum = pIdx >= 0 ? pIdx + 1 : 1;
            const pSize = pages[pageNum - 1]?.getSize() || { width: 595.28, height: 841.89 };
            // Convert bottom-left PDF rect -> top-left normalized bbox
            const nx = Math.max(0, Math.min(0.95, rect.x / pSize.width));
            const nWidth = Math.max(0.05, Math.min(1 - nx, rect.width / pSize.width));
            const nHeight = Math.max(0.018, Math.min(0.3, rect.height / pSize.height));
            const ny = Math.max(0, Math.min(0.97, 1 - (rect.y + rect.height) / pSize.height));
            bbox = { nx, ny, nWidth, nHeight, pageWidth: pSize.width, pageHeight: pSize.height };
          }

          let kind: PdfAcroFieldInfo['kind'] = 'text';
          let options: string[] | undefined;
          if (f instanceof PDFCheckBox) kind = 'checkbox';
          else if (f instanceof PDFDropdown) {
            kind = 'dropdown';
            options = f.getOptions();
          } else if (f instanceof PDFRadioGroup) {
            kind = 'radio';
            options = f.getOptions();
          }

          acroFields.push({ acroFieldName: name, kind, options, page: pageNum, bbox });
        }
      }
    } catch {
      // Non-fatal: some PDFs have malformed /AcroForm dicts; continue to text/vision extraction
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (/encrypt|password/i.test(msg)) {
      throw new Error('This PDF is password-protected or encrypted. Please remove the password and upload again.');
    }
    throw new Error('Could not parse this PDF file. Please verify the file is a valid PDF document.');
  }

  // 2. Extract visual text lines + spatial coordinates with pdfjs-dist
  const pdfjsLib = await import('pdfjs-dist/legacy/build/pdf.mjs');
  let doc;
  try {
    const loadingTask = pdfjsLib.getDocument({
      data: new Uint8Array(buffer),
      useWorkerFetch: false,
      verbosity: 0,
    });
    doc = await loadingTask.promise;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (/password/i.test(msg)) {
      throw new Error('This PDF requires a password to open. Please upload an unlocked PDF.');
    }
    throw new Error('Unable to read PDF pages. The file may be damaged.');
  }

  const pageCount = doc.numPages;
  const pagesToRead = Math.min(pageCount, maxPages);
  const pageDimensions: Array<{ page: number; width: number; height: number }> = [];
  const allLines: PdfSpatialLine[] = [];
  const pageTexts: string[] = [];

  for (let p = 1; p <= pagesToRead; p++) {
    const page = await doc.getPage(p);
    const viewport = page.getViewport({ scale: 1.0 });
    const pageWidth = viewport.width || libPageSizes[p - 1]?.width || 595.28;
    const pageHeight = viewport.height || libPageSizes[p - 1]?.height || 841.89;
    pageDimensions.push({ page: p, width: pageWidth, height: pageHeight });

    const content = await page.getTextContent();
    interface RawRun {
      str: string;
      x: number;
      yTop: number;
      width: number;
      height: number;
    }

    const runs: RawRun[] = [];
    for (const rawItem of content.items) {
      if (!('str' in rawItem)) continue;
      const str = rawItem.str;
      if (!str || !str.trim()) continue;
      const tx = rawItem.transform; // [a, b, c, d, e(x), f(y)]
      const x = tx[4];
      const yBottom = tx[5];
      const h = Math.max(8, Math.abs(tx[3]) || Math.abs(rawItem.height) || 10);
      const yTop = pageHeight - yBottom - h;
      const w = Math.max(4, rawItem.width || str.length * 4.5);
      runs.push({ str, x, yTop, width: w, height: h });
    }

    // Group runs into lines by yTop proximity
    runs.sort((a, b) => a.yTop - b.yTop || a.x - b.x);
    const lineGroups: RawRun[][] = [];
    for (const run of runs) {
      const existing = lineGroups.find((g) => Math.abs(g[0].yTop - run.yTop) <= 5.5);
      if (existing) {
        existing.push(run);
      } else {
        lineGroups.push([run]);
      }
    }

    const pageLineStrings: string[] = [];
    for (const group of lineGroups) {
      group.sort((a, b) => a.x - b.x);

      // Reconstruct spacing cleanly and detect any horizontal gap > 20pt (multi-column split)
      let lineStr = '';
      let prevEnd = group[0].x;
      for (let i = 0; i < group.length; i++) {
        const item = group[i];
        if (i > 0) {
          const gap = item.x - prevEnd;
          lineStr += gap > 18 ? '   ' : gap > 2 ? ' ' : '';
        }
        lineStr += item.str;
        prevEnd = item.x + item.width;
      }

      const cleanLine = lineStr.replace(/\s{4,}/g, '   ').trim();
      if (!cleanLine) continue;
      pageLineStrings.push(cleanLine);

      const minX = group[0].x;
      const maxX = Math.max(...group.map((g) => g.x + g.width));
      const minY = Math.min(...group.map((g) => g.yTop));
      const maxH = Math.max(...group.map((g) => g.height));

      // Compute answerBBox: look for underscore/dot run or space right after colon/label
      let answerStartX = minX + Math.min(pageWidth * 0.38, (maxX - minX) * 0.55);
      const blankRun = group.find((g) => /[_]{3,}|\.{4,}/.test(g.str));
      if (blankRun) {
        answerStartX = blankRun.x + 2;
      } else {
        const colonIdx = cleanLine.indexOf(':');
        if (colonIdx >= 0 && colonIdx < cleanLine.length - 1) {
          const ratio = (colonIdx + 1) / cleanLine.length;
          answerStartX = minX + (maxX - minX) * Math.min(0.85, ratio) + 6;
        } else if (maxX < pageWidth * 0.65) {
          answerStartX = maxX + 10;
        }
      }

      const clampedStartX = Math.max(24, Math.min(pageWidth - 90, answerStartX));
      const answerWidth = Math.max(90, pageWidth - 36 - clampedStartX);

      allLines.push({
        page: p,
        text: cleanLine,
        nx: Math.max(0, minX / pageWidth),
        ny: Math.max(0, minY / pageHeight),
        nWidth: Math.min(1, (maxX - minX) / pageWidth),
        nHeight: Math.max(0.018, maxH / pageHeight),
        answerBBox: {
          nx: clampedStartX / pageWidth,
          ny: Math.max(0, (minY - 2) / pageHeight),
          nWidth: Math.min(1 - clampedStartX / pageWidth, answerWidth / pageWidth),
          nHeight: Math.max(0.024, (maxH + 6) / pageHeight),
          pageWidth,
          pageHeight,
        },
        pageWidth,
        pageHeight,
      });
    }

    if (pageLineStrings.length > 0) {
      pageTexts.push(`--- Page ${p} ---\n${pageLineStrings.join('\n')}`);
    }
  }

  const fullText = pageTexts.join('\n').trim();
  const alphaChars = fullText.replace(/[^a-zA-Z0-9\u0900-\u097F]/g, '').length;

  return {
    pageCount,
    pageDimensions,
    lines: allLines,
    fullText,
    isScanned: alphaChars < 35 && !hasInteractiveAcroForm,
    hasInteractiveAcroForm,
    acroFields,
  };
}

export async function extractTextFromPdfBuffer(buffer: Buffer): Promise<{ text: string; pageCount: number }> {
  const inspected = await inspectUploadedPdf(buffer);
  return { text: inspected.fullText, pageCount: inspected.pageCount };
}

function wrapTextToWidth(text: string, maxWidth: number, fontSize: number): string[] {
  const approxCharWidth = fontSize * 0.52;
  const maxChars = Math.max(10, Math.floor(maxWidth / approxCharWidth));
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      current = word;
    } else if (`${current} ${word}`.length <= maxChars) {
      current = `${current} ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function normalizedBoxToPdfRect(
  bbox: FieldBBox,
  pageWidth: number,
  pageHeight: number,
  rotationAngle: number
): { x: number; y: number; width: number; height: number } {
  const rot = ((rotationAngle % 360) + 360) % 360;
  // Default unrotated top-left normalized -> PDF bottom-left coordinates
  let nx = bbox.nx;
  let ny = bbox.ny;
  let nw = bbox.nWidth;
  let nh = bbox.nHeight;

  if (rot === 90) {
    const oldNx = nx;
    nx = ny;
    ny = 1 - oldNx - nw;
    const oldNw = nw;
    nw = nh;
    nh = oldNw;
  } else if (rot === 180) {
    nx = 1 - nx - nw;
    ny = 1 - ny - nh;
  } else if (rot === 270) {
    const oldNx = nx;
    nx = 1 - ny - nh;
    ny = oldNx;
    const oldNw = nw;
    nw = nh;
    nh = oldNw;
  }

  const width = Math.max(36, nw * pageWidth);
  const height = Math.max(14, nh * pageHeight);
  const x = Math.max(10, Math.min(pageWidth - width - 8, nx * pageWidth));
  const y = Math.max(12, Math.min(pageHeight - height - 8, pageHeight - (ny + nh) * pageHeight));

  return { x, y, width, height };
}

function drawFieldOverlayOnPage(
  page: ReturnType<PDFDocument['getPages']>[number],
  field: FormFieldSchema,
  value: string,
  fontRegular: Awaited<ReturnType<PDFDocument['embedFont']>>,
  fontBold: Awaited<ReturnType<PDFDocument['embedFont']>>
): void {
  if (!field.bbox) return;
  const { width: pageWidth, height: pageHeight } = page.getSize();
  const rot = page.getRotation().angle || 0;
  const ink = rgb(0.06, 0.14, 0.42); // Crisp official dark-blue pen ink color so filled values stand out cleanly

  // Handle checkbox / option boxes if present
  if (field.optionBoxes && field.optionBoxes[value]) {
    const optRect = normalizedBoxToPdfRect(field.optionBoxes[value], pageWidth, pageHeight, rot);
    page.drawText('X', {
      x: optRect.x + 2,
      y: optRect.y + 2,
      size: Math.min(11, Math.max(8, optRect.height * 0.75)),
      font: fontBold,
      color: ink,
    });
    return;
  }

  const rect = normalizedBoxToPdfRect(field.bbox, pageWidth, pageHeight, rot);
  const cleanText = sanitizePdfText(value);
  if (!cleanText) return;

  // Auto-fit font size inside bounding box
  let fontSize = Math.min(10.5, Math.max(7, rect.height * 0.56));
  let lines = wrapTextToWidth(cleanText, rect.width - 4, fontSize);
  while (lines.length * (fontSize * 1.15) > rect.height + 6 && fontSize > 6.5) {
    fontSize -= 0.75;
    lines = wrapTextToWidth(cleanText, rect.width - 4, fontSize);
  }

  // Draw small subtle white backing only if needed? No — write directly cleanly onto the blank field line/box
  const maxLines = Math.max(1, Math.floor((rect.height + 4) / (fontSize * 1.15)));
  const startY = rect.y + Math.max(2, rect.height - fontSize - 2);

  lines.slice(0, maxLines).forEach((line, idx) => {
    page.drawText(line, {
      x: rect.x + 2,
      y: Math.max(10, startY - idx * (fontSize * 1.15)),
      size: fontSize,
      font: fontRegular,
      color: ink,
    });
  });
}

export async function fillOriginalPdfDocument(params: {
  originalPdfBuffer?: Buffer;
  sourcePageImages?: PageImagePreview[];
  schema: FormSchema;
  values: Record<string, string>;
  documents: RequiredDocumentUpload[];
  submissionId: string;
}): Promise<Uint8Array> {
  const { originalPdfBuffer, sourcePageImages, schema, values, documents, submissionId } = params;

  // Case 1: Original uploaded PDF (or Sample Bank PDF)
  let pdfBufferToLoad = originalPdfBuffer;
  if (!pdfBufferToLoad && schema.sourceKind === 'sample_bank_pdf') {
    pdfBufferToLoad = Buffer.from(await generateSampleBlankBankPdf());
  }

  if (pdfBufferToLoad) {
    const pdfDoc = await PDFDocument.load(pdfBufferToLoad);
    const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const pages = pdfDoc.getPages();

    // 1A. Populate interactive AcroForm fields if present
    let form: ReturnType<PDFDocument['getForm']> | null = null;
    try {
      if (schema.hasInteractiveAcroForm) {
        form = pdfDoc.getForm();
      }
    } catch {
      form = null;
    }

    const handledByAcro = new Set<string>();
    if (form) {
      for (const field of schema.fields) {
        if (field.officialOnly || field.type === 'official_use' || field.type === 'signature_area') continue;
        if (!field.acroFieldName) continue;
        const val = (values[field.id] || '').trim();
        if (!val) continue;

        try {
          const acro = form.getField(field.acroFieldName);
          if (acro instanceof PDFTextField) {
            acro.setText(sanitizePdfText(val));
            handledByAcro.add(field.id);
          } else if (acro instanceof PDFCheckBox) {
            if (/^(yes|true|1|checked|haan|ha)$/i.test(val)) acro.check();
            else acro.uncheck();
            handledByAcro.add(field.id);
          } else if (acro instanceof PDFDropdown) {
            const opts = acro.getOptions();
            const match = opts.find((o) => o.toLowerCase() === val.toLowerCase()) || opts.find((o) => o.toLowerCase().includes(val.toLowerCase()));
            if (match) {
              acro.select(match);
              handledByAcro.add(field.id);
            }
          } else if (acro instanceof PDFRadioGroup) {
            const opts = acro.getOptions();
            const match = opts.find((o) => o.toLowerCase() === val.toLowerCase()) || opts.find((o) => o.toLowerCase().includes(val.toLowerCase()));
            if (match) {
              acro.select(match);
              handledByAcro.add(field.id);
            }
          }
        } catch {
          // Fall back to coordinate overlay if AcroForm value doesn't match strict option list
        }
      }
    }

    // 1B. Overlay answers onto exact page bounding boxes for flat/scanned PDFs
    const unpositionedAnswered: Array<{ field: FormFieldSchema; val: string }> = [];
    for (const field of schema.fields) {
      if (field.officialOnly || field.type === 'official_use' || field.type === 'signature_area') continue;
      if (handledByAcro.has(field.id)) continue;

      const val = (values[field.id] || '').trim();
      if (!val) continue;

      if (field.bbox) {
        const pageIdx = Math.max(0, Math.min(pages.length - 1, (field.page || 1) - 1));
        drawFieldOverlayOnPage(pages[pageIdx], field, val, fontRegular, fontBold);
      } else {
        unpositionedAnswered.push({ field, val });
      }
    }

    // If any fields could not be reliably positioned on the PDF pages, append a clean addendum page rather than guessing coordinates
    if (unpositionedAnswered.length > 0) {
      const addendum = pdfDoc.addPage([595.28, 841.89]);
      addendum.drawText('AwaazSetu — Additional Confirmed Form Entries (Unmapped Coordinates)', {
        x: 40,
        y: 790,
        size: 12,
        font: fontBold,
        color: rgb(0.08, 0.09, 0.2),
      });
      let ay = 755;
      for (const item of unpositionedAnswered) {
        if (ay < 60) break;
        addendum.drawText(sanitizePdfText(`${item.field.label}: ${item.val}`), {
          x: 40,
          y: ay,
          size: 9.5,
          font: fontRegular,
          color: rgb(0.1, 0.12, 0.18),
        });
        ay -= 22;
      }
    }

    return pdfDoc.save();
  }

  // Case 2: Image-only uploaded form (embed uploaded images at exact aspect ratio and overlay answers)
  if (sourcePageImages && sourcePageImages.length > 0) {
    const pdfDoc = await PDFDocument.create();
    const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    const createdPages: Array<ReturnType<PDFDocument['addPage']>> = [];
    for (const imgPreview of sourcePageImages) {
      const base64Match = imgPreview.dataUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
      if (!base64Match) continue;
      const mime = base64Match[1].toLowerCase();
      const bytes = Buffer.from(base64Match[2], 'base64');

      const embedded =
        mime.includes('png')
          ? await pdfDoc.embedPng(bytes)
          : await pdfDoc.embedJpg(bytes);

      const scaleToA4Width = 595.28 / Math.max(1, imgPreview.width || embedded.width);
      const pWidth = 595.28;
      const pHeight = Math.max(300, Math.min(1200, (imgPreview.height || embedded.height) * scaleToA4Width));
      const page = pdfDoc.addPage([pWidth, pHeight]);

      const rot = ((imgPreview.rotation || 0) % 360 + 360) % 360;
      if (rot === 0) {
        page.drawImage(embedded, { x: 0, y: 0, width: pWidth, height: pHeight });
      } else {
        // Draw rotated image centered cleanly
        page.drawImage(embedded, {
          x: rot === 90 ? pWidth : rot === 180 ? pWidth : 0,
          y: rot === 90 ? 0 : rot === 180 ? pHeight : pHeight,
          width: rot === 90 || rot === 270 ? pHeight : pWidth,
          height: rot === 90 || rot === 270 ? pWidth : pHeight,
          rotate: degrees(rot),
        });
      }
      createdPages.push(page);
    }

    if (createdPages.length > 0) {
      for (const field of schema.fields) {
        if (field.officialOnly || field.type === 'official_use' || field.type === 'signature_area') continue;
        const val = (values[field.id] || '').trim();
        if (!val || !field.bbox) continue;
        const pageIdx = Math.max(0, Math.min(createdPages.length - 1, (field.page || 1) - 1));
        drawFieldOverlayOnPage(createdPages[pageIdx], field, val, fontRegular, fontBold);
      }
      return pdfDoc.save();
    }
  }

  // Case 3: Online Demo / DOCX PDF export summary
  return generateCompletedFormPdf({ schema, values, documents, submissionId });
}

export async function generateSampleBlankBankPdf(): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595.28, 841.89]); // A4
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);

  const navy = rgb(0.08, 0.09, 0.2);
  const orange = rgb(0.94, 0.45, 0.09);
  const slate = rgb(0.32, 0.36, 0.44);
  const border = rgb(0.8, 0.82, 0.87);

  page.drawRectangle({ x: 0, y: 760, width: 595.28, height: 82, color: navy });
  page.drawRectangle({ x: 0, y: 756, width: 595.28, height: 4, color: orange });

  page.drawText('BHARAT CITIZEN SAVINGS & WELFARE BANK (DEMO)', {
    x: 40,
    y: 805,
    size: 14,
    font: fontBold,
    color: rgb(1, 1, 1),
  });
  page.drawText('SAVINGS BANK ACCOUNT OPENING APPLICATION FORM — SAMPLE BLANK FORM', {
    x: 40,
    y: 785,
    size: 9.5,
    font: fontRegular,
    color: rgb(0.88, 0.9, 0.96),
  });
  page.drawText('Fictional Demo Institution · For AwaazSetu Hackathon Demonstration Only', {
    x: 40,
    y: 770,
    size: 8,
    font: fontRegular,
    color: rgb(0.98, 0.72, 0.5),
  });

  page.drawRectangle({ x: 465, y: 650, width: 90, height: 95, borderColor: border, borderWidth: 1 });
  page.drawText('Affix Recent', { x: 482, y: 702, size: 8, font: fontRegular, color: slate });
  page.drawText('Passport Photo', { x: 478, y: 690, size: 8, font: fontRegular, color: slate });

  const fields = [
    '1. Full Name (in BLOCK letters): __________________________________________',
    '2. Date of Birth (DD/MM/YYYY): __________________   3. Gender: [ ] Female  [ ] Male  [ ] Other',
    "4. Father's / Mother's Name: _____________________________________________",
    '5. Mobile Number (+91): _____________________   6. PAN Number: __________________',
    '7. Aadhaar Number (Optional): ____________________________________________',
    '8. Current Residential Address: __________________________________________',
    '   ___________________________________________   PIN Code: _______________',
    '9. Account Type: [ ] Regular Savings  [ ] Basic Zero-Balance  [ ] Student  [ ] Senior Citizen',
    '10. Occupation: _____________________________   11. Annual Income (INR): ______________',
    '12. Nominee Full Name & Relationship: ____________________________________',
    '13. Declaration Date: ___________________   Applicant Signature: [__________________]',
  ];

  let y = 715;
  for (const line of fields) {
    page.drawText(line, { x: 40, y, size: 9.5, font: fontRegular, color: rgb(0.1, 0.12, 0.18) });
    y -= 36;
  }

  page.drawRectangle({
    x: 40,
    y: 120,
    width: 515,
    height: 110,
    color: rgb(0.96, 0.96, 0.98),
    borderColor: slate,
    borderWidth: 1,
  });
  page.drawText('FOR BANK OFFICIAL USE ONLY (DO NOT FILL BY APPLICANT)', {
    x: 54,
    y: 208,
    size: 9.5,
    font: fontBold,
    color: navy,
  });
  page.drawText('Branch Code (BCSW): ______________   CIF ID: ___________________   KYC Officer Sign: ____________', {
    x: 54,
    y: 175,
    size: 8.5,
    font: fontRegular,
    color: slate,
  });
  page.drawText('Account Opened On: ______________   Authorized Manager Stamp:', {
    x: 54,
    y: 145,
    size: 8.5,
    font: fontRegular,
    color: slate,
  });

  page.drawText('Sample Form ID: BCSW-SB-DEMO-01 · Generated by AwaazSetu Prototype', {
    x: 40,
    y: 45,
    size: 8,
    font: fontRegular,
    color: slate,
  });

  return pdfDoc.save();
}

export async function generateCompletedFormPdf(params: {
  schema: FormSchema;
  values: Record<string, string>;
  documents: RequiredDocumentUpload[];
  submissionId: string;
}): Promise<Uint8Array> {
  const { schema, values, documents, submissionId } = params;
  const pdfDoc = await PDFDocument.create();
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);

  const navy = rgb(0.07, 0.08, 0.18);
  const orange = rgb(0.94, 0.45, 0.09);
  const slate = rgb(0.38, 0.42, 0.5);
  const darkText = rgb(0.1, 0.12, 0.18);
  const lightBg = rgb(0.96, 0.97, 0.99);
  const borderCol = rgb(0.84, 0.86, 0.9);

  let page = pdfDoc.addPage([595.28, 841.89]);
  const pageWidth = 595.28;
  let y = 780;

  const drawHeader = (currentPage: typeof page) => {
    currentPage.drawRectangle({ x: 0, y: 765, width: pageWidth, height: 77, color: navy });
    currentPage.drawRectangle({ x: 0, y: 761, width: pageWidth, height: 4, color: orange });
    currentPage.drawText('AwaazSetu — Completed Form Document', {
      x: 40,
      y: 810,
      size: 13,
      font: fontBold,
      color: rgb(1, 1, 1),
    });
    currentPage.drawText(sanitizePdfText(`${schema.title} · ${schema.issuerLabel}`), {
      x: 40,
      y: 790,
      size: 9.5,
      font: fontRegular,
      color: rgb(0.85, 0.88, 0.95),
    });
    currentPage.drawText(`Reference ID: ${submissionId}  |  Generated: ${new Date().toISOString().slice(0, 10)}`, {
      x: 40,
      y: 774,
      size: 8,
      font: fontRegular,
      color: rgb(0.98, 0.72, 0.5),
    });
  };

  drawHeader(page);
  y = 735;

  let lastSection = '';

  for (const field of schema.fields) {
    if (y < 95) {
      page = pdfDoc.addPage([595.28, 841.89]);
      drawHeader(page);
      y = 735;
    }

    if (field.section !== lastSection) {
      lastSection = field.section;
      page.drawText(sanitizePdfText(field.section.toUpperCase()), {
        x: 40,
        y,
        size: 9,
        font: fontBold,
        color: orange,
      });
      y -= 16;
    }

    const rawVal = values[field.id] ?? '';
    let displayVal = rawVal.trim();
    if (field.officialOnly || field.type === 'official_use') {
      displayVal = '[FOR OFFICIAL USE ONLY — LEFT BLANK BY APPLICANT]';
    } else if (field.type === 'signature_area') {
      displayVal = '[APPLICANT SIGNATURE AREA — TO BE SIGNED MANUALLY]';
    } else if (!displayVal) {
      displayVal = field.required ? '[NOT PROVIDED]' : '[OPTIONAL — SKIPPED]';
    }

    const rowHeight = displayVal.length > 62 ? 46 : 34;
    page.drawRectangle({
      x: 40,
      y: y - rowHeight + 10,
      width: 515,
      height: rowHeight,
      color: field.officialOnly ? rgb(0.94, 0.94, 0.96) : lightBg,
      borderColor: borderCol,
      borderWidth: 0.7,
    });

    page.drawText(sanitizePdfText(field.label), {
      x: 50,
      y: y - 2,
      size: 8,
      font: fontBold,
      color: slate,
    });

    const sanitizedVal = sanitizePdfText(displayVal);
    if (sanitizedVal.length > 78) {
      page.drawText(sanitizedVal.slice(0, 78), {
        x: 50,
        y: y - 15,
        size: 9.5,
        font: fontRegular,
        color: darkText,
      });
      page.drawText(sanitizedVal.slice(78, 156), {
        x: 50,
        y: y - 27,
        size: 9.5,
        font: fontRegular,
        color: darkText,
      });
    } else {
      page.drawText(sanitizedVal, {
        x: 50,
        y: y - 16,
        size: 9.5,
        font: fontRegular,
        color: field.officialOnly ? slate : darkText,
      });
    }

    y -= rowHeight + 8;
  }

  if (y < 140) {
    page = pdfDoc.addPage([595.28, 841.89]);
    drawHeader(page);
    y = 735;
  }

  y -= 6;
  page.drawText('SUPPORTING DOCUMENTS CHECKLIST', {
    x: 40,
    y,
    size: 9,
    font: fontBold,
    color: orange,
  });
  y -= 16;

  if (documents.length === 0) {
    page.drawText('No supporting documents attached.', { x: 40, y, size: 9, font: fontRegular, color: slate });
    y -= 18;
  } else {
    for (const doc of documents) {
      page.drawText(
        sanitizePdfText(`• ${doc.label}: ${doc.fileName || 'Pending'}`),
        { x: 44, y, size: 8.8, font: fontRegular, color: darkText }
      );
      y -= 15;
    }
  }

  const allPages = pdfDoc.getPages();
  allPages.forEach((p, idx) => {
    p.drawText(
      `Page ${idx + 1} of ${allPages.length} · Prepared with AwaazSetu Assistant`,
      { x: 40, y: 28, size: 7.5, font: fontRegular, color: slate }
    );
  });

  return pdfDoc.save();
}
