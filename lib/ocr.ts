/**
 * Transaction-ID checking — pure logic, shared by the browser (tesseract.js OCR
 * in lib/screenshot-ocr.ts) and the API route.
 *
 * Why this is not a plain string comparison: OCR is unreliable on a handful of
 * glyph pairs that look alike. Measured on a real bKash screenshot, a perfect
 * `DJQ0K9E5QQ` came back as `DJQOK9E5QQ` — the zero read as the letter O. A
 * naive `===` would have flagged every genuine payment as a mismatch, so the
 * comparison folds confusable characters before falling back to "mismatch".
 *
 * Kept free of browser/server-only imports so it can run in both places and be
 * unit-tested on its own.
 */

/** What the check concluded. Stored verbatim in the sheet's "ID Check" column. */
export const ID_CHECK_VALUES = [
  "verified", // the typed ID is exactly the one on the screenshot
  "match-ocr", // same ID up to OCR-confusable characters (see CONFUSABLE)
  "mismatch", // the screenshot shows a different ID
  "unreadable", // no ID could be read off the image
  "no-screenshot", // no image was attached
  "not-checked", // the browser check did not finish or failed
] as const;

export type IdCheckVerdict = (typeof ID_CHECK_VALUES)[number];

/** Human-readable labels for the sheet (the Apps Script writes these). */
export const ID_CHECK_LABELS: Record<IdCheckVerdict, string> = {
  verified: "Verified",
  "match-ocr": "Match (OCR)",
  mismatch: "Mismatch",
  unreadable: "ID not readable",
  "no-screenshot": "No screenshot",
  "not-checked": "Not checked",
};

export function isIdCheckVerdict(value: unknown): value is IdCheckVerdict {
  return typeof value === "string" && (ID_CHECK_VALUES as readonly string[]).includes(value);
}

/**
 * Characters Tesseract regularly confuses with each other in this kind of
 * screenshot. Folding both sides onto the digit (or the plainer glyph) makes
 * `DJQ0K9E5QQ` and `DJQOK9E5QQ` compare equal.
 *
 * This can in theory accept a wrong ID that differs only by such a pair; that is
 * the deliberate trade-off — an OCR false negative would block a paying student,
 * and every row is reviewed by a human anyway.
 */
const CONFUSABLE: Record<string, string> = {
  S: "5",
  O: "0",
  Q: "0",
  D: "0",
  I: "1",
  L: "1",
  B: "8",
  Z: "2",
  G: "6",
  A: "4",
  T: "7",
};

/** Folds `value` so that OCR-confusable characters compare equal. */
export function foldConfusables(value: string): string {
  return value
    .toUpperCase()
    .replace(/[SOQDILBZGAT]/g, (char) => CONFUSABLE[char] ?? char);
}

/**
 * bKash and Nagad transaction IDs are 10 characters of uppercase letters and
 * digits (`DJQ0K9E5QQ`). The window is widened a little so OCR noise and other
 * layouts still match, and a candidate must contain at least one letter and one
 * digit — that is what keeps 11-digit phone numbers like `01782615940` out.
 */
const ID_MIN_LENGTH = 9;
const ID_MAX_LENGTH = 12;

const TOKEN_PATTERN = new RegExp(`\\b[A-Z0-9]{${ID_MIN_LENGTH},${ID_MAX_LENGTH}}\\b`, "g");
const LABEL_PATTERN = /(?:trx|transaction|txn)\s*id\s*[:\-]?\s*([A-Za-z0-9]{6,20})/gi;

/** A transaction ID: uppercase alphanumerics, with at least one letter. */
function looksLikeId(value: string): boolean {
  return (
    value.length >= 6 &&
    value.length <= 20 &&
    /^[A-Z0-9]+$/.test(value) &&
    /[A-Z]/.test(value) && // a plain number is a phone number or an amount
    /[0-9]/.test(value)
  );
}

export type IdExtraction = {
  /** Tokens that followed a "Trx ID" / "Transaction ID" label — most trustworthy. */
  labelled: string[];
  /** Any other ID-shaped token found on the page. */
  tokens: string[];
};

/** Pulls candidate IDs out of raw OCR text. */
export function extractIdCandidates(text: string): IdExtraction {
  const labelled: string[] = [];
  for (const match of text.matchAll(LABEL_PATTERN)) {
    const candidate = (match[1] ?? "").toUpperCase();
    if (looksLikeId(candidate)) labelled.push(candidate);
  }
  const tokens = (text.toUpperCase().match(TOKEN_PATTERN) ?? []).filter(looksLikeId);
  return { labelled, tokens };
}

export type IdCheckResult = {
  verdict: IdCheckVerdict;
  /** The ID the check matched on ("" when nothing was read). */
  detectedId: string;
};

/**
 * Compares the typed transaction ID with what OCR read off the screenshot.
 *
 * `ocrText` is the raw recognised text; an empty string means the browser check
 * did not run, which reports as "not-checked" rather than "unreadable".
 */
export function checkTransactionId(typedId: string, ocrText: string): IdCheckResult {
  const typed = typedId.trim().toUpperCase();
  if (!typed) {
    // Nothing to compare against yet — the student has not typed the ID.
    return { verdict: "not-checked", detectedId: "" };
  }

  const { labelled, tokens } = extractIdCandidates(ocrText);
  const found = [...labelled, ...tokens];

  if (!found.length) {
    // No text at all means the check never ran; text without an ID means the ID
    // itself was not legible. The teacher reads these two differently.
    return { verdict: ocrText.trim() ? "unreadable" : "not-checked", detectedId: "" };
  }
  if (found.includes(typed)) {
    return { verdict: "verified", detectedId: typed };
  }

  const folded = foldConfusables(typed);
  const close = found.find((candidate) => foldConfusables(candidate) === folded);
  if (close) {
    return { verdict: "match-ocr", detectedId: close };
  }

  return { verdict: "mismatch", detectedId: found[0]! };
}
