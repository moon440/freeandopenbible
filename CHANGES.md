# Changes: audit of 15 December 2026

This release follows a full letter-for-letter audit of every text on the site. The goal is unchanged:
every biblical and gnostic text unabridged, with not one letter missing or altered. Every change below
was either a rendering fix (how a letter is shown, never which letter) or a change to a better
source. Each change was checked by independent verifier scripts afterwards (results at the end).

## 1. King James Bible (Pure Cambridge Edition): rendering fixes only, no letter changed

The text file `TEXT-PCE.txt` is unchanged and every letter is printed exactly as in it.

* **Apostrophes and one dash (1,780 verses).** The source file is encoded in Windows-1252. The old build
  read it as Latin-1, so byte 0x92 (the apostrophe ’) and byte 0x97 (the dash —) became invisible
  control characters. 1,997 apostrophes in 1,779 verses (e.g. *Pharaoh’s*, *the LORD’s*) and the dash in
  Exodus 32:32 (*if thou wilt forgive their sin—; and if not*) were affected. The build now decodes
  Windows-1252 correctly and stops with an error if the file ever holds a byte that encoding does not
  define. Result: the ’ and — are the same characters the Pure Cambridge file contains.
* **The 16 closing notes (subscriptions).** The source marks them with `<< >>`. The old build printed them
  with the raw marks visible: Malachi 4:6, Romans 16:27, 1 Corinthians 16:24, 2 Corinthians 13:14,
  Galatians 6:18, Ephesians 6:24, Philippians 4:23, Colossians 4:18, 1 Thessalonians 5:28,
  2 Thessalonians 3:18, 1 Timothy 6:21, 2 Timothy 4:22, Titus 3:15, Philemon 1:25, Hebrews 13:25,
  Revelation 22:21. They are now printed in small italics on their own line, as in printed Bibles.
* An "Exactness" note on the Bible index page explains both points.

Checked: 66 books, 1,189 chapters, 31,102 of 31,102 verses identical to the source, letter for letter.
No page on the site contains a control character or a U+FFFD replacement character.

## 2. Apocrypha: new source (eBible.org KJV 1769, public domain)

The old source (school-of-prophets text files) was compared verse by verse with eBible.org's KJV
Apocrypha USFM (CrossWire/eBible, 1769 Oxford text) and with Project Gutenberg #124. Problems found:

* **1 Maccabees 2:1 was missing.** It had no verse number in the old file and was dropped.
* **Esther was the wrong text.** The old page held a combined Greek Esther in chapters 1 to 10. The KJV
  Apocrypha has only *The Rest of the Chapters of the Book of Esther*, 10:4 to 16:24.
  The page now holds exactly that.
* **27 errors found only in the old source.** In these, eBible and Gutenberg agree against it:
  * Modern American spellings: *forever*, *favor*, *honor*, *honored*, *favorable*, *anything*,
    *everyone*, *forevermore* (1 Esdras 5:61, 6:5, 8:4, 8:22, 8:26, 8:53, 8:67, 8:81, 8:85, 9:54).
  * Typos: Ecclus 11:18 *this his*, 19:1 *that a is*, 31:16 *devour note*, 45:10 *embroidere*,
    51:3 *they mercies*, 18:1 *hath created*;
    1 Macc 1:7 *twelves*, 5:35 *and and*, 9:6 *to he*, 10:87 *any spoils*;
    2 Macc 3:15 *to he*, 3:37 (the word *asked* missing), 4:18 *faith year*, 5:11 *car*, 6:10 *handing*,
    9:5 *isreal*.
* **23 errors the old source shares with Gutenberg, where eBible has the 1769 reading.** For example:
  * 2 Esdras 2:1 *menservants* (for *my servants*), 5:1 *coming* (for *concerning*), 13:38 *me* (for *fire*).
  * Tobit 3:10 *whe*.
  * Ecclus 36:8 *sake*, 38:20 *member*.
  * Baruch 1:8 *Jada*. Bel 18 *dour*, 41 (*thou O* missing).
  * 1 Macc 1:63 *the rather*, 5:60 *Azaras*, 10:63 *into*, 10:72 *to to flight*
    (a whole line lost: *able to stand before our face; for thy fathers have been twice put*).
  * 2 Macc 5:19 *far*, 6:17 *at*, 7:7 *number*, 7:27 *such*, 7:39 *than*, 11:1 *the*.

