"""LeakLens: find where your money leaks. Run with:  python app.py

This server only hands out the page. Your statement is read by JavaScript in your browser
and there is deliberately no address on this server that accepts a file.
"""
import os
from pathlib import Path

from flask import Flask, jsonify, render_template, request

import ai_coach

app = Flask(__name__)
app.config.update(
    MAX_CONTENT_LENGTH=4 * 1024,  # nothing bigger than a tiny list of totals is ever accepted
    TRUSTED_HOSTS=os.environ.get("ALLOWED_HOSTS", "127.0.0.1,localhost").split(","),
)


@app.after_request
def protect(response):
    """Rules the browser enforces. connect-src 'none' stops the page from sending data."""
    connect = "'self'" if ai_coach.enabled() else "'none'"
    response.headers.update({
        "Content-Security-Policy": "default-src 'none'; script-src 'self'; style-src 'self'; img-src data:; "
                                   f"connect-src {connect}; form-action 'none'; base-uri 'none'; frame-ancestors 'none'",
        "Referrer-Policy": "no-referrer",
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "DENY",
        "Cross-Origin-Opener-Policy": "same-origin",
        "Cross-Origin-Resource-Policy": "same-origin",
        "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
        "Cache-Control": "no-store",
    })
    return response


@app.get("/")
def home():
    return render_template("index.html", gemini=ai_coach.enabled())


@app.post("/api/coach")
def coach():
    """Optional tips. Accepts numbers under known names only; anything else is refused."""
    if not ai_coach.enabled():
        return jsonify(error="Gemini is not set up on this server."), 404
    if request.headers.get("X-LeakLens") != "1":  # other websites cannot add this header
        return jsonify(error="Request blocked."), 403
    summary = ai_coach.clean(request.get_json(silent=True))
    if summary is None:
        return jsonify(error="Only spending totals are accepted."), 400
    try:
        return jsonify(answer=ai_coach.advise(summary))
    except Exception as error:
        app.logger.error("Gemini request failed (%s)", type(error).__name__)  # no data in the log
        return jsonify(error="Gemini did not answer. The rest of your report still works."), 502


if (Path(__file__).parent / "leaklens.db").exists():
    print("NOTE: leaklens.db from the old version is still here. It holds old totals. Delete it.")

if __name__ == "__main__":
    app.run(host=os.environ.get("HOST", "127.0.0.1"), port=int(os.environ.get("PORT", 5000)), debug=False)
