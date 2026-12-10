from pathlib import Path
root = Path(__file__).resolve().parents[1]
src = (root / "scripts" / "json-records-to-sql.js").read_text(encoding="utf-8")
dst = root / "assets" / "js" / "app-part-10.js"
text = dst.read_text(encoding="utf-8")
if "function jsonRecordsToSql(" in text:
    print("already present")
else:
    dst.write_text(text.rstrip() + "\n" + src, encoding="utf-8")
    print("appended", len(src))
