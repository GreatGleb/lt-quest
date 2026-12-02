#!/usr/bin/env python3
"""LT Quest local server: serves the game and stores everything in ./data/

data/
  packs/<name>.json   every pack you loaded (you can also drop .json files here by hand)
  reports/*.txt       every end-of-game report
  progress.json       XP, per-sentence stats, session history
  last_input.txt      the last raw text you pasted into the game
  session.json        the unfinished game, saved after every step (deleted when the game ends)
  trash/              deleted packs end up here
"""
import json, os, re, sys, time, webbrowser
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path

PORT = int(os.environ.get("LTQ_PORT", 8765))
ROOT = Path(__file__).resolve().parent
DATA = ROOT / "data"
PACKS, REPORTS, TRASH = DATA / "packs", DATA / "reports", DATA / "trash"
for d in (PACKS, REPORTS, TRASH):
    d.mkdir(parents=True, exist_ok=True)


def slug(name: str) -> str:
    s = re.sub(r"[^\w\-#. ]+", "", name, flags=re.UNICODE).strip()
    s = re.sub(r"\s+", "_", s)[:80]
    return s or "pack"


def safe_name(name: str) -> str:
    name = os.path.basename(name or "")
    if not name.endswith(".json") or name.startswith("."):
        raise ValueError("bad file name")
    return name


def write_atomic(path: Path, text: str):
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_text(text, encoding="utf-8")
    os.replace(tmp, path)


def load_packs():
    out = []
    for f in sorted(PACKS.glob("*.json"), key=lambda p: p.stat().st_mtime, reverse=True):
        try:
            p = json.loads(f.read_text(encoding="utf-8"))
            if isinstance(p, dict) and isinstance(p.get("sentences"), list):
                p["_file"] = f.name
                out.append(p)
        except Exception as e:
            print(f"! skip {f.name}: {e}", file=sys.stderr)
    return out


class H(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=str(ROOT), **kw)

    def log_message(self, fmt, *args):
        if fmt.startswith("code"):  # errors: show which path failed
            return super().log_message(fmt + " (%s)", *args, getattr(self, "path", "?"))
        if "/api/" in str(args[0] if args else ""):
            super().log_message(fmt, *args)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def _json(self, obj, code=200):
        body = json.dumps(obj, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _body(self):
        n = int(self.headers.get("Content-Length") or 0)
        return json.loads(self.rfile.read(n).decode("utf-8") or "{}")

    def do_GET(self):
        if self.path.startswith("/data/"):
            return self.send_error(404)
        if self.path == "/api/state":
            prog = DATA / "progress.json"
            last = DATA / "last_input.txt"
            sess = DATA / "session.json"
            return self._json({
                "session": json.loads(sess.read_text(encoding="utf-8")) if sess.exists() else None,
                "packs": load_packs(),
                "progress": json.loads(prog.read_text(encoding="utf-8")) if prog.exists() else None,
                "lastInput": last.read_text(encoding="utf-8") if last.exists() else "",
            })
        if self.path in ("/", ""):
            self.path = "/lt-quest.html"
        return super().do_GET()

    def do_POST(self):
        try:
            b = self._body()
            if self.path == "/api/pack":
                pack = b["pack"]
                pack.pop("_file", None)
                name = safe_name(b.get("file") or slug(pack.get("pack", "pack")) + ".json")
                write_atomic(PACKS / name, json.dumps(pack, ensure_ascii=False, indent=2))
                return self._json({"file": name})
            if self.path == "/api/delete-pack":
                name = safe_name(b["file"])
                src = PACKS / name
                if src.exists():
                    os.replace(src, TRASH / f"{time.strftime('%Y%m%d-%H%M%S')}_{name}")
                return self._json({"ok": True})
            if self.path == "/api/progress":
                write_atomic(DATA / "progress.json", json.dumps(b, ensure_ascii=False, indent=2))
                return self._json({"ok": True})
            if self.path == "/api/session":
                sess = DATA / "session.json"
                if b.get("session"):
                    write_atomic(sess, json.dumps(b["session"], ensure_ascii=False))
                elif sess.exists():
                    sess.unlink()
                return self._json({"ok": True})
            if self.path == "/api/report":
                fn = f"{time.strftime('%Y-%m-%d_%H%M')}_{slug(b.get('pack', 'pack'))}.txt"
                (REPORTS / fn).write_text(b.get("text", ""), encoding="utf-8")
                return self._json({"file": fn})
            if self.path == "/api/last-input":
                write_atomic(DATA / "last_input.txt", b.get("text", ""))
                return self._json({"ok": True})
            self.send_error(404)
        except Exception as e:
            self._json({"error": str(e)}, 400)


if __name__ == "__main__":
    url = f"http://127.0.0.1:{PORT}/"
    try:
        srv = ThreadingHTTPServer(("127.0.0.1", PORT), H)
    except OSError:
        print(f"Сервер уже запущен? Открываю {url}")
        webbrowser.open(url)
        sys.exit(0)
    print(f"LT Quest: {url}  (данные: {DATA})  — Ctrl+C чтобы остановить")
    if "--no-open" not in sys.argv:
        webbrowser.open(url)
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass
