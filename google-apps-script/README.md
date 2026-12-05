# Google Sheets enrollment backend (Apps Script Web App)

The enroll form does **not** talk to Google APIs directly. It POSTs the row to
a small Apps Script Web App, which appends it to the teacher's spreadsheet and
saves the payment screenshot in Google Drive.

Why: nothing secret lives in this repo (no service-account key, no GCP
project), the teacher keeps owning his sheet, and a bare Sheets API key could
not store the screenshot anywhere.

```
browser  ──multipart──▶  /api/enroll  ──JSON+base64──▶  Apps Script Web App
(EnrollForm)             (Next.js route)                 (Code.gs, runs as
                                                          the sheet owner)
                                                              │
                                                    ▼                    ▼
                                          Spreadsheet row        Drive file
```

## One-time setup (≈5 minutes)

1. **Make the sheet.** Create a Google Sheet in the account that should own it
   (the teacher's, or a shared account). Name it anything — the script writes
   into the spreadsheet's **first tab** (or the tab named in `SHEET_NAME`) and
   lays the header row down there if the tab is still empty. It never creates
   an extra tab.

2. **Open the script editor from inside that sheet:**
   Extensions → Apps Script.

3. **Paste the script.** Replace the default `Code.gs` contents with this
   folder's `Code.gs`.

4. **Set `SECRET`** in the pasted script to the value of
   `ENROLL_WEBAPP_SECRET` from `.env.local` (they must match exactly).

   Optional: set `DRIVE_FOLDER_ID` to a Drive folder where screenshots should
   land (create the folder first, then copy the ID from its URL). Leave it `''`
   to drop them in the owner's My Drive root.

5. **Deploy:** Deploy → New deployment → **Select type: Web app**.
   - Description: anything, e.g. `enrollments`
   - **Execute as: Me** (so rows land in this sheet and files in this Drive)
   - **Who has access: Anyone** — this is what lets the site POST to it; the
     `secret` field is what actually guards it.
   - Click Deploy, authorize the scopes (Sheets + Drive), then copy the
     **Web app URL** (ends in `/exec`).

6. **Put that URL in `.env.local`:**
   ```
   ENROLL_WEBAPP_URL="https://script.google.com/macros/s/XXXXXXXX/exec"
   ```
   Restart the dev/server process so it picks up the new env.

## The "Ask Us" questions (same deployment)

The FAQ panel's card posts to `/api/ask`, which hits **the same Web App URL with
the same secret** — the payload carries `action: "question"` and the script
routes it to its own tab:

| Tab         | Written by            | Columns                                                    |
|-------------|-----------------------|------------------------------------------------------------|
| first tab   | `/api/enroll`         | Timestamp, Full Name, Profession, Phone, Address, …        |
| `Questions` | `/api/ask` (the card) | Timestamp, Name, Phone, Question, Status (`new`)           |

The `Questions` tab is created with its header row the first time a question
arrives; nothing in the enrollment tab changes. Rename the tab and the script's
`QUESTION_SHEET_NAME` together if you want a different name.

**Updating a deployment that is already live:** open the sheet → Extensions →
Apps Script, replace `Code.gs` with the version in this folder, then
**Deploy → Manage deployments → (the edit pencil) → Version: New version →
Deploy**. The `/exec` URL stays the same, so `.env.local` needs no change. (A
"New deployment" instead of a new *version* would give you a different URL.)

## Verify

Open the `/exec` URL in a browser. You should see:

```json
{"ok":true,"service":"school-of-mastery-enrollments"}
```

With `?token=<ENROLL_WEBAPP_SECRET>` it also reports where the rows are going —
the spreadsheet, the tab, how many rows, every tab in the file, and how many
questions have arrived:

```json
{"ok":true,"spreadsheet":"…","tabWrittenTo":"Sheet1","dataRows":37,
 "questionTab":"Questions","questionRows":4,"allTabs":["Sheet1 (37 rows)","Questions (4 rows)"]}
```

Then submit the form on the site: a new row appears in the first tab of the
spreadsheet, and (if a screenshot was attached) a file appears in Drive with its link in the
`Screenshot` column. Submitting the same transaction ID again returns the
"already submitted" message and adds no row.

## Columns

`Timestamp | Full Name | Profession | Phone | Address | Payment Method |
Transaction ID | Status | Screenshot | Screenshot ID | ID Check`

The last two come from the browser's own OCR pass over the payment screenshot
(`lib/ocr.ts`): `Screenshot ID` is the ID it read, `ID Check` is
`Verified` / `Match (OCR)` / `Mismatch` / `ID not readable` / `No screenshot` /
`Not checked`. Treat it as a hint — it is produced on the student's device, so
it can be wrong, and the form always accepts the submission.

`ensureHeaders_()` tops the header row up on the next submission when a new
column is added, so an existing sheet does not need to be edited by hand.

## Troubleshooting

**A submission seems to have vanished.** The rows go into the spreadsheet's
first tab (or the tab named in `SHEET_NAME` at the top of `Code.gs`) — check
the tab strip at the bottom of the spreadsheet first. Note that changing
`SHEET_NAME` moves future rows only: the duplicate check reads the tab it
writes to, so IDs recorded in the old tab are no longer remembered.

To see exactly where rows are going, open:

```
<web-app-url>?token=<the SECRET value>
```

It answers with the spreadsheet's name and URL, the tab it writes to, the number
of data rows, and every tab in the file with its row count. Without the token the
deployment only reports that it is alive — it is reachable by anyone who has the
URL, so it does not reveal the spreadsheet otherwise.

## Notes

- **Editing the code later:** after any change, Deploy → Manage deployments →
  edit → **Version: New version**. Editing alone does not update the live URL.
- **Column order** lives in `HEADERS` in `Code.gs`; `TRANSACTION_COLUMN` must
  stay pointing at the `Transaction ID` column (used for the duplicate check).
- **Screenshots are private** by default. To let other people with the sheet
  open them, uncomment the `setSharing(...)` line in `saveScreenshot_`.
- **Access is "Anyone", so keep `SECRET` long and random.** Rotate it by
  changing it in both the script and `.env.local`.
- The in-app rate limit (5 submissions / 10 min / IP) still applies on top of
  the duplicate check.