The whole Apocrypha now comes from the eBible USFM files verbatim (`_src/apocrypha-kjv/`).
Readings of eBible's own that differ from other KJV printings are kept exactly as eBible has them, not
altered, and are listed here for transparency. The first two are probably errors in eBible's file:

| Place | eBible reading | Other printings |
|---|---|---|
| Ecclus 5:1 | *Set thy heart upon thy goods* | the KJV (Wikisource) and the old source have *Set **not** thy heart*: eBible and Gutenberg lose the word *not* |
| Ecclus 11:17 | *with the ungodly* | Gutenberg, the old source and the KJV (Wikisource) have *godly* |
| Sirach prologue | *called home a again* | the doubled word stands in the eBible file |
| Ecclus 44:22–23 | *and made it rest* begins verse 23 | other printings end verse 22 with it |
| 1 Macc 9:50 | *Beth el* | others have *Bethel* |

The full three-way list is in the audit folder (`apocrypha_three_way_comparison.txt`).

Also: *The Letter of Jeremiah* is printed as Baruch chapter 6, as in the KJV. *The Song of the Three
Holy Children* replaces the former "Prayer of Azariah" label. Ecclesiasticus keeps both prologues.

Checked: 15 books, 5,720 of 5,720 verses identical to the eBible USFM.

## 3. Nag Hammadi Library: the translator's own files

The English is still Samuel Zinner's public-domain translation (edited by Mark M. Mattison). It is now
taken, wherever available, from the translator's own published files (the Other Gospels JSON,
`_src/zinner/`) instead of the French aligned corpus's copy. Fixes this brought:

* **The translator's notes are numbered notes again.** In V,3 alone, 164 of them had been printed as
  if they were part of the scripture. About 15 more in I,3, II,3 and VI,2 had the same problem.
  Now: small raised numbers in the text, with the notes printed after each section.
* **Markup leaks removed:** `«588a|8a»` page tags (VI,5, I,3); `## <b>` headings (III,2, III,3, III,4,
  IV,2, V,1); raw `<a>` tags (II,1); 85 `_\_word\__` escapes (V,3).
* **Corrected wording.** Lines of III,4 (11), VII,5 (3) and VIII,2 (1) differed from the translator's
  files. The Gospel of Mary had lost its notes on the gaps in the manuscript; they are back.
  The corpus typo "The aptles" (VIII,2) is gone.
* **The editor's section headings** of the Teachings of Silvanus (6) are restored, as are the scribal
  note in VI,8, the title line of VII,4 and the opening line of VI,7.

Seven tractates are not in the translator's files. They are still taken from the aligned corpus, with
its markup leaks cleaned: III,2 / IV,2, VI,1, VII,1, VII,3, XI,1, XI,3.

**Codex list corrected:**
* IV,3 does not exist; removed.
* XII,2 is the Gospel of Truth fragments (printed in the I,3 page as the Codex XII witness). XII,3 is
  the unidentified scraps (no published translation). Both now have pages saying exactly that.
* XIII,2 is only the opening lines of On the Origin of the World. Its page used to repeat the whole of
  II,5 and its photographs; it now points to II,5.
* The Apocryphon of John: II,1 is the complete synoptic text, III,1 shows only the Codex III copy and
  IV,1 only the Codex IV copy.

**New:**
* *The Gospel of Judas* and *The Book of Allogenes* from the **Codex Tchacos** (TC 3 and TC 4), both
  Zinner/Mattison, public domain.
* TC 1 and TC 2 point to their Nag Hammadi copies (VIII,2 and V,3), where they are printed side by side.

**Gospel of Thomas in Coptic.** 20 letters had been corrupted (U+FFFD, shown as `[.]`) by a download
that split characters. They come from a clean copy now. The header now says pages 32 to 51, not 32 to 41.

Checked:
* Every text line and every note of all 45 pages built from the translator's files, plus the Odes, is on
  the page letter for letter and in order: 11,539 of 11,539.
