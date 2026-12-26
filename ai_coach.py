"""Optional saving tips from Google Gemini. Only numbers under fixed names are sent, never the statement or any names."""
import json
import math
import os
import urllib.request

MODEL = os.environ.get("GEMINI_MODEL", "gemini-3.5-flash-lite")


def enabled():
    return bool(os.environ.get("GEMINI_API_KEY"))


CATEGORIES = {"Food", "Shopping", "Transport", "Bills", "Entertainment", "Software", "Health & fitness", "Education",
              "Investment", "Rent & EMI", "Bank charges", "Cash", "Transfer", "Other"}


def clean(data):
    """Return a safe copy of the totals, or None if anything unexpected is inside."""
    def number(x):
        return type(x) in (int, float) and math.isfinite(x) and 0 <= x < 1e12

    keys = {"months", "spend_by_category", "subscriptions_yearly_total", "bank_charges"}
    if not isinstance(data, dict) or set(data) != keys:
        return None
    spend = data["spend_by_category"]
    if not isinstance(spend, dict) or not set(spend) <= CATEGORIES or not all(number(v) for v in spend.values()):
        return None
    if not all(number(data[k]) for k in keys - {"spend_by_category"}):
        return None
    return {"months": int(data["months"]), "spend_by_category": {k: round(v) for k, v in spend.items()},
            "subscriptions_yearly_total": round(data["subscriptions_yearly_total"]),
            "bank_charges": round(data["bank_charges"])}


def advise(summary):
    prompt = ("Give three short, practical money saving tips for a person in India with this spending summary. "
              "Plain text, under 120 words. Do not recommend investments.\n"
              + json.dumps(summary))
    request = urllib.request.Request(
        f"https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent",
        data=json.dumps({"contents": [{"parts": [{"text": prompt}]}]}).encode(),
        headers={"Content-Type": "application/json", "x-goog-api-key": os.environ["GEMINI_API_KEY"]})
    with urllib.request.urlopen(request, timeout=25) as response:
        data = json.load(response)
    return "".join(p.get("text", "") for p in data["candidates"][0]["content"]["parts"]).strip()
