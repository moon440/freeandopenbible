# make-release.py: package site/ into the two download files of a release.
#   python -I make-release.py v1.1.0
# 1. writes dist/freeandopenbible-full.zip (every page + photographs + _source/) and dist/release-text.zip (no photographs)
# 2. writes release.json (tag, date, names, sizes), regenerates site/download.html from it, and packs again
# 3. writes dist/SHA256SUMS.txt
# Upload the three dist/ files to the GitHub release with the same tag.
import sys, os, json, zipfile, hashlib, subprocess, datetime
ROOT = os.path.dirname(os.path.abspath(__file__))
SITE, DIST = os.path.join(ROOT, "site"), os.path.join(ROOT, "dist")
TAG = sys.argv[1]
SOURCE = ["build.js", "print-corrections.js", "make-release.py", "CHANGES.md", "LICENSE", "apocrypha-1769-corrections.json"]
PHOTOS = os.path.join("nag-hammadi", "coptic", "images")
STAMP = (2026, 12, 25, 0, 0, 0)    # fixed timestamps: the same site gives the same zip

def committed(name):   # README as committed (never a local, unsaved edit)
    return subprocess.run(["git", "show", "HEAD:" + name], cwd=ROOT, capture_output=True, check=True).stdout

def pack(dest, photos):
    with zipfile.ZipFile(dest, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        def add(arc, data):
            zi = zipfile.ZipInfo(arc, STAMP); zi.compress_type = zipfile.ZIP_DEFLATED; zi.external_attr = 0o644 << 16
            z.writestr(zi, data)
        for d, dirs, files in os.walk(SITE):
            dirs.sort()
            rel = os.path.relpath(d, SITE)
            if not photos and (rel == PHOTOS or rel.startswith(PHOTOS + os.sep)): continue
            for f in sorted(files):
                add(os.path.normpath(os.path.join(rel, f)).replace(os.sep, "/"), open(os.path.join(d, f), "rb").read())
        if photos:
            for f in SOURCE: add("_source/" + f, open(os.path.join(ROOT, f), "rb").read())
            add("_source/README.md", committed("README.md"))

def build_all():
    full, text = os.path.join(DIST, "freeandopenbible-full.zip"), os.path.join(DIST, "release-text.zip")
    pack(full, True); pack(text, False)
    return full, text

os.makedirs(DIST, exist_ok=True)
full, text = build_all()
rel = {"tag": TAG, "date": datetime.date.today().strftime("%d %B %Y").lstrip("0"),
       "full": {"name": "freeandopenbible-full.zip", "bytes": os.path.getsize(full)},
       "text": {"name": "release-text.zip", "bytes": os.path.getsize(text)}}
json.dump(rel, open(os.path.join(ROOT, "release.json"), "w"), indent=1)
subprocess.run(["node", "-e", "require('./build.js').buildDownload()"], cwd=ROOT, check=True)   # page now names this release
full, text = build_all()
mb = lambda n: round(n / 1048576, 1 if n < 10485760 else 0)
for k, f in (("full", full), ("text", text)):
    if mb(os.path.getsize(f)) != mb(rel[k]["bytes"]): raise SystemExit("size shown on the download page changed after repacking: run again")
sums = "".join("%s  %s\n" % (hashlib.sha256(open(f, "rb").read()).hexdigest(), os.path.basename(f)) for f in (full, text))
open(os.path.join(DIST, "SHA256SUMS.txt"), "w", newline="\n").write(sums)
print(json.dumps(rel)); print(sums, end="")
