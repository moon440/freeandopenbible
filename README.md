# SOLA SCRIPTURA. Offline Bible and Gnostic codex library

**[OPEN THE LIVE SITE](https://moon440.github.io/freeandopenbible/)**: no install, no JavaScript, reads in any browser.

**Backup of everything:** [full zip](https://github.com/moon440/freeandopenbible/releases/latest/download/freeandopenbible-full.zip) · [text-only zip](https://github.com/moon440/freeandopenbible/releases/latest/download/release-text.zip) (always the newest release; [CHANGES.md](CHANGES.md) says what each one fixed) · [Internet Archive copy of the old v1.0.2 text zip](https://web.archive.org/web/20261212034456/https://github.com/moon440/freeandopenbible/releases/download/v1.0.2/release-text.zip), made before the text audits

A static, offline HTML reading library. No JavaScript, no build-time
dependencies beyond Node.js, no CSS framework. Everything renders from
plain HTML 4.01 tags. Open `site/index.html` in any browser.

## Contents

| Section | Path | What |
|---|---|---|
| King James Bible | `site/bible/` | Pure Cambridge Edition, all 66 books, 1,189 chapter pages. Text: bibleprotector.com |
| Apocrypha | `site/apocrypha/` | 1 Esdras to 2 Maccabees, kept separate from the 66 books. Text: eBible.org KJV Apocrypha, corrected to the 1769 Oxford text (`apocrypha-1769-corrections.json`) |
| Nag Hammadi Library | `site/nag-hammadi/` | 52 tractates in the public-domain English of Samuel Zinner (ed. Mark M. Mattison), with the Coptic Gospel of Thomas transcribed and 1,003 manuscript photographs from the Claremont Nag Hammadi Archive |
| Pistis Sophia | `site/pistis-sophia/` | Askew Codex, G.R.S. Mead 1921 translation (155 pages) plus the Coptic text from Coptic SCRIPTORIUM |
| Greek Gospels | `site/greek/` | Thomas in Greek (P.Oxy. 1, 654, 655), Egerton, Peter, the Saviour, the Naassene sermon, Valentinus and others |
| Hermetica | `site/hermetica/` | Corpus Hermeticum I to XIV and XVI to XVIII, and the Asclepius; G.R.S. Mead 1906, with his notes |
| More Gnostic Scriptures | `site/gnostic/` | Hymn of the Pearl, Odes of Solomon, Bruce Codex (Lamplugh 1918), Books of Jeu (Mead 1906, Schmidt 1905) |

## Rebuilding

```
node build.js
```

`build.js` regenerates every page from the source texts in `_src/` and
`sources/` and writes the whole site to `site/`. `_src/` is not in this
repository: it holds the files as downloaded from the sites named above.
Only the aligned-corpus files and the photographs are fetched again when
they are missing. Photographs are cached in `_src/facimg/`.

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
