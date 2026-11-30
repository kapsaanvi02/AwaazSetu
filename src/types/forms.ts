export type LanguageCode = 'en' | 'hi' | 'hinglish';

export type FormCategory =
  | 'bank'
  | 'pan'
  | 'aadhaar'
  | 'post_office'
  | 'scholarship'
  | 'physical';

export type FieldType =
  | 'text'
  | 'date'
  | 'select'
  | 'phone'
  | 'email'
  | 'textarea'
  | 'pan'
  | 'aadhaar'
  | 'pincode'
  | 'number'
  | 'boolean'
  | 'signature_area'
  | 'official_use';

export interface LocalizedText {
  en: string;
  hi: string;
  hinglish: string;
}

export interface FieldBBox {
  /** Top-left normalized coordinates in range 0..1 relative to page dimensions */
  nx: number;
  ny: number;
  nWidth: number;
  nHeight: number;
  pageWidth?: number;
  pageHeight?: number;
}

export interface DocxFieldBinding {
  kind: 'placeholder' | 'table_cell' | 'inline_blank' | 'checkbox' | 'paragraph';
  token?: string;
  paragraphIndex?: number;
  tableIndex?: number;
  rowIndex?: number;
  cellIndex?: number;
  originalSnippet?: string;
}

export interface DocxPreviewBlock {
  kind: 'heading' | 'paragraph' | 'table';
  text?: string;
  fieldId?: string;
  rows?: Array<Array<{ text: string; fieldId?: string }>>;
}

export interface PageImagePreview {
  page: number;
  dataUrl: string;
  width: number;
  height: number;
  rotation?: number;
}

export interface VaultProfile {
  fullName: string;
  dob: string;
  gender: string;
  mobile: string;
  email: string;
  parentName: string;
  currentAddress: string;
  permanentAddress: string;
  pincode: string;
  panNumber: string;
  aadhaarNumber: string;
  occupation: string;
  annualIncome: string;
  education: string;
  bankName: string;
  bankAccountLast4: string;
  ifscCode: string;
  verifiedAt?: string;
}

export interface FormFieldSchema {
  id: string;
  section: string;
  label: string;
  originalLabel?: string;
  labelHi?: string;
  type: FieldType;
  required: boolean;
  officialOnly?: boolean;
  options?: string[];
  placeholder?: string;
  helpText: LocalizedText;
  questionPrompt: LocalizedText;
  vaultKey?: keyof VaultProfile;
  validationPattern?: string;
  validationMessage?: string;
  page?: number;
  bbox?: FieldBBox;
  optionBoxes?: Record<string, FieldBBox>;
  acroFieldName?: string;
  docxBinding?: DocxFieldBinding;
  confidence?: number;
  needsReview?: boolean;
  instructions?: string;
}

export interface RequiredDocumentSpec {
  id: string;
  label: string;
  hint: string;
  required: boolean;
}

export interface FormSchema {
  id: string;
  title: string;
  subtitle: string;
  category: FormCategory;
  isDemo: boolean;
  issuerLabel: string;
  documentType?: string;
  documentPurpose?: string;
  pageCount?: number;
  documentSessionId?: string;
  sourceKind?: 'demo_online' | 'sample_bank_pdf' | 'uploaded_pdf' | 'uploaded_image' | 'uploaded_docx';
  hasInteractiveAcroForm?: boolean;
  incompleteExtraction?: boolean;
  extractionWarnings?: string[];
  pageDimensions?: Array<{ page: number; width: number; height: number }>;
  docxBlocks?: DocxPreviewBlock[];
  analysisSource:
    | 'gemini'
    | 'demo_schema'
    | 'local_pdf_parser'
    | 'local_ocr'
    | 'local_docx_parser'
    | 'local_heuristic';
  analysisNote: string;
  requiredDocuments: RequiredDocumentSpec[];
  fields: FormFieldSchema[];
}

export interface UploadedPage {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  previewUrl?: string;
  rotation: number;
  pageCount?: number;
  isSample?: boolean;
  pageImages?: PageImagePreview[];
}

export interface RequiredDocumentUpload {
  docId: string;
  label: string;
  fileName: string;
  mimeType: string;
  previewUrl?: string;
  isSampleDemo: boolean;
  status: 'pending' | 'uploaded' | 'verified_demo';
}

export interface DemoSubmission {
  id: string;
  formId: string;
  formTitle: string;
  issuerLabel: string;
  category: FormCategory;
  applicantName: string;
  submittedAt: string;
  status: 'draft' | 'submitted_demo';
  values: Record<string, string>;
  documentsCount: number;
  documents: RequiredDocumentUpload[];
  schemaSnapshot: FormSchema;
}

export interface HealthStatus {
  status: 'ok';
  service: string;
  aiConfigured: boolean;
  aiModel: string;
  demoMode: boolean;
  maxUploadSizeMb: number;
  maxDocumentPages: number;
  defaultVoiceLanguage: string;
  timestamp: string;
}

export interface VoiceIntentResult {
  mode: 'gemini' | 'demo';
  matchedFormId: string | null;
  matchedServiceTitle: string | null;
  extractedFields: Record<string, string>;
  assistantReply: LocalizedText;
  confidenceNote: string;
}
