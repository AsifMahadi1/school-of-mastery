/**
 * Google Apps Script Web App — "The School of Mastery" enrollment endpoint.
 *
 * This file is NOT part of the Next.js app. It is deployed inside the teacher's
 * spreadsheet and is what actually appends each enrollment row (and saves the
 * payment screenshot to Drive). Setup + deployment steps: see README.md in this
 * folder.
 *
 * Two routes share this one deployment (same URL, same secret):
 *
 *   enrollment — app/api/enroll/route.ts (POST, JSON body):
 *     request  { secret, fullName, profession, phone, address, paymentMethod,
 *                transactionId, screenshot: { fileName, contentType,
 *                base64 } | null }
 *     response { ok: true }
 *            | { ok: false, duplicate?: true, error: string }
 *
 *   question   — app/api/ask/route.ts (the FAQ card's "Ask Us" form):
 *     request  { secret, action: 'question', name, phone, question }
 *     response { ok: true } | { ok: false, error: string }
 *   Questions land in their own tab (QUESTION_SHEET_NAME) so they never mix
 *   with the enrollment rows; the tab + header row are made on first use.
 */

// --- Settings (edit these) ----------------------------------------------

// Must match ENROLL_WEBAPP_SECRET in the app's environment. Change it to your
// own random string before deploying.
var SECRET = 'CHANGE_ME';

// Tab the rows go into. '' = the spreadsheet's FIRST tab — the one the sheet
// already has. No extra tab is created. Set a name only if you want the rows
// kept in their own tab (it is created on first use if it does not exist yet).
var SHEET_NAME = '';

// Leave '' when the script is BOUND to the spreadsheet (Extensions > Apps
// Script from inside the sheet). Set it to the spreadsheet ID when the script
// is standalone (ID = the long string in the sheet's URL).
var SPREADSHEET_ID = '';

// '' = the script owner's My Drive root. Set a folder ID to keep screenshots
// together. The account running this script owns the files, so it can always
// open them.
var DRIVE_FOLDER_ID = '';

var HEADERS = [
  'Timestamp',
  'Full Name',
  'Profession',
  'Phone',
  'Address',
  'Payment Method',
  'Transaction ID',
  'Status',
  'Screenshot',
  'Screenshot ID',
  'ID Check',
];

// 1-based column index of 'Transaction ID' in HEADERS — used for the duplicate
// check.
var TRANSACTION_COLUMN = 7;

// --- "Ask Us" questions ---------------------------------------------------
// The FAQ card's form. Questions go into their own tab so the teacher can read
// them without scrolling past hundreds of enrollment rows. The tab and its
// header row are created on the first question.
var QUESTION_SHEET_NAME = 'Questions';

var QUESTION_HEADERS = ['Timestamp', 'Name', 'Phone', 'Question', 'Status'];

// --- Web App entry point -------------------------------------------------

function doPost(e) {
  var out;
  try {
    var raw = (e && e.postData && e.postData.contents) || '{}';
    out = handle_(JSON.parse(raw));
  } catch (err) {
    out = { ok: false, error: 'Bad request: ' + (err && err.message ? err.message : err) };
  }
  return json_(out);
}

/**
 * A plain GET confirms the deployment is live:
 *   {"ok":true,"service":"school-of-mastery-enrollments"}
 *
 * `?token=<SECRET>` also reports WHERE the rows are going — which spreadsheet,
 * which tab, how many rows, and every tab in the file. That is the first thing
 * to check when a submission seems to have vanished. The token is required
 * because the deployment answers anyone who has the URL.
 */
