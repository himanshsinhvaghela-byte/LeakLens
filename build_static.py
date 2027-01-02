"""Makes a copy of LeakLens that needs no server, in the folder site/.

Run:  python build_static.py
The optional Gemini tips need a server, so they are left out of this copy.
"""
import os
import shutil
from pathlib import Path

os.environ.pop("GEMINI_API_KEY", None)  # a static copy can never hold a key

from app import app  # noqa: E402

root = Path(__file__).parent
site = root / "site"

app.config["TRUSTED_HOSTS"] = None  # only used here, while building
response = app.test_client().get("/")
assert response.status_code == 200, response.status_code

# The server normally sends these rules as a header. The page carries them itself here.
rules = response.headers["Content-Security-Policy"].replace("; frame-ancestors 'none'", "")
page = response.get_data(as_text=True)
assert "<head>" in page
page = page.replace("<head>", '<head>\n<meta http-equiv="Content-Security-Policy" content="' + rules + '">\n'
                    '<meta name="referrer" content="no-referrer">', 1)

shutil.rmtree(site, ignore_errors=True)
shutil.copytree(root / "static", site / "static")
(site / "index.html").write_text(page, encoding="utf-8")
print("Built", site)
