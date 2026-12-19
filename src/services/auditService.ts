import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "../config/firebase";
import { AuditLogActionType, AuditLogRecord, StaffUser } from "../types/portal";

export interface LogAdminActionInput {
  staff: StaffUser;
  isLiveAuth: boolean;
  actionType: AuditLogActionType;
  targetCollection: string;
  targetDocId: string;
  admissionNo?: string;
  centerId: string;
  summary: string;
  beforeSnapshot?: unknown;
  afterSnapshot?: unknown;
}

function serializeSnapshot(value: unknown): string | undefined {
  if (value === undefined) return undefined;
  try {
    const raw = typeof value === "string" ? value : JSON.stringify(value);
    return raw.slice(0, 900);
  } catch {
    return undefined;
  }
}

/**
 * Central immutable audit trail helper.
 * Returns an AuditLogRecord for immediate UI sync and writes to Firestore `audit_logs`
 * with serverTimestamp() whenever an authenticated Firebase Auth session is active.
 */
export async function logAdminAction(
  input: LogAdminActionInput
): Promise<AuditLogRecord> {
  const performedAt = new Date().toISOString();
  const id = `aud-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;

  const beforeStr = serializeSnapshot(input.beforeSnapshot);
  const afterStr = serializeSnapshot(input.afterSnapshot);

  const localRecord: AuditLogRecord = {
    id,
    actionType: input.actionType,
    targetCollection: input.targetCollection,
    targetDocId: input.targetDocId,
    admissionNo: input.admissionNo,
    centerId: input.centerId,
    department: input.staff.department,
    summary: input.summary,
    performedByUid: input.staff.uid,
    performedByName: input.staff.name,
    performedByEmail: input.staff.email,
    performedAt,
    ...(beforeStr ? { beforeSnapshot: beforeStr } : {}),
    ...(afterStr ? { afterSnapshot: afterStr } : {}),
  };

  if (input.isLiveAuth) {
    try {
      const firestorePayload: Record<string, unknown> = {
        actionType: localRecord.actionType,
        targetCollection: localRecord.targetCollection,
        targetDocId: localRecord.targetDocId,
        centerId: localRecord.centerId,
        department: localRecord.department,
        summary: localRecord.summary,
        performedByUid: localRecord.performedByUid,
        performedByName: localRecord.performedByName,
        performedByEmail: localRecord.performedByEmail,
        performedAt: localRecord.performedAt,
        createdAt: serverTimestamp(),
      };
      if (localRecord.admissionNo) {
        firestorePayload.admissionNo = localRecord.admissionNo;
      }
      if (localRecord.beforeSnapshot) {
        firestorePayload.beforeSnapshot = localRecord.beforeSnapshot;
      }
      if (localRecord.afterSnapshot) {
        firestorePayload.afterSnapshot = localRecord.afterSnapshot;
      }

      const ref = await addDoc(collection(db, "audit_logs"), firestorePayload);
      return { ...localRecord, id: ref.id };
    } catch (err) {
      console.error("Failed to persist audit log entry:", err);
    }
  }

  return localRecord;
}

function escapeCsvField(value: string | undefined): string {
  const s = String(value ?? "");
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function exportAuditLogsCsv(logs: AuditLogRecord[]): string {
  const header = [
    "Audit ID",
    "Timestamp (UTC)",
    "Action Type",
    "Department",
    "Center ID",
    "Admission No",
    "Target Collection",
    "Target Doc ID",
    "Summary",
    "Performed By Name",
    "Performed By Email",
    "Performed By UID",
  ];
  const rows = logs.map((l) =>
    [
      l.id,
      l.performedAt,
      l.actionType,
      l.department,
      l.centerId,
      l.admissionNo || "",
      l.targetCollection,
      l.targetDocId,
      l.summary,
      l.performedByName,
      l.performedByEmail,
      l.performedByUid,
    ]
      .map(escapeCsvField)
      .join(",")
  );
  return [header.join(","), ...rows].join("\n");
}
