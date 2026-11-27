"""Copy the shared progress kit into every Python practice page, then rebuild python-overview.html.

Run from anywhere:  python tools/sync_progress_kit.py
Safe to run again: it replaces the kit block, CSS and hooks rather than adding them twice.
Edit tools/progress-kit.js and tools/progress-analysis.js, never the copies inside the pages.
A new page is picked up automatically if it has a STORE_KEY and the kit hook points (copy an existing page).
"""
import json, os, re, sys

TOOLS = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(TOOLS)
problems = []
def bad(m): problems.append(m); print("PROBLEM:", m)

analysis = open(os.path.join(TOOLS, "progress-analysis.js"), encoding="utf-8").read()
kit = open(os.path.join(TOOLS, "progress-kit.js"), encoding="utf-8").read().replace("@@ANALYSE@@", analysis)
tagnames = set(re.findall(r'^  "([a-z-]+)":', analysis, re.M))

CSS = """/* progress kit css */
#kitpanel{margin-top:16px;padding-top:14px;border-top:1px solid #d6d6d6;display:flex;flex-direction:column;gap:8px}
nav.sections #kitpanel .kitbtn{width:100%;display:block;text-align:center;font-size:16px;padding:8px 12px;border:2px solid var(--ink);border-radius:10px;font-weight:700;background:#fff;color:var(--ink)}
nav.sections #kitpanel .kitbtn.primary{border-color:var(--accent);background:var(--accent);color:#fff}
nav.sections #kitpanel .kitbtn.primary:hover{background:var(--accent-deep)}
nav.sections #kitpanel .kitbtn.quiet{border-color:#9a9a9a;font-weight:400}
.kitname{margin:0;display:flex;flex-direction:column;font-size:16px;gap:2px}
.kitlbl{font-size:14px;color:var(--muted)}
nav.sections .kitlink,.kitlink{background:none;border:none;padding:0;width:auto;display:inline;color:var(--accent-deep);text-decoration:underline;font-size:15px;font-weight:400;text-align:left;cursor:pointer}
nav.sections .kitlink:hover{background:none}
.kitstatus{margin:0;font-size:15px;color:var(--muted)}
.kitstatus.warn{color:#8a4b00;font-weight:700}
.kitnote{font-size:15px;color:var(--muted);margin:6px 0}
.kitdlg{border:2px solid var(--card-border);border-radius:var(--radius);padding:20px 24px;max-width:460px;width:calc(100% - 32px)}
.kitdlg::backdrop{background:rgba(0,0,0,.45)}
.kitdlg h2{margin-top:0}
.kitdlg input,.kitwho input{display:block;width:100%;max-width:420px;font-size:18px;padding:8px 10px;border:2px solid var(--card-border);border-radius:10px;margin:4px 0}
.kiterr{color:var(--err-ink);margin:4px 0;font-weight:700}
.kiterr:empty{display:none}
.kitwelcome{margin:-6px 0 16px}
.kitfinname{margin:0 0 8px;font-size:18px}
#kittoast,#kitnudge{margin:0 0 16px}
@media (max-width: 880px){#kitpanel{flex-direction:row;flex-wrap:wrap;align-items:center;margin-top:8px;padding-top:8px}nav.sections #kitpanel .kitbtn{width:auto}}
/* end progress kit css */
"""
# (engine text, text with the kit hook)
HOOKS = [
  ("if (!r.wrong.includes(i)) r.wrong.push(i); save();", "if (!r.wrong.includes(i)){ r.wrong.push(i); KIT.wrong(t, i); } save();"),
  ("if (printUsesComma(code)){ showMsg(", "if (printUsesComma(code)){ KIT.habit(t.id, \"comma\"); showMsg("),
  ("for (const f of (t.forbid || [])) if (new RegExp(f.re).test(code)){ showMsg(", "for (const f of (t.forbid || [])) if (new RegExp(f.re).test(code)){ KIT.habit(t.id, \"forbid\"); showMsg("),
  ("v => { r.code = v; save(); }", "v => { r.code = v; KIT.codeAt(r); save(); }"),
  ("window.__app = { SECTIONS, get state(){ return state; }, PY, runPy, explainError, go };", "window.__app = { SECTIONS, get state(){ return state; }, PY, runPy, explainError, go, KIT };"),
]

