import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type {
  DemoSubmission,
  FormSchema,
  HealthStatus,
  LanguageCode,
  PageImagePreview,
  RequiredDocumentUpload,
  UploadedPage,
  VaultProfile,
} from '../types/forms';

interface DemoUser {
  authenticated: boolean;
  name: string;
  mobile: string;
}

interface AwaazContextValue {
  health: HealthStatus | null;
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  demoUser: DemoUser;
  loginDemoUser: (mobile: string, name?: string) => void;
  logoutDemoUser: () => void;
  formsCatalog: FormSchema[];
  vaultProfile: VaultProfile | null;
  refreshVaultProfile: () => Promise<void>;
  saveVaultProfile: (profile: VaultProfile) => Promise<void>;
  deleteVaultProfile: () => Promise<void>;
  resetDemoVault: () => Promise<void>;
  activeSchema: FormSchema | null;
  setActiveSchema: (schema: FormSchema | null) => void;
  fromPhysicalReader: boolean;
  uploadedPages: UploadedPage[];
  setUploadedPages: React.Dispatch<React.SetStateAction<UploadedPage[]>>;
  activePageImages: PageImagePreview[];
  setActivePageImages: React.Dispatch<React.SetStateAction<PageImagePreview[]>>;
  lastEditedFieldId: string | null;
  setLastEditedFieldId: (fieldId: string | null) => void;
  formValues: Record<string, string>;
  setFormValues: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  fieldSources: Record<string, 'voice' | 'typed' | 'vault' | 'extracted'>;
  setFieldValue: (fieldId: string, value: string, source?: 'voice' | 'typed' | 'vault' | 'extracted') => void;
  startFormWorkflow: (
    schema: FormSchema,
    initialValues?: Record<string, string>,
    source?: 'vault' | 'extracted',
    options?: { fromPhysicalReader?: boolean; pageImages?: PageImagePreview[] }
  ) => void;
  documents: RequiredDocumentUpload[];
  setDocuments: React.Dispatch<React.SetStateAction<RequiredDocumentUpload[]>>;
  submissions: DemoSubmission[];
  refreshSubmissions: () => Promise<void>;
  submitOrSaveDraft: (status: 'draft' | 'submitted_demo', confirmed: boolean) => Promise<DemoSubmission>;
  lastSubmission: DemoSubmission | null;
  setLastSubmission: (sub: DemoSubmission | null) => void;
}

const AwaazContext = createContext<AwaazContextValue | null>(null);

