"""Builds each lab in labs/ into one self-contained page, public/materials/<file>.txt.

Every Nxtintern material uses this one template: Nxtintern's dotted canvas, a navy hero that blends into the
lab's theme colour, the article as step cards on the left and the machine with its control panel on the right
(on top on phones). See TEMPLATE.md for how to write a new lab.

A lab source starts with a front-matter comment, then the article's inner HTML, then '<!--SCRIPT-->' and the
lab's own script. The kit (kit.css, kit.js) is inlined so each page runs on its own inside the platform's
sandboxed frame. Files whose name starts with "_" are skipped.
Run: python3 materials-src/build.py [stem ...]
"""
import html, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent
OUT = ROOT.parent / "public" / "materials"
KIT_CSS = (ROOT / "kit.css").read_text()
KIT_JS = (ROOT / "kit.js").read_text()
FONTS = ('<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>'
         '<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,700&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">')
THEMES = {"teal", "navy", "coral", "gold"}
BULB = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.1V17h6v-.2c0-.8.4-1.6 1-2.1A7 7 0 0 0 12 2z"/></svg>'
HOW = [("Read one step at a time", "Each step explains one idea in plain words."),
       ("Play with the machine", "Press Try it, move the sliders and watch what changes."),
       ("Finish the missions", "Then practise the interview questions and keep the cheat sheet.")]

def build(src: pathlib.Path) -> pathlib.Path:
    raw = src.read_text()
    m = re.match(r"\s*<!--(.*?)-->", raw, re.S)
    if not m:
        sys.exit(f"{src.name}: missing front matter")
    meta = {}
    for line in m.group(1).strip().splitlines():
        k, _, v = line.partition(":")
        meta[k.strip()] = v.strip()
    theme = meta.get("theme", "teal")
    if theme not in THEMES:
        sys.exit(f"{src.name}: theme must be one of {sorted(THEMES)}")
    body, _, script = raw[m.end():].partition("<!--SCRIPT-->")
    chips = "".join(f"<span>{html.escape(t.strip())}</span>" for t in meta.get("tag", "").split("·") if t.strip())
    how = "".join(f'<li><span class="ico">{i}</span><span><b>{html.escape(a)}</b>{html.escape(b)}</span></li>' for i, (a, b) in enumerate(HOW, 1))
    alt = html.escape(meta.get("alt", "Interactive lab"))
    page = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{html.escape(meta['title'])}</title>
<meta name="description" content="{html.escape(meta['description'])}">
{FONTS}
<style>
{KIT_CSS}</style>
<script>
{KIT_JS}</script>
</head>
<body data-theme="{theme}">
<header class="hero"><div class="hero-in">
  <div class="crumbs"><span class="brand"><i></i>Nxtintern Lab</span>{chips}</div>
  <div><h1>{meta['h1']}</h1><p class="lede">{meta['lede']}</p></div>
  <ol class="how">{how}</ol>
  <nav class="toc" id="toc" aria-label="Parts of this lab"></nav>
</div></header>
<div class="wrap">
<aside class="rig" aria-label="{alt}">
  <div class="bench"><canvas id="cv" role="img" aria-label="{alt}"></canvas><div class="fig">{html.escape(meta['fig'])}<b>{meta['figtitle']}</b><span class="status" id="status"></span></div><div class="toast" id="toast" role="status"></div></div>
  <div class="panel">
    <div class="phead"><span class="pstep" id="pnum">Step 1</span><div class="pname" id="pname"></div><div class="pnav"><button type="button" class="ctl-toggle" id="ctlToggle">Controls</button><button type="button" class="prev" id="prev" aria-label="Previous step">←</button><button type="button" class="next" id="next">Next step →</button></div></div>
    <p class="explain" aria-live="polite"><span class="bulb" aria-hidden="true">{BULB}</span><span id="explainText"></span></p>
    <div class="ctrlbox"><div class="ctrls" id="ctrls"></div><div class="acts" id="acts"></div></div>
    <dl class="ro" id="ro"></dl>
    <div class="mission" id="mission" role="button" tabindex="0"></div>
    <label class="follow"><input type="checkbox" id="follow" checked> Move the machine as I scroll</label>
  </div>
</aside>
<article class="prose">
{body.strip()}
<footer class="end">Nxtintern prep material. The machine simplifies the idea so you can see it move; real systems have more moving parts.</footer>
</article>
</div>
<script>
{script.strip()}
</script>
</body>
</html>
"""
    # HTML saved as .txt: the live host rewrites .html and folder addresses to ones that return a 404.
    out = OUT / f"{meta['file']}.txt"
    # Keep byte sizes consistent with the library metadata on Windows, too.
    out.write_bytes(page.encode("utf-8"))
    return out

if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    names = sys.argv[1:]
    for src in sorted((ROOT / "labs").glob("*.html")):
        if src.name.startswith("_") or (names and src.stem not in names):
            continue
        out = build(src)
        print(f"{src.name} -> {out.relative_to(ROOT.parent)} ({out.stat().st_size // 1024} KB)")
