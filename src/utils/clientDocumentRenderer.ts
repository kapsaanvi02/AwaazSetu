import type { PageImagePreview } from '../types/forms';

/**
 * Renders PDF pages to PNG data URLs in the browser using pdfjs-dist so:
 * 1) Scanned/flat PDFs can be visually analyzed and OCR'd.
 * 2) Live Original Document Preview displays exact uploaded pages with live filled overlays.
 */
export async function renderPdfBytesInBrowser(
  data: ArrayBuffer | Uint8Array,
  maxPages = 10
): Promise<{ pages: PageImagePreview[]; totalPages: number }> {
  const pdfjsLib = await import('pdfjs-dist');
  // Configure worker via Vite-friendly module URL or disable worker safely
  if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
    try {
      pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
        'pdfjs-dist/build/pdf.worker.min.mjs',
        import.meta.url
      ).toString();
    } catch {
      // Fallback: pdfjs runs without worker when URL fails
    }
  }

  const loadingTask = pdfjsLib.getDocument({
    data: data instanceof Uint8Array ? data : new Uint8Array(data),
    verbosity: 0,
  });

  const pdfDoc = await loadingTask.promise;
  const totalPages = pdfDoc.numPages;
  const count = Math.min(totalPages, maxPages);
  const pages: PageImagePreview[] = [];

  for (let p = 1; p <= count; p++) {
    const page = await pdfDoc.getPage(p);
    const baseViewport = page.getViewport({ scale: 1.0 });
    const targetWidth = 1100;
    const scale = Math.min(2.2, Math.max(1.2, targetWidth / Math.max(1, baseViewport.width)));
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({ canvasContext: ctx, viewport, canvas }).promise;

    pages.push({
      page: p,
      dataUrl: canvas.toDataURL('image/png'),
      width: canvas.width,
      height: canvas.height,
      rotation: 0,
    });
  }

  return { pages, totalPages };
}

export async function renderPdfFileInBrowser(
  file: File,
  maxPages = 10
): Promise<{ pages: PageImagePreview[]; totalPages: number }> {
  const buf = await file.arrayBuffer();
  return renderPdfBytesInBrowser(buf, maxPages);
}

/**
 * Normalizes an uploaded image (rotation + crisp PNG export + subtle contrast boost when requested)
 * so WEBP/rotated photos render reliably in preview and embed cleanly into pdf-lib.
 */
export async function normalizeImageDataUrl(
  srcUrl: string,
  rotationDeg = 0,
  enhanceContrast = false
): Promise<{ dataUrl: string; width: number; height: number }> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Could not decode image file.'));
    el.src = srcUrl;
  });

  const maxDim = 1600;
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));

  const rot = ((rotationDeg % 360) + 360) % 360;
  const canvas = document.createElement('canvas');
  canvas.width = rot === 90 || rot === 270 ? h : w;
  canvas.height = rot === 90 || rot === 270 ? w : h;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { dataUrl: srcUrl, width: w, height: h };
  }

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (enhanceContrast) {
    ctx.filter = 'contrast(1.12) brightness(1.03)';
  }

  ctx.save();
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate((rot * Math.PI) / 180);
  ctx.drawImage(img, -w / 2, -h / 2, w, h);
  ctx.restore();

  return {
    dataUrl: canvas.toDataURL('image/png'),
    width: canvas.width,
    height: canvas.height,
  };
}
