export interface OcrLine {
  text: string;
  nx: number;
  ny: number;
  nWidth: number;
  nHeight: number;
  confidence: number;
}

export interface OcrPageResult {
  page: number;
  width: number;
  height: number;
  text: string;
  lines: OcrLine[];
  warning?: string;
}

export function getImageDimensionsFromBuffer(
  buffer: Buffer,
  mimeType: string
): { width: number; height: number } {
  const fallback = { width: 1240, height: 1754 };
  try {
    // PNG: signature + IHDR width/height at offsets 16..24
    if (mimeType.includes('png') || (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47)) {
      if (buffer.length >= 24) {
        return {
          width: buffer.readUInt32BE(16),
          height: buffer.readUInt32BE(20),
        };
      }
    }

    // JPEG: scan SOF0/SOF1/SOF2 markers
    if (mimeType.includes('jpeg') || mimeType.includes('jpg') || (buffer[0] === 0xff && buffer[1] === 0xd8)) {
      let i = 2;
      while (i + 9 < buffer.length) {
        if (buffer[i] !== 0xff) {
          i++;
          continue;
        }
        const marker = buffer[i + 1];
        if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
          return {
            height: buffer.readUInt16BE(i + 5),
            width: buffer.readUInt16BE(i + 7),
          };
        }
        const len = buffer.readUInt16BE(i + 2);
        if (len < 2) break;
        i += 2 + len;
      }
    }

    // WEBP: VP8 / VP8L / VP8X
    if (mimeType.includes('webp') && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.length >= 30) {
      const chunk = buffer.toString('ascii', 12, 16);
      if (chunk === 'VP8X') {
        const w = 1 + buffer.readUIntLE(24, 3);
        const h = 1 + buffer.readUIntLE(27, 3);
        return { width: w, height: h };
      }
      if (chunk === 'VP8 ' && buffer.length >= 30) {
        const w = buffer.readUInt16LE(26) & 0x3fff;
        const h = buffer.readUInt16LE(28) & 0x3fff;
        return { width: w, height: h };
      }
      if (chunk === 'VP8L' && buffer.length >= 25) {
        const b = buffer.readUInt32LE(21);
        const w = (b & 0x3fff) + 1;
        const h = ((b >> 14) & 0x3fff) + 1;
        return { width: w, height: h };
      }
    }
  } catch {
    // fallback below
  }
  return fallback;
}

function extractLinesFromTesseractData(
  data: unknown,
  width: number,
  height: number
): { text: string; lines: OcrLine[] } {
  const page = data as {
    text?: string;
    blocks?: Array<{
      paragraphs?: Array<{
        lines?: Array<{
          text?: string;
          confidence?: number;
          bbox?: { x0: number; y0: number; x1: number; y1: number };
        }>;
      }>;
    }> | null;
    lines?: Array<{
      text?: string;
      confidence?: number;
      bbox?: { x0: number; y0: number; x1: number; y1: number };
    }>;
  };

  const collected: Array<{
    text?: string;
    confidence?: number;
    bbox?: { x0: number; y0: number; x1: number; y1: number };
  }> = [];

  if (Array.isArray(page.blocks)) {
    for (const block of page.blocks) {
      for (const para of block.paragraphs || []) {
        for (const line of para.lines || []) {
          collected.push(line);
        }
      }
    }
  }

  if (collected.length === 0 && Array.isArray(page.lines)) {
    collected.push(...page.lines);
  }

  const fullText = (page.text || '').trim();
  let effectiveW = Math.max(1, width);
  let effectiveH = Math.max(1, height);

  if (collected.length > 0) {
    const maxX1 = Math.max(...collected.map((c) => c.bbox?.x1 ?? 0));
    const maxY1 = Math.max(...collected.map((c) => c.bbox?.y1 ?? 0));
    if (
      (maxX1 > effectiveW * 1.05 && maxX1 <= effectiveH * 1.05) ||
      (maxY1 > effectiveH * 1.05 && maxY1 <= effectiveW * 1.05)
    ) {
      [effectiveW, effectiveH] = [effectiveH, effectiveW];
    }
  }

  let lines: OcrLine[] = collected
    .map((l) => {
      const text = (l.text || '').replace(/\s+/g, ' ').trim();
      const bbox = l.bbox || { x0: 40, y0: 40, x1: effectiveW - 40, y1: 80 };
      return {
        text,
        nx: Math.max(0, Math.min(1, bbox.x0 / effectiveW)),
        ny: Math.max(0, Math.min(1, bbox.y0 / effectiveH)),
        nWidth: Math.max(0.05, Math.min(1, (bbox.x1 - bbox.x0) / effectiveW)),
        nHeight: Math.max(0.015, Math.min(0.2, (bbox.y1 - bbox.y0) / effectiveH)),
        confidence: typeof l.confidence === 'number' ? l.confidence / 100 : 0.72,
      };
    })
    .filter((l) => l.text.length >= 2);

  // Fallback: if blocks were unavailable but raw text exists, synthesize approximate vertical line coordinates
  if (lines.length === 0 && fullText.length > 0) {
    const rawTextLines = fullText
      .split(/\r?\n/)
      .map((s) => s.replace(/\s+/g, ' ').trim())
      .filter((s) => s.length >= 2);
    const total = Math.max(1, rawTextLines.length);
    lines = rawTextLines.map((text, idx) => ({
      text,
      nx: 0.06,
      ny: Math.min(0.92, 0.06 + (idx / Math.max(total + 1, 12)) * 0.85),
      nWidth: 0.86,
      nHeight: 0.028,
      confidence: 0.68,
    }));
  }

  return { text: fullText, lines };
}

