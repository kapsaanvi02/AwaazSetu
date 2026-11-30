import express, { type NextFunction, type Request, type Response } from 'express';
import dotenv from 'dotenv';
import fs from 'fs';
import multer from 'multer';
import path from 'path';
import { z } from 'zod';
import { DEMO_FORM_SCHEMAS, FICTIONAL_DEMO_PROFILE, getDemoFormById } from './server/data/formSchemas.ts';
import {
  analyzeUploadedDocumentPipeline,
  getActiveModelName,
  isAiConfigured,
  understandVoiceUtterance,
} from './server/services/aiService.ts';
import { createDocumentSession, getDocumentSession } from './server/services/documentSessionStore.ts';
import { fillOriginalDocxDocument } from './server/services/docxService.ts';
import { getImageDimensionsFromBuffer } from './server/services/ocrService.ts';
import {
  fillOriginalPdfDocument,
  generateSampleBlankBankPdf,
  inspectUploadedPdf,
} from './server/services/pdfService.ts';
import type { DemoSubmission, FormSchema, PageImagePreview, VaultProfile } from './src/types/forms.ts';

dotenv.config({ quiet: true });

const PORT = Number(process.env.PORT || 3000);
const ENABLE_DEMO_MODE = process.env.ENABLE_DEMO_MODE !== 'false';
const MAX_UPLOAD_SIZE_MB = Math.max(1, Number(process.env.MAX_UPLOAD_SIZE_MB || 15));
const MAX_DOCUMENT_PAGES = Math.max(1, Number(process.env.MAX_DOCUMENT_PAGES || 10));
const DEFAULT_VOICE_LANG = process.env.VOICE_LANGUAGE || 'hi-IN';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const PROFILE_FILE = path.join(DATA_DIR, 'demo-profile.json');

let demoProfile: VaultProfile | null = { ...FICTIONAL_DEMO_PROFILE };
const demoSubmissions: DemoSubmission[] = [];

try {
  if (fs.existsSync(PROFILE_FILE)) {
    const raw = fs.readFileSync(PROFILE_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as VaultProfile | null;
    if (parsed && typeof parsed === 'object') {
      demoProfile = parsed;
    }
  }
} catch {
  // Non-fatal: fall back to in-memory fictional demo profile
}

function persistDemoProfile(profile: VaultProfile | null): void {
  demoProfile = profile;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(PROFILE_FILE, JSON.stringify(profile, null, 2), 'utf-8');
  } catch {
    // Non-fatal in read-only filesystems
  }
}

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.pdf', '.docx']);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_UPLOAD_SIZE_MB * 1024 * 1024,
    files: MAX_DOCUMENT_PAGES,
    fieldSize: 30 * 1024 * 1024,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const mime = (file.mimetype || '').toLowerCase();
    if (ALLOWED_MIME_TYPES.has(mime) || ALLOWED_EXTENSIONS.has(ext)) {
      cb(null, true);
      return;
    }
    cb(
      new Error(
        `Unsupported file format "${file.originalname || file.mimetype}". Allowed formats: PDF, JPG, JPEG, PNG, WEBP, DOCX.`
      )
    );
  },
});

const ProfileSchema = z.object({
  fullName: z.string().max(120).default(''),
  dob: z.string().max(30).default(''),
  gender: z.string().max(40).default(''),
  mobile: z.string().max(20).default(''),
  email: z.string().max(120).default(''),
  parentName: z.string().max(120).default(''),
  currentAddress: z.string().max(400).default(''),
  permanentAddress: z.string().max(400).default(''),
  pincode: z.string().max(12).default(''),
  panNumber: z.string().max(20).default(''),
  aadhaarNumber: z.string().max(20).default(''),
  occupation: z.string().max(120).default(''),
  annualIncome: z.string().max(30).default(''),
  education: z.string().max(150).default(''),
  bankName: z.string().max(150).default(''),
  bankAccountLast4: z.string().max(10).default(''),
  ifscCode: z.string().max(20).default(''),
  verifiedAt: z.string().max(120).optional(),
});

const UnderstandSchema = z.object({
  utterance: z.string().min(1, 'Please speak or type your request.').max(1500),
  language: z.enum(['en', 'hi', 'hinglish']).default('hinglish'),
});