function doGet(e) {
  var token = e && e.parameter ? e.parameter.token : '';
  if (!SECRET || token !== SECRET) {
    return json_({ ok: true, service: 'school-of-mastery-enrollments' });
  }

  try {
    var spreadsheet = getSpreadsheet_();
    var sheet = getSheet_();
    return json_({
      ok: true,
      spreadsheet: spreadsheet.getName(),
      spreadsheetUrl: spreadsheet.getUrl(),
      tabWrittenTo: sheet.getName(),
      dataRows: Math.max(0, sheet.getLastRow() - 1),
      questionTab: QUESTION_SHEET_NAME,
      questionRows: (function () {
        var q = spreadsheet.getSheetByName(QUESTION_SHEET_NAME);
        return q ? Math.max(0, q.getLastRow() - 1) : 0;
      })(),
      allTabs: spreadsheet.getSheets().map(function (tab) {
        return tab.getName() + ' (' + Math.max(0, tab.getLastRow() - 1) + ' rows)';
      }),
    });
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

function json_(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}

function handle_(body) {
  if (SECRET && body.secret !== SECRET) {
    return { ok: false, error: 'Unauthorized' };
  }

  if (String(body.action || '') === 'question') {
    return handleQuestion_(body);
  }

  var transactionId = String(body.transactionId || '').trim();
  if (!transactionId) {
    return { ok: false, error: 'Missing transactionId' };
  }

  // Two people submitting at the same moment must not both pass the duplicate
  // check, so the read-check-append runs inside a script lock.
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var sheet = getSheet_();
    if (findRow_(sheet, transactionId) !== -1) {
      return { ok: false, duplicate: true, error: 'Duplicate transaction ID' };
    }

    var screenshotUrl = '';
    if (body.screenshot && body.screenshot.base64) {
      screenshotUrl = saveScreenshot_(body.screenshot, transactionId);
    }

    sheet.appendRow([
      new Date(),
      str_(body.fullName),
      str_(body.profession),
      str_(body.phone),
      str_(body.address),
      str_(body.paymentMethod),
      str_(transactionId),
      'pending',
      screenshotUrl,
      str_(body.screenshotReadId),
      str_(body.screenshotCheck) || 'Not checked',
    ]);

    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

/**
 * One "Ask Us" question -> one row in the Questions tab.
 *
 * No duplicate check: the same person may legitimately ask several questions.
 * All three fields are required (the site validates them too, but the endpoint
 * answers anyone who has the URL, so it checks again here).
 */
function handleQuestion_(body) {
  var name = String(body.name || '').trim();
  var phone = String(body.phone || '').trim();
  var question = String(body.question || '').trim();
  if (!name || !phone || !question) {
    return { ok: false, error: 'Name, phone and question are all required' };
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var sheet = getQuestionSheet_();
    sheet.appendRow([new Date(), str_(name), str_(phone), str_(question), 'new']);
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

// --- Helpers -------------------------------------------------------------

function getSpreadsheet_() {
  if (SPREADSHEET_ID) {
    return SpreadsheetApp.openById(SPREADSHEET_ID);
  }
  var active = SpreadsheetApp.getActiveSpreadsheet();
  if (!active) {
    throw new Error('Set SPREADSHEET_ID — this script is not bound to a spreadsheet.');
  }
  return active;
}

function getSheet_() {
  var spreadsheet = getSpreadsheet_();
  var sheet = SHEET_NAME ? spreadsheet.getSheetByName(SHEET_NAME) : spreadsheet.getSheets()[0];

  // The configured tab is gone (renamed/deleted) — fall back to the first tab
  // rather than quietly creating a new one.
  if (!sheet) {
    sheet = spreadsheet.getSheets()[0];
  }
  if (!sheet) {
    sheet = spreadsheet.insertSheet(SHEET_NAME || 'Enrollments');
  }
  ensureHeaders_(sheet);
  return sheet;
}

/**
 * The Questions tab, created with its header row on first use.
 *
 * Deliberately its own tab: the enrollment tab's columns are a completely
 * different shape, and mixing them would make both unreadable. The name is
 * configurable above so the teacher can rename it to whatever suits the sheet
 * (rename the tab AND the constant together).
 */
function getQuestionSheet_() {
  var spreadsheet = getSpreadsheet_();
  var sheet = spreadsheet.getSheetByName(QUESTION_SHEET_NAME);
  if (!sheet) {
    sheet = spreadsheet.insertSheet(QUESTION_SHEET_NAME);
  }
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, QUESTION_HEADERS.length).setValues([QUESTION_HEADERS]);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

/**
 * Keeps the header row in step with HEADERS.
 *
 * A spreadsheet that already existed keeps its old header row when the script
 * gains a column, so after adding "Screenshot ID" / "ID Check" the new values
 * would land under blank headers. This tops the row up on the next submission.
 * A sheet whose first cell is not our "Timestamp" (renamed by hand, or a
 * different tab) is deliberately left alone.
 */
function ensureHeaders_(sheet) {
  var width = sheet.getLastColumn();
  var current = width ? sheet.getRange(1, 1, 1, width).getValues()[0] : [];
  var ours = String(current[0] || '').trim() === HEADERS[0];

  if (ours) {
    for (var i = 0; i < HEADERS.length; i++) {
      if (String(current[i] || '').trim() !== HEADERS[i]) {
        sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
        sheet.setFrozenRows(1);
        return;
      }
    }
    // Header row already correct: leave it, and the frozen row, as they are.
  } else if (sheet.getLastRow() === 0) {
    // An empty tab — lay the header row down before the first submission.
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
    sheet.setFrozenRows(1);
  }
}

/** Row number (1-based) of an existing transaction ID, or -1. */
function findRow_(sheet, transactionId) {
  var last = sheet.getLastRow();
  if (last < 2) {
    return -1;
  }
  var values = sheet.getRange(2, TRANSACTION_COLUMN, last - 1, 1).getValues();
  for (var i = 0; i < values.length; i++) {
    if (String(values[i][0]).trim() === transactionId) {
      return i + 2;
    }
  }
  return -1;
}

function saveScreenshot_(shot, transactionId) {
  var bytes = Utilities.base64Decode(shot.base64);
  var name = sanitizeName_(shot.fileName || 'screenshot-' + transactionId);
  var blob = Utilities.newBlob(bytes, shot.contentType || 'application/octet-stream', name);
  var file = DRIVE_FOLDER_ID
    ? DriveApp.getFolderById(DRIVE_FOLDER_ID).createFile(blob)
    : DriveApp.createFile(blob);

  // Payment screenshots are sensitive, so they stay private by default: the
  // sheet owner (the account running this script) can open them anyway.
  // Uncomment the next line if the sheet is shared with someone who also needs
  // to open the images:
  // file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

  return file.getUrl();
}

function str_(value) {
  var text = value === undefined || value === null ? '' : String(value);
  // Everything here comes from a public form, and Sheets evaluates a cell that
  // starts with = + - @ as a formula — so a name typed as "=IMPORTRANGE(...)"
  // would execute. A leading apostrophe forces plain text (Sheets hides it).
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}

function sanitizeName_(name) {
  var cleaned = String(name).replace(/[^\w.\-]+/g, '_').replace(/^_+/, '');
  return cleaned || 'screenshot';
}