export async function runLocalOcrOnImage(
  imageBuffer: Buffer,
  mimeType: string,
  pageNumber = 1
): Promise<OcrPageResult> {
  const { width, height } = getImageDimensionsFromBuffer(imageBuffer, mimeType);
  if (imageBuffer.length < 120 || width < 24 || height < 24) {
    return {
      page: pageNumber,
      width,
      height,
      text: '',
      lines: [],
      warning: `Image on page ${pageNumber} is too small or lacks readable resolution for OCR.`,
    };
  }

  const timeoutMs = 60000;
  let activeWorker: { terminate: () => Promise<unknown> } | null = null;
  let timeoutId: ReturnType<typeof setTimeout> | null = null;

  try {
    const tesseract = await import('tesseract.js');
    const ocrPromise = (async (): Promise<OcrPageResult> => {
      let capturedWorkerErr: unknown = null;
      const worker = await tesseract.createWorker('eng', 1, {
        langPath: process.cwd(),
        gzip: false,
        logger: () => {},
        errorHandler: (err: unknown) => {
          capturedWorkerErr = err;
        },
      });
      activeWorker = worker;
      try {
        const retryWarnings: string[] = [];
        const scoreExtraction = (ext: { text: string; lines: OcrLine[] }): number => {
          if (ext.lines.length === 0) return 0;
          const meaningfulLines = ext.lines.filter((l) => /[A-Za-z\u0900-\u097F]{3,}/.test(l.text));
          const meanConf =
            ext.lines.reduce((sum, l) => sum + (Number.isFinite(l.confidence) ? l.confidence : 0.6), 0) /
            ext.lines.length;
          return meaningfulLines.length * (0.4 + meanConf);
        };

        // Request blocks: true because tesseract.js v7 omits block/line bounding boxes by default
        const result = await worker.recognize(
          imageBuffer,
          { rotateAuto: true },
          { text: true, blocks: true }
        );
        if (capturedWorkerErr && !(result.data.text || '').trim()) {
          throw new Error(String(capturedWorkerErr));
        }

        let extracted = extractLinesFromTesseractData(result.data, width, height);
        let bestScore = scoreExtraction(extracted);
        const meaningfulCount = extracted.lines.filter((l) => /[A-Za-z\u0900-\u097F]{3,}/.test(l.text)).length;

        // Retry with SPARSE_TEXT PSM (11) if still very few meaningful lines (e.g. boxed/table forms)
        if (extracted.lines.filter((l) => /[A-Za-z\u0900-\u097F]{3,}/.test(l.text)).length < 3) {
          try {
            await worker.setParameters({ tessedit_pageseg_mode: tesseract.PSM.SPARSE_TEXT });
            const sparseRes = await worker.recognize(
              imageBuffer,
              { rotateAuto: true },
              { text: true, blocks: true }
            );
            const sparseExtracted = extractLinesFromTesseractData(sparseRes.data, width, height);
            if (scoreExtraction(sparseExtracted) > bestScore) {
              extracted = sparseExtracted;
            }
          } catch (err) {
            retryWarnings.push(
              `Sparse-text retry failed: ${err instanceof Error ? err.message : 'OCR retry unavailable'}`
            );
          }
        }

        return {
          page: pageNumber,
          width,
          height,
          text: extracted.text,
          lines: extracted.lines,
          warning: retryWarnings.length > 0 ? retryWarnings.join(' ') : undefined,
        };
      } finally {
        if (timeoutId) clearTimeout(timeoutId);
        activeWorker = null;
        await worker.terminate().catch(() => {});
      }
    })();

    const timeoutPromise = new Promise<OcrPageResult>((resolve) => {
      timeoutId = setTimeout(() => {
        if (activeWorker) {
          void activeWorker.terminate().catch(() => {});
          activeWorker = null;
        }
        resolve({
          page: pageNumber,
          width,
          height,
          text: '',
          lines: [],
          warning: `Local OCR timed out on page ${pageNumber}.`,
        });
      }, timeoutMs);
    });

    return await Promise.race([ocrPromise, timeoutPromise]);
  } catch (err) {
    if (timeoutId) clearTimeout(timeoutId);
    const lingeringWorker = activeWorker as { terminate: () => Promise<unknown> } | null;
    if (lingeringWorker) {
      await lingeringWorker.terminate().catch(() => {});
    }
    return {
      page: pageNumber,
      width,
      height,
      text: '',
      lines: [],
      warning: `Local OCR could not read page ${pageNumber}: ${err instanceof Error ? err.message : 'OCR unavailable'}`,
    };
  }
}