const FillSubmitSchema = z.object({
  values: z.record(z.string(), z.string()),
  schema: z.custom<FormSchema>().optional(),
  status: z.enum(['draft', 'submitted_demo']).default('submitted_demo'),
  confirmedByApplicant: z.boolean().default(false),
  documents: z
    .array(
      z.object({
        docId: z.string(),
        label: z.string(),
        fileName: z.string(),
        mimeType: z.string(),
        previewUrl: z.string().optional(),
        isSampleDemo: z.boolean(),
        status: z.enum(['pending', 'uploaded', 'verified_demo']),
      })
    )
    .default([]),
});

const ExportDocumentSchema = z.object({
  schema: z.custom<FormSchema>(),
  values: z.record(z.string(), z.string()),
  documentSessionId: z.string().max(80).optional(),
  sourcePageImages: z
    .array(
      z.object({
        page: z.number(),
        dataUrl: z.string(),
        width: z.number(),
        height: z.number(),
        rotation: z.number().optional(),
      })
    )
    .optional(),
  documents: z
    .array(
      z.object({
        docId: z.string(),
        label: z.string(),
        fileName: z.string(),
        mimeType: z.string(),
        isSampleDemo: z.boolean(),
        status: z.enum(['pending', 'uploaded', 'verified_demo']),
      })
    )
    .default([]),
  submissionId: z.string().max(60).default('DRAFT-DEMO'),
});

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  // 1. Health check
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      service: 'awaazsetu-web',
      aiConfigured: isAiConfigured(),
      aiModel: getActiveModelName(),
      demoMode: ENABLE_DEMO_MODE,
      maxUploadSizeMb: MAX_UPLOAD_SIZE_MB,
      maxDocumentPages: MAX_DOCUMENT_PAGES,
      defaultVoiceLanguage: DEFAULT_VOICE_LANG,
      timestamp: new Date().toISOString(),
    });
  });

  // 2. List supported online demonstration form schemas
  app.get('/api/forms', (_req: Request, res: Response) => {
    res.json({
      forms: DEMO_FORM_SCHEMAS,
      aiConfigured: isAiConfigured(),
    });
  });

  // 3. Stream blank sample bank form PDF
  app.get('/api/forms/sample-bank-pdf', async (_req: Request, res: Response) => {
    try {
      const pdfBytes = await generateSampleBlankBankPdf();
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'inline; filename="bharat-citizen-bank-sample-form.pdf"');
      res.send(Buffer.from(pdfBytes));
    } catch (err) {
      console.error('[AwaazSetu] Failed generating sample PDF:', err);
      res.status(500).json({ error: 'Failed to generate sample blank bank PDF.' });
    }
  });

  // 4. Analyze uploaded PDF / Images / DOCX OR explicit Sample Bank Form
  app.post(
    '/api/forms/analyze',
    (req: Request, res: Response, next: NextFunction) => {
      if (req.is('application/json')) {
        next();
        return;
      }
      upload.array('files', MAX_DOCUMENT_PAGES)(req, res, (err: unknown) => {
        if (err) {
          const message = err instanceof Error ? err.message : 'Invalid file upload.';
          res.status(400).json({ error: message });
          return;
        }
        next();
      });
    },
    async (req: Request, res: Response) => {
      try {
        // Explicit Sample Bank Form selection ONLY when user clicks Load Sample Blank Bank Form
        if (req.body?.sampleId === 'sample-bank-form') {
          const bankSchema = getDemoFormById('bank-savings')!;
          const samplePdfBytes = Buffer.from(await generateSampleBlankBankPdf());
          const inspection = await inspectUploadedPdf(samplePdfBytes, MAX_DOCUMENT_PAGES);

          // Attach real coordinates on the sample bank PDF so filling & export populate the blank bank PDF in place
          const fieldsWithCoords = bankSchema.fields.map((field) => {
            if (field.officialOnly || field.type === 'signature_area') return field;
            const keyword = field.label.split('(')[0].trim().toLowerCase().slice(0, 10);
            const matchedLine = inspection.lines.find((l) => l.text.toLowerCase().includes(keyword));
            return matchedLine
              ? { ...field, page: matchedLine.page, bbox: matchedLine.answerBBox, confidence: 0.96 }
              : field;
          });

          const session = createDocumentSession({
            sourceKind: 'pdf',
            originalFilename: 'Bharat_Citizen_Bank_Savings_Form_Blank.pdf',
            originalBuffer: samplePdfBytes,
            pageImages: [],
            pageDimensions: inspection.pageDimensions,
          });

          const enrichedSchema: FormSchema = {
            ...bankSchema,
            sourceKind: 'sample_bank_pdf',
            documentSessionId: session.id,
            pageCount: inspection.pageCount,
            pageDimensions: inspection.pageDimensions,
            analysisSource: 'demo_schema',
            analysisNote: 'Loaded explicit sample Bharat Citizen Savings & Welfare Bank form.',
            fields: fieldsWithCoords,
          };

          res.json({
            schema: enrichedSchema,
            documentSessionId: session.id,
            pageImages: [],
            extractedPreviewText: inspection.fullText.slice(0, 1000),
            aiConfigured: isAiConfigured(),
          });
          return;
        }

        const files = (req.files as Express.Multer.File[] | undefined) || [];
        if (files.length === 0) {
          res.status(400).json({
            error: 'Please upload a PDF, JPG, PNG, WEBP, or DOCX file, or explicitly load the sample form.',
          });
          return;
        }

        // Parse client-rendered page previews if provided (for PDFs / rotated images)
        let renderedPageImages: PageImagePreview[] = [];
        if (typeof req.body?.renderedPages === 'string' && req.body.renderedPages.trim()) {
          try {
            const parsedPages = JSON.parse(req.body.renderedPages);
            if (Array.isArray(parsedPages)) {
              renderedPageImages = parsedPages.slice(0, MAX_DOCUMENT_PAGES);
            }
          } catch {
            // ignore malformed preview payload
          }
        }

        const firstExt = path.extname(files[0].originalname || '').toLowerCase();
        const isDocx =
          firstExt === '.docx' ||
          files[0].mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
        const isPdf = firstExt === '.pdf' || files[0].mimetype === 'application/pdf';

        if (isDocx) {
          if (files.length > 1) {
            res.status(400).json({ error: 'Please upload one DOCX form file at a time.' });
            return;
          }
          const { schema, extractedPreviewText } = await analyzeUploadedDocumentPipeline({
            files,
            renderedPageImages: [],
            sourceKind: 'uploaded_docx',
          });

          const session = createDocumentSession({
            sourceKind: 'docx',
            originalFilename: files[0].originalname,
            originalBuffer: files[0].buffer,
            pageImages: [],
            pageDimensions: [{ page: 1, width: 595, height: 842 }],
          });

          schema.documentSessionId = session.id;
          res.json({
            schema,
            documentSessionId: session.id,
            pageImages: [],
            extractedPreviewText,
            aiConfigured: isAiConfigured(),
          });
          return;
        }

        if (isPdf) {
          if (files.length > 1) {
            res.status(400).json({ error: 'Please upload one multi-page PDF document at a time.' });
            return;
          }

          let pdfInspection;
          try {
            pdfInspection = await inspectUploadedPdf(files[0].buffer, MAX_DOCUMENT_PAGES);
          } catch (pdfErr) {
            res.status(400).json({
              error: pdfErr instanceof Error ? pdfErr.message : 'Unable to read this PDF document.',
            });
            return;
          }

          if (pdfInspection.pageCount > MAX_DOCUMENT_PAGES) {
            res.status(400).json({
              error: `This PDF has ${pdfInspection.pageCount} pages, exceeding the ${MAX_DOCUMENT_PAGES}-page session limit.`,
            });
            return;
          }

          const { schema, extractedPreviewText } = await analyzeUploadedDocumentPipeline({
            files,
            renderedPageImages,
            pdfInspection,
            sourceKind: 'uploaded_pdf',
          });

          const session = createDocumentSession({
            sourceKind: 'pdf',
            originalFilename: files[0].originalname,
            originalBuffer: files[0].buffer,
            pageImages: renderedPageImages,
            pageDimensions: pdfInspection.pageDimensions,
          });

          schema.documentSessionId = session.id;
          res.json({
            schema,
            documentSessionId: session.id,
            pageImages: renderedPageImages,
            extractedPreviewText,
            aiConfigured: isAiConfigured(),
          });
          return;
        }

        // Image upload path (single or multi-page JPG/JPEG/PNG/WEBP)
        const serverPageImages: PageImagePreview[] = [];
        const pageDims: Array<{ page: number; width: number; height: number }> = [];

        for (let i = 0; i < files.length; i++) {
          const f = files[i];
          const clientImg = renderedPageImages[i];
          if (clientImg?.dataUrl) {
            serverPageImages.push({
              page: i + 1,
              dataUrl: clientImg.dataUrl,
              width: clientImg.width || 1240,
              height: clientImg.height || 1754,
              rotation: clientImg.rotation || 0,
            });
            pageDims.push({
              page: i + 1,
              width: clientImg.width || 1240,
              height: clientImg.height || 1754,
            });
          } else {
            const dims = getImageDimensionsFromBuffer(f.buffer, f.mimetype);
            const mime = f.mimetype || 'image/jpeg';
            serverPageImages.push({
              page: i + 1,
              dataUrl: `data:${mime};base64,${f.buffer.toString('base64')}`,
              width: dims.width,
              height: dims.height,
              rotation: 0,
            });
            pageDims.push({ page: i + 1, width: dims.width, height: dims.height });
          }
        }

        const { schema, extractedPreviewText } = await analyzeUploadedDocumentPipeline({
          files,
          renderedPageImages: serverPageImages,
          sourceKind: 'uploaded_image',
        });

        const session = createDocumentSession({
          sourceKind: 'image',
          originalFilename: files[0].originalname,
          pageImages: serverPageImages,
          pageDimensions: pageDims,
        });

        schema.documentSessionId = session.id;
        res.json({
          schema,
          documentSessionId: session.id,
          pageImages: serverPageImages,
          extractedPreviewText,
          aiConfigured: isAiConfigured(),
        });
      } catch (err) {
        console.error('[AwaazSetu] Analyze error:', err);
        res.status(500).json({
          error:
            err instanceof Error
              ? err.message
              : 'Could not analyze uploaded document. Please verify the file and try again.',
        });
      }
    }
  );

  // 5. Voice / text natural-language understanding
  app.post('/api/ai/understand', async (req: Request, res: Response) => {
    const parsed = UnderstandSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid utterance payload.' });
      return;
    }

    const result = await understandVoiceUtterance(parsed.data.utterance, parsed.data.language);
    res.json(result);
  });

  // 6. Personal Information Vault CRUD
  app.get('/api/profile', (_req: Request, res: Response) => {
    res.json({
      profile: demoProfile,
      isDemoProfile: true,
    });
  });

  app.put('/api/profile', (req: Request, res: Response) => {
    const parsed = ProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid profile data.' });
      return;
    }
    const updated: VaultProfile = {
      ...parsed.data,
      verifiedAt: parsed.data.verifiedAt || `Demo Updated ${new Date().toISOString().slice(0, 10)}`,
    };
    persistDemoProfile(updated);
    res.json({ profile: demoProfile });
  });

  app.delete('/api/profile', (_req: Request, res: Response) => {
    persistDemoProfile(null);
    res.json({ profile: null, message: 'Saved demonstration profile cleared.' });
  });

  app.post('/api/profile/reset-demo', (_req: Request, res: Response) => {
    persistDemoProfile({ ...FICTIONAL_DEMO_PROFILE });
    res.json({ profile: demoProfile });
  });

  // 7. Form Filling & Demo Submission
  app.get('/api/submissions', (_req: Request, res: Response) => {
    res.json({ submissions: demoSubmissions });
  });

  app.post('/api/forms/:id/fill', (req: Request, res: Response) => {
    const parsed = FillSubmitSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid form submission payload.' });
      return;
    }

    const formId = String(req.params.id);
    const schema = parsed.data.schema || getDemoFormById(formId);
    if (!schema) {
      res.status(404).json({ error: 'Form schema not found.' });
      return;
    }

    if (parsed.data.status === 'submitted_demo') {
      if (!parsed.data.confirmedByApplicant) {
        res.status(400).json({ error: 'Please confirm that the entered details are accurate before demo submission.' });
        return;
      }

      const missingRequired = schema.fields.filter(
        (f) => f.required && !f.officialOnly && !(parsed.data.values[f.id] || '').trim()
      );
      if (missingRequired.length > 0) {
        res.status(400).json({
          error: `Please complete required fields before submitting: ${missingRequired.map((f) => f.label).join(', ')}`,
          missingFieldIds: missingRequired.map((f) => f.id),
        });
        return;
      }
    }

    const sanitizedValues: Record<string, string> = {};
    for (const field of schema.fields) {
      if (!field.officialOnly && field.type !== 'official_use') {
        sanitizedValues[field.id] = (parsed.data.values[field.id] || '').trim();
      }
    }

    const prefix = schema.category === 'pan' ? 'PAN' : schema.category === 'bank' ? 'BNK' : 'AWZ';
    const submissionId = `${prefix}2026W${String(Math.floor(100000 + Math.random() * 899999))}`;

    const record: DemoSubmission = {
      id: submissionId,
      formId: schema.id,
      formTitle: schema.title,
      issuerLabel: schema.issuerLabel,
      category: schema.category,
      applicantName: sanitizedValues.fullName || Object.values(sanitizedValues)[0] || 'Citizen Applicant',
      submittedAt: new Date().toISOString(),
      status: parsed.data.status,
      values: sanitizedValues,
      documentsCount: parsed.data.documents.length,
      documents: parsed.data.documents,
      schemaSnapshot: schema,
    };

    demoSubmissions.unshift(record);
    res.json({ submission: record });
  });

  // 8. Generate Completed PDF (fills original uploaded PDF/image in-place when available)
  app.post('/api/pdf/generate', async (req: Request, res: Response) => {
    const parsed = ExportDocumentSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid PDF generation payload.' });
      return;
    }

    try {
      const session = getDocumentSession(
        parsed.data.documentSessionId || parsed.data.schema.documentSessionId
      );
      const originalPdfBuffer =
        session?.sourceKind === 'pdf' ? session.originalBuffer : undefined;
      const sourcePageImages =
        session?.sourceKind === 'image' && session.pageImages.length > 0
          ? session.pageImages
          : parsed.data.sourcePageImages;

      const pdfBytes = await fillOriginalPdfDocument({
        originalPdfBuffer,
        sourcePageImages,
        schema: parsed.data.schema,
        values: parsed.data.values,
        documents: parsed.data.documents,
        submissionId: parsed.data.submissionId,
      });

      const safeName = parsed.data.schema.id.replace(/[^a-zA-Z0-9_-]/g, '_');
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="awaazsetu-${safeName}-${parsed.data.submissionId}.pdf"`
      );
      res.send(Buffer.from(pdfBytes));
    } catch (err) {
      console.error('[AwaazSetu] PDF export failed:', err);
      res.status(500).json({ error: 'Failed to generate completed PDF.' });
    }
  });

  // 9. Generate Completed DOCX (preserves original uploaded DOCX layout & formatting)
  app.post('/api/docx/generate', async (req: Request, res: Response) => {
    const parsed = ExportDocumentSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid DOCX generation payload.' });
      return;
    }

    try {
      const session = getDocumentSession(
        parsed.data.documentSessionId || parsed.data.schema.documentSessionId
      );
      if (!session || session.sourceKind !== 'docx' || !session.originalBuffer) {
        res.status(404).json({ error: 'Original DOCX session expired or unavailable. Please re-upload the DOCX file.' });
        return;
      }

      const docxBytes = await fillOriginalDocxDocument({
        originalBuffer: session.originalBuffer,
        schema: parsed.data.schema,
        values: parsed.data.values,
      });

      const safeName = parsed.data.schema.id.replace(/[^a-zA-Z0-9_-]/g, '_');
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      );
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="awaazsetu-${safeName}-${parsed.data.submissionId}.docx"`
      );
      res.send(Buffer.from(docxBytes));
    } catch (err) {
      console.error('[AwaazSetu] DOCX export failed:', err);
      res.status(500).json({ error: 'Failed to generate completed DOCX document.' });
    }
  });

  // Vite dev middleware vs Production static bundle
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (req: Request, res: Response, next: NextFunction) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    
console.log('');
console.log('==============================================');
console.log('           AWAAZSETU IS RUNNING!');
console.log('==============================================');
console.log('');
console.log('  OPEN YOUR BROWSER AT:');
console.log(`  http://localhost:${PORT}`);
console.log('');
console.log(`  AI configured: ${isAiConfigured()}`);
console.log('  Demo mode: ' + ENABLE_DEMO_MODE);
console.log('');
console.log('  Your Voice. Your Paperwork. Simplified.');
console.log('==============================================');
console.log('');

  });
}

createApp();
