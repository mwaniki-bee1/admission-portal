import { User } from "firebase/auth";
import {
  doc,
  getDoc,
  addDoc,
  collection,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { db } from "../config/firebase";
import { AuditLogActionType } from "../types/portal";
import {
  evaluateGmailAdmissionMatch,
  isValidStructuredAdmissionNo,
  parseStructuredAdmissionNo,
} from "../utils/admissionClaim";

export type ClaimSubmissionResult =
  | { status: "claimed"; docId: string; admissionNo: string; studentName: string }
  | { status: "pending_verification"; docId: string; admissionNo: string; reason: string }
  | { status: "unverified_email" | "invalid_format" | "not_found" | "already_claimed" | "error"; message: string };

async function writeStudentClaimAudit(params: {
  user: User;
  actionType: Extract<
    AuditLogActionType,
    "STUDENT_CLAIM_ATTEMPT" | "STUDENT_CLAIM_PENDING" | "STUDENT_CLAIM_VERIFIED"
  >;
  targetCollection: string;
  targetDocId: string;
  admissionNo: string;
  centerId: string;
  summary: string;
}): Promise<void> {
  try {
    await addDoc(collection(db, "audit_logs"), {
      actionType: params.actionType,
      targetCollection: params.targetCollection,
      targetDocId: params.targetDocId,
      admissionNo: params.admissionNo,
      centerId: params.centerId || "main_tvet",
      department: "academics",
      summary: params.summary.slice(0, 480),
      performedByUid: params.user.uid,
      performedByName: params.user.displayName || params.user.email || "Student Applicant",
      performedByEmail: (params.user.email || "").toLowerCase(),
      performedAt: new Date().toISOString(),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking audit telemetry
  }
}

export async function submitAdmissionClaim(params: {
  user: User;
  rawAdmissionNo: string;
}): Promise<ClaimSubmissionResult> {
  const { user, rawAdmissionNo } = params;

  try {
    await user.reload();
    await user.getIdToken(true);
  } catch {
    // Proceed with current user state if reload fails transiently
  }

  if (!user.emailVerified) {
    return {
      status: "unverified_email",
      message: "Verify your email address before claiming an admission number.",
    };
  }

  const cleanAdm = rawAdmissionNo.trim().toUpperCase();
  if (!isValidStructuredAdmissionNo(cleanAdm)) {
    return {
      status: "invalid_format",
      message:
        "Enter a valid structured admission number (e.g., B144/36000/2025, ICT/109/2025, or KVTC/ICT/2026/0412).",
    };
  }

  const parsed = parseStructuredAdmissionNo(cleanAdm);
  const userEmail = (user.email || "").trim().toLowerCase();
  const studentRef = doc(db, "students", parsed.docId);

  let snap;
  try {
    snap = await getDoc(studentRef);
  } catch {
    // Security rules deny reading another user's already-claimed student document
    await writeStudentClaimAudit({
      user,
      actionType: "STUDENT_CLAIM_ATTEMPT",
      targetCollection: "students",
      targetDocId: parsed.docId,
      admissionNo: parsed.admissionNo,
      centerId: "main_tvet",
      summary: `Blocked claim attempt by ${userEmail} on ${parsed.admissionNo} (already claimed or restricted).`,
    });
    return {
      status: "already_claimed",
      message:
        "This admission number is already claimed by another verified account or restricted. Contact the Academic Registrar for assistance.",
    };
  }

  if (!snap.exists()) {
    await writeStudentClaimAudit({
      user,
      actionType: "STUDENT_CLAIM_ATTEMPT",
      targetCollection: "students",
      targetDocId: parsed.docId,
      admissionNo: parsed.admissionNo,
      centerId: "main_tvet",
      summary: `Rejected unregistered admission claim attempt by ${userEmail} for ${parsed.admissionNo}.`,
    });
    return {
      status: "not_found",
      message:
        `Admission number ${parsed.admissionNo} is not in the pre-approved Academics roster. Only Registrar-issued admission numbers can be claimed.`,
    };
  }

  const data = snap.data() as Record<string, unknown>;
  const centerId = String(data.centerId || "main_tvet");
  const fullName = String(data.fullName || user.displayName || "Student");
  const admissionNo = String(data.admissionNo || parsed.admissionNo);
  const claimedUid = typeof data.claimedUid === "string" ? data.claimedUid : "";

  // If this verified user already owns the claimed record, return success immediately
  if (
    claimedUid === user.uid &&
    (data.accountClaimed === true || data.claimStatus === "claimed")
  ) {
    try {
      sessionStorage.removeItem("kvtc_pending_claim_adm");
    } catch {
      // ignore storage errors
    }
    return {
      status: "claimed",
      docId: parsed.docId,
      admissionNo,
      studentName: fullName,
    };
  }

  const claimedByOther =
    (data.accountClaimed === true && claimedUid !== user.uid) ||
    (claimedUid.length > 0 && claimedUid !== user.uid);

  if (claimedByOther) {
    await writeStudentClaimAudit({
      user,
      actionType: "STUDENT_CLAIM_ATTEMPT",
      targetCollection: "students",
      targetDocId: parsed.docId,
      admissionNo,
      centerId,
      summary: `Blocked takeover attempt by ${userEmail} on already-claimed admission ${admissionNo}.`,
    });
    return {
      status: "already_claimed",
      message: `Admission number ${admissionNo} has already been claimed and locked to another Gmail account.`,
    };
  }

  const expectedGmail =
    typeof data.expectedGmail === "string" ? data.expectedGmail : "";
  const evaluation = evaluateGmailAdmissionMatch({
    email: userEmail,
    admissionNo,
    expectedGmail,
  });

  if (evaluation.autoClaimEligible) {
    try {
      await updateDoc(studentRef, {
        claimedUid: user.uid,
        accountClaimed: true,
        claimStatus: "claimed",
        accountActivated: true,
        email: userEmail,
        claimedAt: new Date().toISOString(),
        pendingClaimUid: null,
        pendingClaimEmail: null,
      });
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      return {
        status: "error",
        message:
          code === "permission-denied"
            ? "Could not complete claim verification. Confirm your email verification link was clicked, sign out and back in once, or verify your Gmail matches the Registrar record."
            : "Failed to save admission claim. Please try again.",
      };
    }

    try {
      sessionStorage.removeItem("kvtc_pending_claim_adm");
    } catch {
      // ignore storage errors
    }

    await writeStudentClaimAudit({
      user,
      actionType: "STUDENT_CLAIM_VERIFIED",
      targetCollection: "students",
      targetDocId: parsed.docId,
      admissionNo,
      centerId,
      summary: `Verified Gmail (${userEmail}) automatically claimed pre-registered admission ${admissionNo}.`,
    });

    return {
      status: "claimed",
      docId: parsed.docId,
      admissionNo,
      studentName: fullName,
    };
  }

  // Mismatched / ambiguous Gmail -> Place in pending_verification without setting claimedUid
  const nowIso = new Date().toISOString();
  await setDoc(doc(db, "admission_claims", user.uid), {
    uid: user.uid,
    email: userEmail,
    admissionNo,
    admissionDocId: parsed.docId,
    centerId,
    fullName,
    claimStatus: "pending_verification",
    mismatchReason: evaluation.reason,
    submittedAt: nowIso,
  });

  if (data.claimStatus === "unclaimed") {
    await updateDoc(studentRef, {
      claimStatus: "pending_verification",
      pendingClaimUid: user.uid,
      pendingClaimEmail: userEmail,
      pendingClaimAt: nowIso,
    }).catch(() => {
      // If another pending request is already recorded, keep admission_claims entry
    });
  }

  await writeStudentClaimAudit({
    user,
    actionType: "STUDENT_CLAIM_PENDING",
    targetCollection: "admission_claims",
    targetDocId: user.uid,
    admissionNo,
    centerId,
    summary: `Placed claim for ${admissionNo} by ${userEmail} into pending_verification: ${evaluation.reason}`,
  });

  return {
    status: "pending_verification",
    docId: parsed.docId,
    admissionNo,
    reason: evaluation.reason,
  };
}
