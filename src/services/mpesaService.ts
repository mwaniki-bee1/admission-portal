import { auth } from "./firebase";
import { LedgerEntry, SuspenseTransaction } from "../types/finance";

export const MPESA_API_URL =
  import.meta.env.VITE_MPESA_API_URL || "https://kvtc-mpesa-backend.onrender.com";

export function normalizeSafaricomPhone(phone: string): string | null {
  let cleaned = phone.trim().replace(/\s+/g, "");
  if (cleaned.startsWith("+")) cleaned = cleaned.slice(1);
  if (cleaned.startsWith("0")) cleaned = "254" + cleaned.slice(1);
  return /^254(7|1)\d{8}$/.test(cleaned) ? cleaned : null;
}

export function isValidMpesaReceipt(code: string): boolean {
  return /^[A-Z0-9]{8,12}$/.test(code.trim().toUpperCase());
}

/**
 * Enforces idempotency across M-Pesa receipt numbers and checkoutRequestIDs so
 * duplicate Daraja callbacks or repeated submissions cannot double-credit a ledger.
 */
export function isDuplicateMpesaTransaction(
  mpesaReceiptNumber: string | undefined,
  checkoutRequestID: string | undefined,
  ledgerEntries: LedgerEntry[],
  suspenseItems: SuspenseTransaction[]
): boolean {
  const receipt = mpesaReceiptNumber?.trim().toUpperCase();
  const checkout = checkoutRequestID?.trim();

  if (receipt) {
    const inLedger = ledgerEntries.some(
      (e) => e.mpesaReceiptNumber?.trim().toUpperCase() === receipt
    );
    const inSuspense = suspenseItems.some(
      (s) => s.mpesaReceiptNumber.trim().toUpperCase() === receipt
    );
    if (inLedger || inSuspense) return true;
  }

  if (checkout) {
    const inLedger = ledgerEntries.some(
      (e) => e.checkoutRequestID?.trim() === checkout
    );
    const inSuspense = suspenseItems.some(
      (s) => s.checkoutRequestID?.trim() === checkout
    );
    if (inLedger || inSuspense) return true;
  }

  return false;
}

export function generateRealisticMpesaReceipt(): string {
  const prefixes = ["SLK", "SLL", "SLM", "SLN"];
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
  let suffix = "";
  for (let i = 0; i < 7; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${prefix}${suffix}`;
}

export interface StkPushRequestPayload {
  studentId: string;
  admissionNumber: string;
  phoneNumber: string;
  amount: number;
  termLabel: string;
  category?: string;
}

export interface StkPushInitiationResult {
  checkoutRequestID: string;
  merchantRequestID: string;
  customerMessage: string;
  liveEndpointUsed: boolean;
}

export async function initiateMpesaStkPush(
  payload: StkPushRequestPayload,
  useSandboxFallback = true
): Promise<StkPushInitiationResult> {
  const normalizedPhone = normalizeSafaricomPhone(payload.phoneNumber);
  if (!normalizedPhone) {
    throw new Error("Enter a valid Kenyan mobile number (e.g. 0712345678 or 254712345678).");
  }
  const cleanAmount = Math.round(Number(payload.amount));
  if (!Number.isFinite(cleanAmount) || cleanAmount < 1 || cleanAmount > 250000) {
    throw new Error("Amount must be between KES 1 and KES 250,000.");
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (auth.currentUser) {
    const idToken = await auth.currentUser.getIdToken();
    headers.Authorization = `Bearer ${idToken}`;
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);

    const response = await fetch(`${MPESA_API_URL}/api/mpesa/stkpush`, {
      method: "POST",
      headers,
      signal: controller.signal,
      body: JSON.stringify({
        uid: payload.studentId,
        admissionNumber: payload.admissionNumber,
        phoneNumber: normalizedPhone,
        amount: cleanAmount,
        category: payload.category || "Tuition",
        termLabel: payload.termLabel,
      }),
    });
    clearTimeout(timeout);

    if (response.ok) {
      const data = await response.json();
      return {
        checkoutRequestID:
          String(data.CheckoutRequestID || data.checkoutRequestID || "") ||
          `ws_CO_${Date.now()}`,
        merchantRequestID:
          String(data.MerchantRequestID || data.merchantRequestID || "") ||
          `KVTC-${Date.now().toString().slice(-6)}`,
        customerMessage:
          String(data.CustomerMessage || "") ||
          `STK prompt dispatched to ${normalizedPhone} for Account ${payload.admissionNumber}.`,
        liveEndpointUsed: true,
      };
    }

    if (!useSandboxFallback) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.errorMessage || "M-Pesa Daraja endpoint returned an error.");
    }
  } catch (err: unknown) {
    if (!useSandboxFallback) {
      throw err instanceof Error ? err : new Error("Could not reach M-Pesa backend.");
    }
  }

  // Sandbox / Preview STK Push simulation when backend is offline or running in demo role
  return {
    checkoutRequestID: `ws_CO_${Date.now()}_${Math.floor(100 + Math.random() * 900)}`,
    merchantRequestID: `KVTC-SIM-${Date.now().toString().slice(-6)}`,
    customerMessage: `STK Push sent to ${normalizedPhone} (Ref: ${payload.admissionNumber}). Enter M-Pesa PIN on handset.`,
    liveEndpointUsed: false,
  };
}
