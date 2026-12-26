"""Copies the training words and the made-up statement into JavaScript files for the browser. Run after editing them."""
import json
from pathlib import Path

ROOT = Path(__file__).parent.parent
source = (ROOT / "data" / "make_training.py").read_text(encoding="utf-8")
WORDS = eval(source[source.index("WORDS = {") + 8:source.index("\n}\n") + 2])  # our own file, not user input
SAMPLE = (ROOT / "sample" / "sample_statement.csv").read_text(encoding="utf-8")
for name, key, value in (("words.js", "WORDS", WORDS), ("sample.js", "SAMPLE", SAMPLE)):
    (ROOT / "static" / name).write_text(f"(globalThis.LL = globalThis.LL || {{}}).{key} = {json.dumps(value)};\n", encoding="utf-8")
