# Kangaru VTC — M-Pesa Daraja Callback & Kenya Data Protection Act (2019) Security Checklist

This checklist hardens the external Render Node.js backend (`https://kvtc-mpesa-backend.onrender.com`, e.g. `mpesa-server.js`) that handles Safaricom Daraja STK Push initiation and asynchronous `ResultCode` callbacks for **Kangaru VTC**.

---

## 1. Environment Variables Required on Render (Never Expose in `VITE_*`)

| Variable | Purpose |
|---|---|
| `MPESA_CALLBACK_SECRET` | High-entropy 32+ byte secret embedded in the Safaricom `CallBackURL` path (`/api/mpesa/callback/:secret`) |
| `SAFARICOM_CONSUMER_KEY` | Daraja OAuth Consumer Key |
| `SAFARICOM_CONSUMER_SECRET` | Daraja OAuth Consumer Secret |
| `MPESA_SHORTCODE` / `MPESA_PASSKEY` | Lipa na M-Pesa Online Paybill / Shortcode & Passkey |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | Firebase Admin SDK credentials for writing verified `payments` & `ledger_entries` |
| `ALLOWED_ORIGIN` | `https://kvtc-student-portal.web.app` |

---

## 2. Hardened Express Callback Middleware Template (`mpesa-server.js`)

Paste and adapt this reference middleware into your Render `mpesa-server.js` service:

