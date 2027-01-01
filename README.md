# LeakLens: find where your money leaks

## Run
VS Code: File > Open Folder > `leaklens`, then press F5 (needs the Python extension and Flask installed once:
`python -m pip install -r requirements.txt`). Stop with Shift+F5.

Install Python 3.10+. Windows: double-click `run_windows.bat`. Mac/Linux: `sh run_mac_linux.sh`.
Open http://127.0.0.1:5000. The first run needs internet to install Flask.
JavaScript tests (optional, needs Node.js): `node --test tests/engine.test.js`
Tests: `pip install pytest` then `python -m pytest tests`.

## Explain it in 30 seconds
"Small repeating payments and bank charges are easy to miss. LeakLens finds them in your statement and shows
the yearly cost. The statement is analysed inside your browser and is never uploaded."

## How it works
| File | Job |
|---|---|
| static/reader.js | Checks the file and reads CSV/Excel in the browser |
| static/models.js | AI: TF-IDF + Logistic Regression (categories, questions), Isolation Forest (odd payments) |
| static/analyzer.js | Rules: repeating payments, price rises, charges, double payments, questions |
| static/app.js | Pages, dashboard, subscriptions, savings and Clear All Data |
| static/ui.js | Icons, charts, tooltips and number animation (no chart library) |
| static/theme.js | Light, Dark and System appearance |
| templates/index.html, static/style.css | Layout and design |
| static/words.js, sample.js | Made by `python data/make_js.py` from the training list and sample |
| static/vendor/fflate.js | Third-party unzip library 0.8.4 (MIT), needed to open .xlsx |
| app.py | Flask: serves the page with security headers. Accepts no files |
| ai_coach.py | Optional Gemini tips from numbers only |

## Privacy design
- No database, cookies, analytics or error reporting. Statement data stays in the tab's memory.
  The only thing saved in browser storage is the Light/Dark/System choice.
- Content-Security-Policy `connect-src 'none'`: the browser blocks the page from sending data.
  With Gemini switched on it becomes `'self'`, so the page may contact only this server.
- File type, size (2 MB), unzipped size (20 MB) and row count (20,000) are limited.
- Numbers of 9 or more digits are hidden as XXXX1234.
- Text from the file is only ever shown as text, never run as code.

## Not yet verified (needs outside testing)
- No independent security review or penetration test has been done.
- The Excel reader and CSV reader are our own code. They need fuzz testing with many real and hostile files.
- Tested in Chromium only, not Firefox, Safari or a real phone.
- The real Gemini service was not called in testing.
- Putting it online needs HTTPS, a production server (not `python app.py`), `ALLOWED_HOSTS` set to your
  domain, a check of the host's logs, and rate limits on /api/coach.
- The server you load the page from is trusted: whoever can change its files can change the protections.
- A content policy does not stop every channel (for example, a changed script could navigate to another site).
- Browser extensions, malware and screen sharing can still see your data.
- Scan your machine's Python packages with `pip-audit`, and watch fflate for new versions.
- If it is offered to the public, get advice on India's Digital Personal Data Protection Act.

## Subscription status rules (suggestions; the user can change them)
- Uncertain: no payment for 1.5 cycles, or it may not be a subscription.
- Essential: rent and EMI, bills, investments.
- Possibly forgotten: a subscription whose price rose, or under Rs 250 a month.
- Active: everything else.

## Limits
- There are no user accounts, so there is no profile page.
- CSV and .xlsx only. Results are estimates from patterns.
- The question box handles spending, counts, biggest payment, top categories and charges. It is not a chatbot.
- Category fixes and past scans are forgotten when the tab is closed. This is on purpose.
- The AI learns from a short hand-written list in data/make_training.py.

## Optional Gemini tips
Set `GEMINI_API_KEY` before starting. Never put the key in code.

## Also included
- PDF statements with selectable text (up to 10 MB, 100 pages). Password locked PDFs are supported.
  Layouts differ between banks, so compare entries and totals. Scanned PDFs cannot be read.
- Report download (CSV) or print to PDF, and calendar reminders (.ics).
- Hindi, Marathi and Gujarati for main labels and help. Detailed result sentences are still in English.
- Third-party library: PDF.js (Apache 2.0) in static/vendor.
