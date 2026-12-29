import { initializeApp } from 'firebase/app';
import { GoogleAuthProvider, getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

export const WORKSPACE_ID = 'amy';
export const ADMIN_EMAIL = 'kevin@sleeckx.be';

export type WorkspaceRole = 'admin' | 'parent' | 'therapist' | 'unauthorized';
export type InvitableRole = 'parent' | 'therapist';

export interface WorkspaceMember {
  email: string;
  displayName?: string;
  role: InvitableRole;
  addedByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

const app = initializeApp({ ...firebaseConfig, apiKey: import.meta.env.VITE_FIREBASE_API_KEY });
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

// Always bind explicitly to the provisioned database ID (never rely on default)
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  // Keep emails, document paths and credentials out of the browser console.
  const code = error instanceof Error && 'code' in error ? String(error.code) : 'unknown';
  throw new Error('Firestore ' + operationType + ' (' + code + ')');
}