```js
import crypto from "node:crypto";
import express from "express";
import admin from "firebase-admin";

const app = express();
app.use(express.json({ limit: "128kb" }));

const db = admin.firestore();

// Constant-time secret URL token verification
function verifyCallbackSecret(providedSecret, expectedSecret) {
  if (!providedSecret || !expectedSecret) return false;
  const a = Buffer.from(String(providedSecret), "utf8");
  const b = Buffer.from(String(expectedSecret), "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

// Kenya DPA 2019 phone masking for logs/UI summaries (e.g. 2547****5678)
function maskKenyanPhone(msisdn) {
  const s = String(msisdn || "").replace(/\D/g, "");
  if (s.length < 8) return "****";
  return `${s.slice(0, 4)}****${s.slice(-4)}`;
}

// 1. Authenticated STK Push Initiation Endpoint
app.post("/api/mpesa/stkpush", async (req, res) => {
  try {
    const authHeader = req.headers.authorization || "";
    if (!authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ errorMessage: "Missing Firebase Bearer token." });
    }
    const idToken = authHeader.slice(7).trim();
    const decoded = await admin.auth().verifyIdToken(idToken, true);

    const { admissionNumber, phoneNumber, amount, category = "Tuition", termLabel } = req.body || {};
    const cleanAmount = Math.round(Number(amount));
    if (!Number.isFinite(cleanAmount) || cleanAmount < 1 || cleanAmount > 250000) {
      return res.status(400).json({ errorMessage: "Invalid payment amount." });
    }
    if (!/^254[17]\d{8}$/.test(String(phoneNumber || ""))) {
      return res.status(400).json({ errorMessage: "Invalid Kenyan phone number (2547XXXXXXXX)." });
    }

    // Call Daraja STK Push with CallBackURL containing MPESA_CALLBACK_SECRET:
    // CallBackURL: `${process.env.PUBLIC_BACKEND_URL}/api/mpesa/callback/${process.env.MPESA_CALLBACK_SECRET}`
    // AccountReference: `TVET-${admissionNumber}` or `CEC-${admissionNumber}`
    const checkoutRequestID = "ws_CO_..."; // From Safaricom STK response
    const merchantRequestID = "...";       // From Safaricom STK response

    // Record server-side pending checkout intent BEFORE callback arrives
    await db.collection("mpesa_pending_checkouts").doc(checkoutRequestID).set({
      checkoutRequestID,
      merchantRequestID,
      studentUid: decoded.uid,
      admissionNo: String(admissionNumber || "").trim().toUpperCase(),
      expectedAmount: cleanAmount,
      maskedPhone: maskKenyanPhone(phoneNumber),
      category,
      termLabel,
      status: "Pending",
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    return res.json({ CheckoutRequestID: checkoutRequestID, MerchantRequestID: merchantRequestID });
  } catch (err) {
    return res.status(401).json({ errorMessage: "Unauthorized STK Push request." });
  }
});

// 2. Hardened Daraja Callback Endpoint
app.post("/api/mpesa/callback/:secret", async (req, res) => {
  // Always verify shared path secret in constant time
  if (!verifyCallbackSecret(req.params.secret, process.env.MPESA_CALLBACK_SECRET)) {
    return res.status(403).json({ ResultCode: 1, ResultDesc: "Forbidden" });
  }

  const stk = req.body?.Body?.stkCallback;
  if (!stk?.CheckoutRequestID) {
    return res.status(400).json({ ResultCode: 1, ResultDesc: "Malformed callback payload" });
  }

  const checkoutRequestID = String(stk.CheckoutRequestID);
  const resultCode = Number(stk.ResultCode);

  const pendingRef = db.collection("mpesa_pending_checkouts").doc(checkoutRequestID);
  const pendingSnap = await pendingRef.get();

  // Reject fabricated callbacks that do not match an active pending CheckoutRequestID
  if (!pendingSnap.exists) {
    return res.status(404).json({ ResultCode: 1, ResultDesc: "Unknown CheckoutRequestID" });
  }

  const pending = pendingSnap.data();
  if (pending.status !== "Pending") {
    // Already finalized (idempotent acknowledgment to Safaricom)
    return res.json({ ResultCode: 0, ResultDesc: "Already processed" });
  }

  if (resultCode !== 0) {
    await pendingRef.update({
      status: "Failed",
      resultCode,
      resultDesc: String(stk.ResultDesc || "Cancelled or failed"),
      resolvedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    return res.json({ ResultCode: 0, ResultDesc: "Failure recorded" });
  }

  const items = stk.CallbackMetadata?.Item || [];
  const getMeta = (name) => items.find((i) => i.Name === name)?.Value;
  const paidAmount = Number(getMeta("Amount"));
  const receiptNo = String(getMeta("MpesaReceiptNumber") || "").trim().toUpperCase();
  const maskedPhone = maskKenyanPhone(getMeta("PhoneNumber"));

  if (!receiptNo || !Number.isFinite(paidAmount) || paidAmount <= 0) {
    return res.status(400).json({ ResultCode: 1, ResultDesc: "Invalid callback metadata" });
  }

  // Cross-check paid amount against expected STK Push request amount
  if (paidAmount !== Number(pending.expectedAmount)) {
    await pendingRef.update({
      status: "AmountMismatch",
      paidAmount,
      receiptNo,
      resolvedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    return res.json({ ResultCode: 0, ResultDesc: "Amount mismatch flagged for Bursar review" });
  }

  // Atomic Firestore transaction guaranteeing MpesaReceiptNumber idempotency (single-credit lock)
  const paymentRef = db.collection("payments").doc(receiptNo);
  const ledgerRef = db.collection("ledger_entries").doc(`mpesa_${receiptNo}`);

  await db.runTransaction(async (tx) => {
    const existingReceipt = await tx.get(paymentRef);
    if (existingReceipt.exists) {
      return; // Duplicate Safaricom retry safely ignored
    }

    tx.set(paymentRef, {
      id: receiptNo,
      mpesaReceiptNumber: receiptNo,
      checkoutRequestID,
      studentUid: pending.studentUid,
      admissionNo: pending.admissionNo,
      centerId: pending.centerId || "main_tvet",
      amount: paidAmount,
      maskedPhone,
      channel: "M-Pesa STK",
      status: "Successful",
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    tx.set(ledgerRef, {
      id: `mpesa_${receiptNo}`,
      receiptRef: receiptNo,
      accountReference: `${String(pending.centerId || "").startsWith("cec_") ? "CEC" : "TVET"}-${pending.admissionNo}`,
      admissionNo: pending.admissionNo,
      studentId: pending.studentUid,
      centerId: pending.centerId || "main_tvet",
      programType: String(pending.centerId || "").startsWith("cec_") ? "empowerment_center" : "tvet_regular",
      type: "CREDIT",
      channel: "M-Pesa STK",
      description: `Safaricom Daraja STK Push (${maskedPhone})`,
      amount: paidAmount,
      term: pending.termLabel || "Term 2 2026",
      date: new Date().toISOString(),
      postedBy: "Daraja Callback",
    });

    tx.update(pendingRef, {
      status: "Completed",
      receiptNo,
      resolvedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
  });

  return res.json({ ResultCode: 0, ResultDesc: "Accepted" });
});
```

---

## 3. Kenya Data Protection Act (2019) & Deployment Checklist

- [ ] **Phone Number Masking:** Never store or log full raw Safaricom MSISDN numbers in callback audit records; mask as `2547****5678`.
- [ ] **Safaricom IP Allowlist (Optional Defense-in-Depth):** If routing through a static egress proxy, restrict `/api/mpesa/callback/:secret` to official Safaricom Daraja IP ranges alongside the `MPESA_CALLBACK_SECRET` constant-time path verification.
- [ ] **Bearer ID Token Verification:** Require `admin.auth().verifyIdToken(idToken, true)` (`checkRevoked = true`) on `/api/mpesa/stkpush`.
- [ ] **Deploy Firebase Rules & Storage Rules:**
  ```bash
  firebase deploy --only firestore:rules,storage
  ```
- [ ] **Enable Firebase App Check Enforcement:** After deploying `VITE_RECAPTCHA_SITE_KEY`, enable enforcement in **Firebase Console -> App Check** for Cloud Firestore and Cloud Storage.
- [ ] **Assign Staff Custom Claims:** Provision staff accounts strictly via `scripts/setStaffClaims.ts` (`npx tsx scripts/setStaffClaims.ts --uid=... --department=... --centerId=...`) and verify production builds omit `VITE_ENABLE_DEMO_SWITCHER`.
