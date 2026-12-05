/**
 * Reads the transaction ID off a payment screenshot, in the browser.
 *
 * Runs Tesseract compiled to WebAssembly (tesseract.js). Deliberately
 * client-side: the site is deployed to Vercel, where a serverless function has
 * no `tesseract` binary and no image toolchain, so a server-side OCR pass is not
 * an option there. Doing it in the browser also means the student gets instant
 * feedback and the image is only uploaded for the teacher to review.
 *
 * The consequence is that the verdict travels back from the student's browser,
 * so it is a convenience signal for the teacher, not a security control — the
 * API route treats it as advisory and the form always submits.
 *
 * tesseract.js is imported lazily so it lands in its own chunk and is only
 * downloaded (core + English model, a few MB) once a screenshot is chosen.
 */

import { checkTransactionId, type IdCheckResult } from "@/lib/ocr";

/** Give up after this long and report "not-checked" — never block the form. */
const OCR_TIMEOUT_MS = 30_000;

type OcrWorker = Awaited<ReturnType<typeof import("tesseract.js")["createWorker"]>>;

let workerPromise: Promise<OcrWorker> | null = null;

async function getWorker(): Promise<OcrWorker> {
  if (!workerPromise) {
    workerPromise = import("tesseract.js")
      .then((Tesseract) => Tesseract.createWorker("eng"))
      .catch((error) => {
        workerPromise = null; // let the next attempt start a fresh worker
        throw error;
      });
  }
  return workerPromise;
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_resolve, reject) => window.setTimeout(() => reject(new Error("OCR timed out")), ms)),
  ]);
}

/**
 * Recognises the text on `image` and returns it as a single string.
 *
 * Returns "" instead of throwing when OCR is unavailable or slow, so a failed
 * check degrades to "Not checked" in the sheet rather than breaking enrollment.
 */
export async function readScreenshotText(image: File): Promise<string> {
  try {
    const worker = await withTimeout(getWorker(), OCR_TIMEOUT_MS);
    const { data } = await withTimeout(worker.recognize(image), OCR_TIMEOUT_MS);
    return data.text ?? "";
  } catch (error) {
    console.error("[enroll] screenshot OCR failed:", error);
    return "";
  }
}

/**
 * Convenience wrapper: recognises the image and compares it with the typed ID in
 * one call. The form prefers readScreenshotText() so the comparison can be
 * recomputed while the student is still typing.
 */
export async function readTransactionId(image: File, typedId: string): Promise<IdCheckResult> {
  return checkTransactionId(typedId, await readScreenshotText(image));
}
