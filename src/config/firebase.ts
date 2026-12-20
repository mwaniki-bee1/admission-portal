import { getApps, initializeApp } from "firebase/app";
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from "firebase/app-check";
import { getAuth } from "firebase/auth";
import { doc, getDocFromServer, getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey:
    import.meta.env.VITE_FIREBASE_API_KEY ||
    "AIzaSyDmxcZ6GTYVVj5He3gHOHSA8uAM36oDLF8",
  authDomain:
    import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ||
    "kvtc-student-portal.firebaseapp.com",
  projectId:
    import.meta.env.VITE_FIREBASE_PROJECT_ID || "kvtc-student-portal",
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ||
    "kvtc-student-portal.firebasestorage.app",
  messagingSenderId:
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "916452644142",
  appId:
    import.meta.env.VITE_FIREBASE_APP_ID ||
    "1:916452644142:web:988d5c02c8ff3ca18316bf",
};

export const app =
  getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

export type AppCheckStatus = "active" | "debug" | "unconfigured";

function setupFirebaseAppCheck(): { status: AppCheckStatus; siteKeyConfigured: boolean } {
  if (typeof window === "undefined") {
    return { status: "unconfigured", siteKeyConfigured: false };
  }

  const siteKey = (import.meta.env.VITE_RECAPTCHA_SITE_KEY || "").trim();
  if (!siteKey) {
    return { status: "unconfigured", siteKeyConfigured: false };
  }

  // Strictly gate App Check debug token behind local Vite DEV mode
  if (import.meta.env.DEV === true) {
    (
      self as typeof self & { FIREBASE_APPCHECK_DEBUG_TOKEN?: boolean | string }
    ).FIREBASE_APPCHECK_DEBUG_TOKEN = true;
  }

  try {
    initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(siteKey),
      isTokenAutoRefreshEnabled: true,
    });
    return {
      status: import.meta.env.DEV === true ? "debug" : "active",
      siteKeyConfigured: true,
    };
  } catch {
    return { status: "unconfigured", siteKeyConfigured: Boolean(siteKey) };
  }
}

const appCheckInit = setupFirebaseAppCheck();
export const appCheckStatus: AppCheckStatus = appCheckInit.status;
export const appCheckSiteKeyConfigured: boolean = appCheckInit.siteKeyConfigured;

export enum OperationType {
  CREATE = "create",
  UPDATE = "update",
  DELETE = "delete",
  LIST = "list",
  GET = "get",
  WRITE = "write",
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: Array<{
      providerId?: string | null;
      email?: string | null;
    }>;
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo:
        auth.currentUser?.providerData?.map((p) => ({
          providerId: p.providerId,
          email: p.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error("Firestore Error:", JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testFirestoreConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, "test", "connection"));
    return true;
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes("the client is offline")
    ) {
      console.error("Firestore connection offline: check Firebase configuration.");
      return false;
    }
    return true;
  }
}
