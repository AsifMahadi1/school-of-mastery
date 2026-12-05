import { ID_CHECK_LABELS, type IdCheckVerdict } from "@/lib/ocr";
import type { EnrollmentInput } from "@/lib/enrollment";
import type { QuestionInput } from "@/lib/question";

/**
 * Google Sheets backend for the enrollment form.
 *
 * Rows are written by a small Apps Script Web App bound to the teacher's
 * spreadsheet (see `google-apps-script/Code.gs`). That route was chosen over
 * the Sheets API directly because:
 *
 *   - nothing secret lives in this repo (no service-account key, no GCP project)
 *   - the same script can drop the payment screenshot into Drive and put its
 *     link in the row — the one thing a bare Sheets API cannot do by itself
 *   - the spreadsheet stays usable by hand: the teacher can add columns/notes,
 *     and a manual edit never breaks the form.
 *
 * The script answers with JSON: `{ ok: true }` or
 * `{ ok: false, duplicate?: boolean, error: string }`.
 *
 * Each row also carries the advisory screenshot/transaction-ID check from the
 * browser ("Screenshot ID" + "ID Check" columns) — see lib/ocr.ts.
 *
 * The screenshot is sent as base64 inside the same JSON body (Apps Script
 * cannot parse multipart/form-data). MAX_SCREENSHOT_BYTES in lib/screenshot.ts
 * caps it, so the body stays a few MB at most.
 */

const webAppUrl = process.env.ENROLL_WEBAPP_URL;
const webAppSecret = process.env.ENROLL_WEBAPP_SECRET ?? "";

/** The Apps Script cold start + Drive write can take a few seconds. */
const REQUEST_TIMEOUT_MS = 20_000;

export type ScreenshotPayload = {
  fileName: string;
  contentType: string;
  /** Raw base64, without the `data:` prefix. */
  base64: string;
};

/**
 * The advisory result of the in-browser transaction-ID check. The student's
 * browser reports it, so it is a hint for the teacher, never a gate.
 */
export type ScreenshotCheck = {
  verdict: IdCheckVerdict;
  detectedId: string;
};

export type SubmitEnrollmentResult =
  | { ok: true }
  | { ok: false; duplicate: boolean; error: string };

/**
 * Appends one enrollment row through the Web App.
 *
 * Throws when the endpoint is unreachable or answers with something that is
 * not the expected JSON — the caller logs it and shows a generic error. A
 * `{ ok: false }` answer (duplicate transaction ID, rejected secret, …) is
 * returned, not thrown, so the route can map it to the right status code.
 */
/**
 * One POST to the Web App, with both forms sharing the same error contract.
 *
 * The enrollment form and the "Ask Us" question form hit the SAME deployment
 * (one URL, one secret); the payload carries an `action` for the question form,
 * which the script routes to its own tab. Throws when the endpoint is
 * unreachable or answers with something that is not the expected JSON — the
 * caller logs it and shows a generic error. A `{ ok: false }` answer (rejected
 * secret, duplicate transaction ID, missing field, …) is returned, not thrown,
 * so the route can map it to the right status code.
 */
async function postToWebApp(payload: Record<string, unknown>): Promise<SubmitEnrollmentResult> {
  if (!webAppUrl) {
    throw new Error(
      "ENROLL_WEBAPP_URL is not set — see .env.example and google-apps-script/README.md.",
    );
  }

  const response = await fetch(webAppUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ secret: webAppSecret, ...payload }),
    redirect: "follow",
    cache: "no-store",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new Error(`Backend endpoint returned HTTP ${response.status}.`);
  }

  const text = await response.text();
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    // A misconfigured deployment (access not "Anyone", script error page, …)
    // answers with HTML instead of JSON.
    throw new Error(`Backend endpoint did not return JSON: ${text.slice(0, 200)}`);
  }

  if (!data || typeof data !== "object") {
    throw new Error("Backend endpoint returned an unexpected payload.");
  }

  const body = data as { ok?: unknown; duplicate?: unknown; error?: unknown };
  if (body.ok === true) {
    return { ok: true };
  }

  return {
    ok: false,
    duplicate: body.duplicate === true,
    error: typeof body.error === "string" && body.error ? body.error : "Unknown error",
  };
}

/** Appends one enrollment row through the Web App. */
export async function submitEnrollment(
  record: EnrollmentInput,
  screenshot: ScreenshotPayload | null,
  check: ScreenshotCheck,
): Promise<SubmitEnrollmentResult> {
  return postToWebApp({
    ...record,
    screenshot,
    screenshotReadId: check.detectedId,
    screenshotCheck: ID_CHECK_LABELS[check.verdict],
  });
}

/** Appends one "Ask Us" question row through the same Web App. */
export async function submitQuestion(record: QuestionInput): Promise<SubmitEnrollmentResult> {
  return postToWebApp({ action: "question", ...record });
}
