export interface ParsedAdmissionInfo {
  admissionNo: string;
  docId: string;
  departmentCode: string;
  admissionYear: string;
  matchKey: string;
}

/**
 * Supports structured admission formats such as:
 * - DEPT/NUMBER/YEAR (e.g., ICT/109/2025, B144/36000/2025, E222/34231/2025)
 * - INSTITUTION/DEPT/YEAR/NUMBER (e.g., KVTC/ICT/2026/0412, CEC/MNY/2026/018)
 */
const ADMISSION_REGEX = /^[A-Z0-9]{2,8}(?:\/[A-Z0-9]{2,8}){1,3}\/[0-9]{2,6}$/;

export function isValidStructuredAdmissionNo(raw: string): boolean {
  const clean = raw.trim().toUpperCase();
  if (clean.length < 6 || clean.length > 32) return false;
  return ADMISSION_REGEX.test(clean);
}

export function normalizeAdmissionDocId(admissionNo: string): string {
  return admissionNo.trim().toUpperCase().replace(/\//g, "_");
}

export function parseStructuredAdmissionNo(raw: string): ParsedAdmissionInfo {
  const clean = raw.trim().toUpperCase();
  const segments = clean.split("/").filter(Boolean);

  let departmentCode = "GEN";
  let admissionYear = String(new Date().getFullYear());

  if (segments.length >= 3) {
    if (segments[0] === "KVTC" || segments[0] === "CEC") {
      departmentCode = segments[1] || segments[0];
    } else {
      departmentCode = segments[0];
    }

    const yearSeg = segments.find((s) => /^20\d{2}$/.test(s));
    if (yearSeg) {
      admissionYear = yearSeg;
    } else {
      const last = segments[segments.length - 1];
      if (/^\d{4}$/.test(last)) admissionYear = last;
    }
  } else if (segments.length >= 1) {
    departmentCode = segments[0];
  }

  return {
    admissionNo: clean,
    docId: normalizeAdmissionDocId(clean),
    departmentCode,
    admissionYear,
    matchKey: clean.toLowerCase().replace(/[^a-z0-9]/g, ""),
  };
}

export interface GmailClaimEvaluation {
  autoClaimEligible: boolean;
  isGmail: boolean;
  matchesExpected: boolean;
  matchesAdmissionInGmail: boolean;
  reason: string;
}

/**
 * Evaluates whether a signed-in email satisfies the Kangaru VTC admission-letter
 * Gmail convention or matches the Registrar-recorded expectedGmail.
 */
export function evaluateGmailAdmissionMatch(params: {
  email: string;
  admissionNo: string;
  expectedGmail?: string | null;
}): GmailClaimEvaluation {
  const emailLower = (params.email || "").trim().toLowerCase();
  const expectedLower = (params.expectedGmail || "").trim().toLowerCase();
  const [localPart = "", domain = ""] = emailLower.split("@");

  const isGmail = domain === "gmail.com" || domain === "googlemail.com";
  const admKey = params.admissionNo.trim().toLowerCase().replace(/[^a-z0-9]/g, "");
  const cleanLocal = localPart.replace(/[^a-z0-9]/g, "");

  const matchesAdmissionInGmail =
    isGmail && admKey.length >= 6 && cleanLocal.includes(admKey);
  const matchesExpected = expectedLower ? emailLower === expectedLower : true;

  if (!emailLower || !domain) {
    return {
      autoClaimEligible: false,
      isGmail: false,
      matchesExpected: false,
      matchesAdmissionInGmail: false,
      reason: "Signed-in account does not have a valid email address.",
    };
  }

  if (expectedLower) {
    if (matchesExpected && (isGmail || matchesAdmissionInGmail)) {
      return {
        autoClaimEligible: true,
        isGmail,
        matchesExpected: true,
        matchesAdmissionInGmail,
        reason: "Matched Registrar pre-registered Gmail address.",
      };
    }
    return {
      autoClaimEligible: false,
      isGmail,
      matchesExpected: false,
      matchesAdmissionInGmail,
      reason: `Signed-in email (${emailLower}) does not match the Registrar's expected Gmail (${expectedLower}).`,
    };
  }

  if (!isGmail) {
    return {
      autoClaimEligible: false,
      isGmail: false,
      matchesExpected: false,
      matchesAdmissionInGmail: false,
      reason: "Only verified @gmail.com addresses containing your admission number qualify for instant claiming.",
    };
  }

  if (!matchesAdmissionInGmail) {
    return {
      autoClaimEligible: false,
      isGmail: true,
      matchesExpected: false,
      matchesAdmissionInGmail: false,
      reason: `Gmail local part must incorporate your admission number (e.g. ${admKey}@gmail.com or ${params.admissionNo.toLowerCase().replace(/\//g, ".")}@gmail.com).`,
    };
  }

  return {
    autoClaimEligible: true,
    isGmail: true,
    matchesExpected: true,
    matchesAdmissionInGmail: true,
    reason: "Gmail matched admission-number-in-Gmail convention.",
  };
}
