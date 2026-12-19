/**
 * Kangaru VTC Admin Portal — Staff Custom Claims Provisioning & Revocation Utility
 *
 * Usage (Node.js with Firebase Admin credentials via GOOGLE_APPLICATION_CREDENTIALS):
 *   npx tsx scripts/setStaffClaims.ts \
 *     --uid=FIREBASE_UID \
 *     --department=finance \
 *     --centerId=main_tvet \
 *     --pfNumber=PF-KVTC-0205 \
 *     --title="Senior Bursar / Finance Admin" \
 *     --actorUid=PRINCIPAL_UID \
 *     --actorEmail=principal@kangaruvtc.ac.ke
 *
 * To revoke staff privileges immediately:
 *   npx tsx scripts/setStaffClaims.ts --uid=FIREBASE_UID --revoke
 */

import { initializeApp, applicationDefault, getApps } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { FieldValue, getFirestore } from "firebase-admin/firestore";

type ValidDepartment = "super_admin" | "academics" | "finance" | "welfare";

const VALID_DEPARTMENTS: readonly ValidDepartment[] = [
  "super_admin",
  "academics",
  "finance",
  "welfare",
];

const VALID_CENTER_PREFIXES = ["all", "main_tvet", "cec_"];

function parseArgs(argv: string[]): Record<string, string | boolean> {
  const args: Record<string, string | boolean> = {};
  for (const raw of argv) {
    if (!raw.startsWith("--")) continue;
    const eq = raw.indexOf("=");
    if (eq === -1) {
      args[raw.slice(2)] = true;
    } else {
      args[raw.slice(2, eq)] = raw.slice(eq + 1);
    }
  }
  return args;
}

function isValidCenterId(centerId: string, department: ValidDepartment): boolean {
  if (!centerId || centerId.length > 64) return false;
  if (department !== "super_admin" && centerId === "all") {
    return false;
  }
  return VALID_CENTER_PREFIXES.some((p) =>
    p.endsWith("_") ? centerId.startsWith(p) : centerId === p
  );
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const uid = typeof args.uid === "string" ? args.uid.trim() : "";
  const revoke = args.revoke === true;

  if (!uid) {
    throw new Error("Missing required --uid=<FIREBASE_AUTH_UID> argument.");
  }

  if (getApps().length === 0) {
    initializeApp({
      credential: applicationDefault(),
    });
  }

  const adminAuth = getAuth();
  const db = getFirestore();
  const targetUser = await adminAuth.getUser(uid);

  const actorUid =
    typeof args.actorUid === "string" ? args.actorUid.trim() : "admin-cli";
  const actorEmail =
    typeof args.actorEmail === "string"
      ? args.actorEmail.trim()
      : "principal@kangaruvtc.ac.ke";

  if (revoke) {
    await adminAuth.setCustomUserClaims(uid, {});
    // Revoke refresh tokens so client access drops promptly
    await adminAuth.revokeRefreshTokens(uid);

    const claimsUpdatedAt = new Date().toISOString();
    await db
      .collection("users")
      .doc(uid)
      .set(
        {
          uid,
          email: targetUser.email || "",
          department: null,
          centerId: null,
          revoked: true,
          claimsUpdatedAt,
        },
        { merge: true }
      );

    await db.collection("audit_logs").add({
      actionType: "CLAIMS_UPDATE",
      targetCollection: "users",
      targetDocId: uid,
      centerId: "all",
      department: "super_admin",
      summary: `Revoked Firebase Auth staff custom claims & refresh tokens for ${targetUser.email || uid}`,
      performedByUid: actorUid,
      performedByName: "Staff Claims CLI",
      performedByEmail: actorEmail,
      performedAt: claimsUpdatedAt,
      createdAt: FieldValue.serverTimestamp(),
      beforeSnapshot: JSON.stringify(targetUser.customClaims || {}),
      afterSnapshot: JSON.stringify({}),
    });

    console.log(`Revoked staff claims and refresh tokens for UID ${uid}.`);
    return;
  }

  const departmentRaw =
    typeof args.department === "string" ? args.department.trim() : "";
  const centerId =
    typeof args.centerId === "string" ? args.centerId.trim() : "";
  const pfNumber =
    typeof args.pfNumber === "string"
      ? args.pfNumber.trim().slice(0, 32)
      : `PF-${uid.slice(0, 6).toUpperCase()}`;
  const title =
    typeof args.title === "string"
      ? args.title.trim().slice(0, 64)
      : "Institutional Staff";

  if (!VALID_DEPARTMENTS.includes(departmentRaw as ValidDepartment)) {
    throw new Error(
      `Invalid --department="${departmentRaw}". Must be one of: ${VALID_DEPARTMENTS.join(", ")}`
    );
  }
  const department = departmentRaw as ValidDepartment;

  if (!isValidCenterId(centerId, department)) {
    throw new Error(
      `Invalid --centerId="${centerId}" for department "${department}". Use "main_tvet", "cec_<branch>", or "all" (super_admin only).`
    );
  }

  const claimsPayload = {
    department,
    centerId,
    pfNumber,
    title,
  };

  // Enforce Firebase Auth strict 1,000-byte Custom Claims ceiling
  const payloadBytes = Buffer.byteLength(JSON.stringify(claimsPayload), "utf8");
  if (payloadBytes >= 1000) {
    throw new Error(
      `Custom claims payload is ${payloadBytes} bytes; must remain strictly under 1000 bytes.`
    );
  }

  await adminAuth.setCustomUserClaims(uid, claimsPayload);
  await adminAuth.revokeRefreshTokens(uid);

  const claimsUpdatedAt = new Date().toISOString();
  await db
    .collection("users")
    .doc(uid)
    .set(
      {
        uid,
        email: targetUser.email || "",
        name: targetUser.displayName || targetUser.email || "KVTC Staff",
        pfNumber,
        title,
        department,
        centerId,
        revoked: false,
        claimsUpdatedAt,
      },
      { merge: true }
    );

  await db.collection("audit_logs").add({
    actionType: "CLAIMS_UPDATE",
    targetCollection: "users",
    targetDocId: uid,
    centerId,
    department: "super_admin",
    summary: `Assigned verified claims (${department} @ ${centerId}) to ${targetUser.email || uid} (${payloadBytes} bytes)`,
    performedByUid: actorUid,
    performedByName: "Staff Claims CLI",
    performedByEmail: actorEmail,
    performedAt: claimsUpdatedAt,
    createdAt: FieldValue.serverTimestamp(),
    beforeSnapshot: JSON.stringify(targetUser.customClaims || {}),
    afterSnapshot: JSON.stringify(claimsPayload),
  });

  console.log(
    `Updated claims for ${uid} (${payloadBytes} bytes):`,
    claimsPayload
  );
}

main().catch((err) => {
  console.error("Failed to update staff claims:", err);
  process.exit(1);
});