def page_meta(src, fname):
    key = re.search(r'const STORE_KEY = "([^"]+)"', src).group(1)
    title = re.search(r'<p class="brand">([^<]+)</p>', src).group(1)
    secs_src = src[src.index("const SECTIONS"):src.index("/* ===== App")]
    sections = [{"id": m.group(1), "title": m.group(2), "tasks": []} for m in re.finditer(r'\nid: "(s\d+)", title: "([^"]*)"', secs_src)]
    starts = [m.start() for m in re.finditer(r'\{ id: "s\d+-\d+", type: "\w+"', secs_src)]
    for i, st in enumerate(starts):
        blk = secs_src[st:starts[i + 1] if i + 1 < len(starts) else len(secs_src)]
        tid, typ = re.match(r'\{ id: "(s\d+-\d+)", type: "(\w+)"', blk).groups()
        kind = re.search(r'kind: "(\w+)"', blk)
        tt = re.match(r'\{ id: "s\d+-\d+", type: "\w+", tags: (\[[^\]]*\])', blk)
        ttags = json.loads(tt.group(1)) if tt else []
        tags = list(ttags)
        if typ == "predict":
            ans = int(re.search(r"answer: (\d)", blk).group(1))
            opts = re.findall(r'\{ (?:tag: "([a-z-]+)", )?out: ', blk)
            for j, tg in enumerate(opts):
                if j != ans and not tg: print(f"  note: {fname} {tid} option {'ABCD'[j]} has no misconception tag")
                if tg and tg not in tagnames: bad(f"{fname} {tid} unknown tag {tg}")
                if tg and j != ans and tg not in tags: tags.append(tg)
        for tg in ttags:
            if tg not in tagnames: bad(f"{fname} {tid} unknown tag {tg}")
        sec = next(s for s in sections if s["id"] == tid.split("-")[0])
        sec["tasks"].append({"id": tid, "title": re.search(r'title: "([^"]*)"', blk).group(1), "type": typ,
            "kind": kind.group(1) if kind else None, "plus": bool(re.search(r"plus: true", blk)), "tags": tags, "ttags": ttags})
    return key, {"python": True, "v": 1, "title": title, "file": fname, "sections": sections}

catalog = {}
pages = sorted(f for f in os.listdir(REPO) if f.endswith(".html") and f not in ("index.html", "python-overview.html"))
order = ["for-loops.html", "while-loops.html", "lists.html", "functions-procedures.html"]
pages.sort(key=lambda f: (order.index(f) if f in order else 99, f))
for fname in pages:
    path = os.path.join(REPO, fname)
    src = open(path, encoding="utf-8").read()
    if "const STORE_KEY" not in src or "/* ---------- boot ---------- */" not in src: continue
    src = re.sub(r"/\* ===== Progress kit v1.*?/\* ===== end progress kit ===== \*/\n", "", src, flags=re.S)
    src = re.sub(r"/\* progress kit css \*/.*?/\* end progress kit css \*/\n", "", src, flags=re.S)
    for a, b in HOOKS: src = src.replace(b, a)
    src = re.sub(r"(function errorMsg\(res(?:, checking)?\)\{) KIT\.runError\(t\.id, res\);", r"\1", src)
    src = src.replace("/* ---------- boot ---------- */", kit.rstrip("\n") + "\n/* ---------- boot ---------- */", 1)
    src = src.replace("</style>", CSS + "</style>", 1)
    for a, b in HOOKS:
        if src.count(a) != 1: bad(f"{fname}: hook point not found once: {a[:50]}")
        src = src.replace(a, b)
    src, n = re.subn(r"(function errorMsg\(res(?:, checking)?\)\{)", r"\1 KIT.runError(t.id, res);", src)
    if n != 1: bad(f"{fname}: errorMsg hook")
    open(path, "w", encoding="utf-8", newline="\n").write(src)
    key, meta = page_meta(src, fname)
    catalog[key] = meta
    print("synced", fname, key)

tpl = open(os.path.join(TOOLS, "overview-template.html"), encoding="utf-8").read()
html = tpl.replace("@@ANALYSE@@", analysis).replace("@@CATALOG@@", json.dumps(catalog, ensure_ascii=False))
open(os.path.join(REPO, "python-overview.html"), "w", encoding="utf-8", newline="\n").write(html)
print("rebuilt python-overview.html with", len(catalog), "pages")
print("PROBLEMS:", len(problems))
sys.exit(1 if problems else 0)
