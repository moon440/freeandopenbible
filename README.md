# SOLA SCRIPTURA — offline Bible and Gnostic codex library

A static, offline HTML reading library. No JavaScript, no build-time
dependencies beyond Node.js, no CSS framework. Everything renders from
plain HTML 4.01 tags. Open `site/index.html` in any browser.

## Contents

| Section | Path | What |
|---|---|---|
| King James Bible | `site/bible/` | Pure Cambridge Edition, all 66 books, 1,189 chapter pages. Text: bibleprotector.com |
| Apocrypha | `site/apocrypha/` | 1 Esdras to 2 Maccabees, kept separate from the 66 books. Text: school-of-prophets/bible-kjv |
| Nag Hammadi Library | `site/nag-hammadi/` | 52 tractates in the public-domain English of Samuel Zinner (ed. Mark M. Mattison), with the Coptic Gospel of Thomas transcribed and 978 manuscript photographs from the Claremont Nag Hammadi Archive |
| Pistis Sophia | `site/pistis-sophia/` | Askew Codex, G.R.S. Mead 1921 translation (155 pages) plus the Coptic text from Coptic SCRIPTORIUM |

## Rebuilding

```
node build.js
```

`build.js` regenerates every page from the sources in `_src/`
(downloading the Nag Hammadi/Apocrypha sources on first run) and
writes the whole site to `site/`. Images are cached in `_src/facimg/`.

## Licenses

- Code (`build.js`): GPL-3.0-only, see `LICENSE`.
- King James Bible text: public domain (Crown copyright does not
  restrict this use; electronic text via bibleprotector.com).
- Nag Hammadi English translations (Samuel Zinner, ed. Mark M.
  Mattison): committed to the public domain by the translators, see
  luminescence-llc.net/nag-hammadi.
- Mead's Pistis Sophia (1921): public domain.
- Coptic transcriptions: Coptic SCRIPTORIUM corpus, CC-BY 4.0.
- Nag Hammadi codex photographs: Claremont Colleges Libraries,
  Nag Hammadi Archive (linked and mirrored for study).
