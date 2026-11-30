import crypto from 'node:crypto';
import type { PageImagePreview } from '../../src/types/forms.ts';

export interface UploadedDocumentSession {
  id: string;
  createdAt: number;
  sourceKind: 'pdf' | 'image' | 'docx';
  originalFilename: string;
  originalBuffer?: Buffer;
  pageImages: Array<PageImagePreview & { buffer?: Buffer; mimeType?: string }>;
  pageDimensions: Array<{ page: number; width: number; height: number }>;
}

const MAX_SESSIONS = 30;
const SESSION_TTL_MS = 2 * 60 * 60 * 1000;
const sessions = new Map<string, UploadedDocumentSession>();

function pruneSessions(): void {
  const now = Date.now();
  for (const [id, sess] of sessions.entries()) {
    if (now - sess.createdAt > SESSION_TTL_MS) {
      sessions.delete(id);
    }
  }
  while (sessions.size >= MAX_SESSIONS) {
    const oldestKey = sessions.keys().next().value;
    if (!oldestKey) break;
    sessions.delete(oldestKey);
  }
}

export function createDocumentSession(
  data: Omit<UploadedDocumentSession, 'id' | 'createdAt'>
): UploadedDocumentSession {
  pruneSessions();
  const id = `doc_${crypto.randomBytes(8).toString('hex')}`;
  const session: UploadedDocumentSession = {
    ...data,
    id,
    createdAt: Date.now(),
  };
  sessions.set(id, session);
  return session;
}

export function getDocumentSession(id: string | undefined): UploadedDocumentSession | null {
  if (!id) return null;
  const sess = sessions.get(id);
  if (!sess) return null;
  if (Date.now() - sess.createdAt > SESSION_TTL_MS) {
    sessions.delete(id);
    return null;
  }
  return sess;
}