* The 7 aligned-corpus tractates lose no word.

## 4. Manuscript photographs (Claremont Colleges, Nag Hammadi Archive)

* Every photograph is now captioned with the archive's own catalogue description, word for word
  (`_src/ccdl-catalogue.json`), and placed in the gallery of the codex the archive says it belongs to.
  Before, 144 photographs were mislabelled. Shared-source galleries (III,2/IV,2, III,3/V,1, XIII,2)
  showed another codex's leaves; I,3 held Codex XII leaves; flyleaves were labelled as pages;
  29 photographs were captioned only "Manuscript leaf".
* A page marker that opens another codex's copy of the same words now says so, e.g. `[XII p.54]`.
* IX,3 linked a photograph of Codex I page 30. That photograph is not part of IX,3, so the marker
  there is no longer a link; the photograph is in the I,3 gallery.
* Every file is checked to be a real JPEG. The two "photographs" of the Gospel of Mary were error pages
  saved as .jpg; they are removed. 18 photographs linked from the translator's files that the old site
  lacked were added (987 files before, 1,003 now).

Checked:
* 1,003 photographs, all valid JPEG, all linked.
* Every page marker's codex agrees with the catalogue.
* Every gallery holds only its own codex.
* All 1,016 captions are the catalogue's wording verbatim. 13 leaves where one tractate ends and the
  next begins rightly appear in both galleries.

## 5. Pistis Sophia

* Three chapter titles from gnosis.org repeated the previous number: ps066 (61 → 62), ps143 (137 → 138),
  ps150 (144 → 145). The number is now taken from the chapter heading in the page itself.
* The evidence page named the manuscript as "Add MS 10164". The Askew Codex is British Library
  **Add MS 5114**.
* The `□` and `*` marks in the Coptic text are in the source transcription and are kept as they are.

## 6. Greek gospels

* **Papyri of Thomas (P.Oxy. 1, 654, 655):**
  * Letters the scribe wrote twice are shown in `{ }` (e.g. *οὗτοι οἱ {οἱ} λόγοι*); they were printed
    bare.
  * Letters the scribe left out are shown in `⟨ ⟩`, no longer in the `[ ]` that marks holes.
  * A word the scribe struck out shows as `σαρκὶ⟦σαρκεὶ⟧`; the two had been run together.
  * The scribe's own spelling now stands in the text, with the usual spelling after it, as papyri.info
    prints it: *νηστεύσηται (read: νηστεύσητε)*. Before, only the usual spelling was shown and the
    papyrus's own letters were lost.
* **Valentinus, Fragment VII** (Mead, *Fragments of a Faith Forgotten*) was missing and is added.

## 7. New sections

* **The Hermetica.** G. R. S. Mead, *Thrice-Greatest Hermes* (1906), public domain:
  * Corpus Hermeticum I to XIV, XVI and XVII.
  * The Perfect Sermon (Asclepius), parts I to XV.
  * Only Mead's words are taken; the Gnostic Society Library's modern introductions are not.
  * Checked: 0 letters lost against the source pages.
* **More Gnostic Scriptures:**
  * *The Hymn of the Pearl*, in Mead's 1908 translation with his introduction, and William Wright's 1871
    translation (Klijn's couplet arrangement).
  * *The Odes of Solomon*, all 42 (Zinner and Mattison, public domain), with the Coptic and Greek
    witnesses where they survive.
  * Checked: 0 letters lost.
* Both sections are in the navigation bar and on the home page.

## How it was verified

Independent scripts (not sharing code with `build.js`) compare each page with its source:
* KJV: verse by verse, exact.
* Apocrypha: verse by verse against the USFM.
* Nag Hammadi and the Odes: line by line and note by note, letters only, in order.
* Aligned corpus: word by word.
* Hermetica and Pearl: letter by letter.
* Greek papyri: letter by letter against the edition XML.
* Photographs: magic bytes, catalogue codex, captions.
* Whole site: internal links (83,440 links, none broken) and a scan for leaked markup.

The scripts are in the audit folder `freeandopenbible-audit-2026-12-15/verifiers/`.