export const AwaazProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [language, setLanguage] = useState<LanguageCode>('hinglish');
  const [demoUser, setDemoUser] = useState<DemoUser>({
    authenticated: false,
    name: 'Saanvi Kapoor',
    mobile: '9876543210',
  });
  const [formsCatalog, setFormsCatalog] = useState<FormSchema[]>([]);
  const [vaultProfile, setVaultProfile] = useState<VaultProfile | null>(null);
  const [activeSchema, setActiveSchema] = useState<FormSchema | null>(null);
  const [fromPhysicalReader, setFromPhysicalReader] = useState<boolean>(false);
  const [uploadedPages, setUploadedPages] = useState<UploadedPage[]>([]);
  const [activePageImages, setActivePageImages] = useState<PageImagePreview[]>([]);
  const [lastEditedFieldId, setLastEditedFieldId] = useState<string | null>(null);
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [fieldSources, setFieldSources] = useState<Record<string, 'voice' | 'typed' | 'vault' | 'extracted'>>({});
  const [documents, setDocuments] = useState<RequiredDocumentUpload[]>([]);
  const [submissions, setSubmissions] = useState<DemoSubmission[]>([]);
  const [lastSubmission, setLastSubmission] = useState<DemoSubmission | null>(null);

  const refreshVaultProfile = useCallback(async () => {
    try {
      const res = await fetch('/api/profile');
      if (res.ok) {
        const data = (await res.json()) as { profile: VaultProfile | null };
        setVaultProfile(data.profile);
        if (data.profile?.fullName) {
          setDemoUser((prev) => ({ ...prev, name: data.profile!.fullName }));
        }
      }
    } catch {
      // Non-fatal
    }
  }, []);

  const refreshSubmissions = useCallback(async () => {
    try {
      const res = await fetch('/api/submissions');
      if (res.ok) {
        const data = (await res.json()) as { submissions: DemoSubmission[] };
        setSubmissions(data.submissions || []);
      }
    } catch {
      // Non-fatal
    }
  }, []);

  useEffect(() => {
    fetch('/api/health')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: HealthStatus | null) => {
        if (data) setHealth(data);
      })
      .catch(() => {});

    fetch('/api/forms')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { forms: FormSchema[] } | null) => {
        if (data?.forms) setFormsCatalog(data.forms);
      })
      .catch(() => {});

    refreshVaultProfile();
    refreshSubmissions();
  }, [refreshVaultProfile, refreshSubmissions]);

  const loginDemoUser = useCallback((mobile: string, name?: string) => {
    setDemoUser((prev) => ({
      authenticated: true,
      mobile: mobile || prev.mobile,
      name: name || prev.name || 'Saanvi Kapoor',
    }));
  }, []);

  const logoutDemoUser = useCallback(() => {
    setDemoUser((prev) => ({ ...prev, authenticated: false }));
  }, []);

  const saveVaultProfile = useCallback(async (profile: VaultProfile) => {
    const res = await fetch('/api/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(profile),
    });
    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(err.error || 'Could not save profile.');
    }
    const data = (await res.json()) as { profile: VaultProfile };
    setVaultProfile(data.profile);
    if (data.profile.fullName) {
      setDemoUser((prev) => ({ ...prev, name: data.profile.fullName }));
    }
  }, []);

  const deleteVaultProfile = useCallback(async () => {
    const res = await fetch('/api/profile', { method: 'DELETE' });
    if (!res.ok) throw new Error('Failed to clear profile.');
    setVaultProfile(null);
  }, []);

  const resetDemoVault = useCallback(async () => {
    const res = await fetch('/api/profile/reset-demo', { method: 'POST' });
    if (!res.ok) throw new Error('Failed to restore sample demo profile.');
    const data = (await res.json()) as { profile: VaultProfile };
    setVaultProfile(data.profile);
  }, []);

  const setFieldValue = useCallback(
    (fieldId: string, value: string, source: 'voice' | 'typed' | 'vault' | 'extracted' = 'typed') => {
      setFormValues((prev) => ({ ...prev, [fieldId]: value }));
      setFieldSources((prev) => ({ ...prev, [fieldId]: source }));
      setLastEditedFieldId(fieldId);
    },
    []
  );

  const startFormWorkflow = useCallback(
    (
      schema: FormSchema,
      initialValues: Record<string, string> = {},
      source: 'vault' | 'extracted' = 'extracted',
      options?: { fromPhysicalReader?: boolean; pageImages?: PageImagePreview[] }
    ) => {
      setActiveSchema(schema);
      setFromPhysicalReader(Boolean(options?.fromPhysicalReader));
      if (options?.pageImages !== undefined) {
        setActivePageImages(options.pageImages);
      } else if (!options?.fromPhysicalReader) {
        setActivePageImages([]);
      }
      setLastEditedFieldId(null);

      const nextValues: Record<string, string> = {};
      const nextSources: Record<string, 'voice' | 'typed' | 'vault' | 'extracted'> = {};

      for (const field of schema.fields) {
        if (field.officialOnly || field.type === 'official_use') continue;
        if (initialValues[field.id]) {
          nextValues[field.id] = initialValues[field.id];
          nextSources[field.id] = source;
        } else {
          nextValues[field.id] = '';
        }
      }

      setFormValues(nextValues);
      setFieldSources(nextSources);
      setDocuments(
        schema.requiredDocuments.map((d) => ({
          docId: d.id,
          label: d.label,
          fileName: '',
          mimeType: '',
          isSampleDemo: false,
          status: 'pending',
        }))
      );
    },
    []
  );

  const submitOrSaveDraft = useCallback(
    async (status: 'draft' | 'submitted_demo', confirmed: boolean): Promise<DemoSubmission> => {
      if (!activeSchema) throw new Error('No active form selected.');

      const res = await fetch(`/api/forms/${encodeURIComponent(activeSchema.id)}/fill`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          values: formValues,
          schema: activeSchema,
          status,
          confirmedByApplicant: confirmed,
          documents,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as { submission?: DemoSubmission; error?: string };
      if (!res.ok || !data.submission) {
        throw new Error(data.error || 'Could not save submission.');
      }

      setLastSubmission(data.submission);
      setSubmissions((prev) => [data.submission!, ...prev]);
      return data.submission;
    },
    [activeSchema, documents, formValues]
  );

  return (
    <AwaazContext.Provider
      value={{
        health,
        language,
        setLanguage,
        demoUser,
        loginDemoUser,
        logoutDemoUser,
        formsCatalog,
        vaultProfile,
        refreshVaultProfile,
        saveVaultProfile,
        deleteVaultProfile,
        resetDemoVault,
        activeSchema,
        setActiveSchema,
        fromPhysicalReader,
        uploadedPages,
        setUploadedPages,
        activePageImages,
        setActivePageImages,
        lastEditedFieldId,
        setLastEditedFieldId,
        formValues,
        setFormValues,
        fieldSources,
        setFieldValue,
        startFormWorkflow,
        documents,
        setDocuments,
        submissions,
        refreshSubmissions,
        submitOrSaveDraft,
        lastSubmission,
        setLastSubmission,
      }}
    >
      {children}
    </AwaazContext.Provider>
  );
};

export function useAwaaz() {
  const ctx = useContext(AwaazContext);
  if (!ctx) throw new Error('useAwaaz must be used inside AwaazProvider');
  return ctx;
}
