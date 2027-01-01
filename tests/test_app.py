"""Server tests:  python -m pytest tests"""
import io
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).parent.parent
sys.path.insert(0, str(ROOT))

import ai_coach
from app import app

GOOD = {"months": 3, "spend_by_category": {"Food": 100.5}, "subscriptions_yearly_total": 1200, "bank_charges": 0}
HEADERS = {"X-LeakLens": "1"}


def test_no_address_accepts_a_file(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    c = app.test_client()
    for path in ("/api/analyse", "/api/ask", "/api/correct", "/api/coach"):
        assert c.post(path, data={"statement": (io.BytesIO(b"a,b"), "s.csv")}).status_code in (404, 413)
    assert [r.rule for r in app.url_map.iter_rules() if "POST" in r.methods] == ["/api/coach"]


def test_browser_rules(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    r = app.test_client().get("/")
    policy = r.headers["Content-Security-Policy"]
    assert "connect-src 'none'" in policy and "form-action 'none'" in policy and "unsafe" not in policy
    assert r.headers["Cache-Control"] == "no-store" and "Set-Cookie" not in r.headers


def test_unknown_host_is_refused():
    assert app.test_client().get("/", headers={"Host": "evil.example"}).status_code == 400


def test_gemini_accepts_numbers_only(monkeypatch):
    sent = {}

    def fake(request, timeout):
        sent["body"] = request.data.decode()
        return io.BytesIO(json.dumps({"candidates": [{"content": {"parts": [{"text": "Tip."}]}}]}).encode())

    monkeypatch.setenv("GEMINI_API_KEY", "test")
    monkeypatch.setattr(ai_coach.urllib.request, "urlopen", fake)
    c = app.test_client()
    for bad in (dict(GOOD, text="UPI/landlord"), dict(GOOD, spend_by_category={"Ravi Kumar": 5}),
                dict(GOOD, bank_charges="XXXX1234"), dict(GOOD, months=True), []):
        assert c.post("/api/coach", json=bad, headers=HEADERS).status_code == 400
    assert c.post("/api/coach", json=GOOD).status_code == 403
    assert not sent
    assert c.post("/api/coach", json=GOOD, headers=HEADERS).json["answer"] == "Tip." and "Food" in sent["body"]


def test_code_has_no_storage_or_tracking():
    """A simple guard so a later change does not quietly add them."""
    scripts = "".join(p.read_text(encoding="utf-8") for p in (ROOT / "static").glob("*.js")
                      if p.name not in ("sample.js", "theme.js", "i18n.js"))
    words = (ROOT / "static" / "i18n.js").read_text(encoding="utf-8")
    assert words.count("localStorage.setItem(") == 1 and "setItem(KEY, language)" in words  # only the language
    theme = (ROOT / "static" / "theme.js").read_text(encoding="utf-8")
    assert theme.count("localStorage.setItem(") == 1 and "setItem(KEY, choice)" in theme  # only the appearance choice
    for word in ("localStorage", "sessionStorage", "indexedDB", "document.cookie", "sendBeacon", "XMLHttpRequest",
                 "WebSocket", "console.", "innerHTML", "eval("):
        assert word not in scripts, word
    assert len(re.findall(r"\bfetch\(", scripts)) == 2  # the optional tips, and the "am I blocked?" test
    page = (ROOT / "templates" / "index.html").read_text(encoding="utf-8")
    assert not re.search(r'(src|href)="https?:', page)
