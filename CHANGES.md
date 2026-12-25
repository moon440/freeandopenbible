# Changes: audit of 25 December 2026

A second sweep of the whole site. The audit of 15 December proved that each page equals its source file. This
one also asked whether the source files themselves are right, by comparing them with the printed books and
with a second copy where one exists.

* **Pistis Sophia: four chapters were in the wrong order.** gnosis.org holds chapters 114/115 and 127/128 under
  each other's file names, so the site read 113, 115, 114, 116 and 126, 128, 127, 129. The printed page numbers and
  Mead's own table of contents give the right order. The build now stops if a chapter is out of sequence.
* **Hermetica I to XIII: replaced.** They came from a web edition with dropped words (*all*, *unmixed*, *one of*),
  changed words (*Beginning* for *Becoming*, *filled* for *tilled*), typing errors (*toafys*, *laughted*, *cound*, *bacause*) and American
  spelling. They now come from the page-by-page transcription of Mead's 1906 book, with his notes and page
  numbers, like the later tractates. Compared with two scans of the book (archive.org `thricegreatesthe02hermuoft` and
  `MeadGRSThriceGreatestHermesVolII1906`): no word where both scans agree against the text, apart from scanning errors.
* **Hermetica: two missing pieces added.** XVIII, *The Encomium of Kings*, and Mead's page for (II.) *The General Sermon*,
  of which only the title survives.
* **Nag Hammadi: 41 translator's notes restored** in III,2 / IV,2 (16), VII,1 (10), VII,3 (2) and XI,3 (13). The other
  pages always had their notes; here the notes and their numbers had been left out.
* **842 broken links fixed** (368 in the Hermetica, 474 in the Pistis Sophia, among them its whole table of contents).
  They were written `HREF` in capitals, and the link check of 15 December only looked for `href`.
* **Slips of the web transcriptions: 110 readings corrected to the printed books.** Each was read on the page images of the
  book, not only in machine-read text. They are listed one by one in `print-corrections.js`; the build stops if one no longer fits.
  * *Pistis Sophia*, Mead 1921 (39). In the text: ch. 6 *Fulness,.*; 7 *hi soul* (his), *ruler* (rulers); 41 *eon* (æon);
    46 *therefore fore*; 55 *emanation* (emanations); 57 *thoroughly* (throughly); 63 *Light., and*; 77 *moons* (æons);
    82 and 95 *Booth* (sooth); 102 *al!* (all), *care* (cares); 104 *be-ginning*; 111 *ceaseth* (casteth); 117 *sine* (sins);
    122 *cloth* (doth); 140 *Ethiopian* (Æthiopian); 144 *coons* (æons), *Ameute* (Amente); 147 *peons* (æons). The rest are in
    the margin notes, the contents, the introduction and the German titles of the bibliography.
  * *Hymn of the Pearl*, Wright 1871 (47). One sentence was missing: *Up and arise from thy sleep, and listen to the words of
    our letter!* Among the others: *lumber* (slumber), *gain* (again), *treasures* (treasurers), *in his abode* (around his
    abode), *asserted itself* (asserted its nature), American spellings.
  * *Hymn of the Pearl*, Mead 1908 (21). A word was missing in line 77 (*I saw it all in all of me*). The web copy had put
    other place names for Mead's *Gīlān*, *Ganzāk*, *Kūshān* and *Sarbūg*, and had broken letters (*Maish~ n*, *B~ bel-land*).
  * *Fragments of a Faith Forgotten* (3): *path regard* (hath), *front the realms* (from), *Resell* (Resch).
  * Misprints of the books themselves stay (*thoughout*, *Irenacus*). Two exceptions: the *Pistis Sophia* pages keep the
    transcriber's correction of four doubled or misspelt words (*For for*, *the the* twice, *doctines*), and Mead's date
    *154-122* for Bardaisan is given as 154-222.
* **Pistis Sophia: thirteen marginal notes** ran into the words beside them (*there shouldHow the Vesture*); they are now set
  apart.
* **"[paragraph continues]" removed** from the Mead pages. The web transcribers added it at page breaks; it is not in
  the books. Sentences cut in two by a page break are joined again, with the page number inside the line.
* **King James Bible: psalm titles** are upright, so the words the translators supplied (*A Psalm*) show in italics
  as they do everywhere else. No letter changed.
* **Apocryphon of John (II,1, III,1, IV,1):** the pages linked to photograph galleries that were empty. They now say
  that those photographs are not on the site.
* Smaller: a stray `<r/>` in II,7; `&mdash;` shown as code in four page titles; the Coptic postscript listed after Book 4
  instead of before Book 1; `download.html` added to the sitemap; the README described old sources and linked to the
  old release.

Checked, and nothing to change:
* King James Bible: 31,102 verses, every letter and italic equal to `TEXT-PCE.txt`, to the publisher's database file and to
  the publisher's typeset edition (`KJB-PCE-RTF.rtf`). The typeset edition also prints hyphens in 758 places (*Beth-el*),
  the letter æ in names such as *Judæa*, and square brackets round *but* in 1 John 2:23, which the plain text file writes as
  *Bethel*, *Judaea* and *(but)*. The site follows the plain text file.
* Apocrypha 5,720 verses; Nag Hammadi 11,539 lines and notes; Books of Jeu; Coptic Pistis Sophia: equal to their source files.
* Bruce Codex: equal to its source, and word for word the same as the Project Gutenberg edition (no. 30799).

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

## 2. Apocrypha: new source, corrected to the 1769 Oxford text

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

The Apocrypha is now built from the eBible USFM files (`_src/apocrypha-kjv/`), **corrected to the 1769 Oxford
text** wherever eBible departs from it.

**Why corrections were needed.** The Pure Cambridge Edition has no Apocrypha, so the authority for these
books is the 1769 Oxford text of Benjamin Blayney. eBible's file (like Gutenberg's and the old source, which
share its ancestry) was compared word by word and mark by mark with Wikisource's transcription of the 1769
Oxford edition. They differ in 369 verses. Wikisource's transcription has slips of its own, so **each
disputed word was settled by a printed witness**: the scanned Oxford University Press *Apocrypha according
to the Authorised Version* (1900), archive.org `apocryphaaccord00oxfo`, searched with the surrounding words.

What eBible had wrong, for example:

| Kind | Examples |
|---|---|
| Dropped words | Ecclus 5:1 *Set thy heart* for *Set **not** thy heart*; 2 Esdras 14:4 *Sinai*; Tobit 14:3 *six*; Judith 11:13 *the corn, and*; 2 Macc 8:23 *he joined battle with Nicanor* |
| Changed words | Ecclus 11:17 *ungodly* for *godly*; Ecclus 49:15 *a young man born like Joseph* for *a man born like unto Joseph*; 2 Macc 6:6 *fasts* for *feasts*; 2 Esdras 5:36 *dross* for *drops*; Judith 7:14 *fire* for *famine*; 1 Macc 14:35 *sang* for *seeing* |
| Misprints | *husbundry*, *inhibitants*, *fugatives*, *gal*, *aforersaid*, *Ludas*, *iniquites*, *cites*, Sirach prologue *called home a again* |
| Modernised names and forms | *Joppa* for *Joppe*, *Gazera* for *Gazara*, *Artexerxes* for *Artaxerxes*, *betrayer* for *bewrayer*, *fruit* for *bruit*, *Antiochus* for *Antiochis* (the concubine), *Israel* for *Isdael* and *Ismael* |
| Punctuation | 272 marks, mostly commas the 1769 text has and eBible lost |

**Result.** 541 places corrected: 313 verses in their wording, the rest in punctuation only, and the
Sirach prologue. Every correction is in the file `apocrypha-1769-corrections.json`, with:
* the verse;
* eBible's exact text and the corrected text;
* the evidence.

The build applies a correction only if the eBible verse still reads exactly as recorded, and stops
otherwise. No other letter is touched.

Kept as eBible has them, because the Oxford print agrees with eBible against Wikisource:
* *feastdays*, *expences*, *dwellingplace*, *chariotman*, *counsellor*, *fulfil*, *fulness*, *skilful*.
* The verse division of Ecclus 44:22–23.

Where the Oxford print could not confirm a punctuation mark (43 places, e.g. where OCR turns commas
into full stops), eBible's mark is kept; the list is in the audit folder
(`apocrypha_punctuation_not_changed.txt`).

Also: *The Letter of Jeremiah* is printed as Baruch chapter 6, as in the KJV. *The Song of the Three
Holy Children* replaces the former "Prayer of Azariah" label. Ecclesiasticus keeps both prologues.

Checked: 15 books, 5,720 of 5,720 verses identical to the eBible USFM with the recorded corrections applied.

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

## 8. Downloads page and release files

* The downloads page linked to the zip files of release v1.0.2 (12 December), which predate all of
  the above. It now names the current release and gives its file sizes; both are read from `release.json`.
  The page and its shelf counts are generated by the build. A `SHA256SUMS.txt` file lets anyone check
  their copy.
* `make-release.py` builds the two zip files with `index.html` at the top level: unzip it and open it.
  * `freeandopenbible-full.zip` has every page and photograph, plus a `_source/` folder with build.js,
    CHANGES, README, LICENSE and the Apocrypha correction table.
  * `release-text.zip` is the same without the photographs.

## 9. The Bruce Codex (new): Lamplugh's *Gnôsis of the Light*, 1918

* New page `gnostic/bruce-codex.html`: the untitled treatise of the Codex Brucianus in F. Lamplugh's
  translation (London: Watkins, 1918). It has the title page, frontispiece, epigraph, introduction
  (pp. 7–19), translation (pp. 21–62) and notes (pp. 63–89), with nothing left out.
* Source: the archive.org scan `1918-lamplugh-the-gnosis-of-light-codex-brucianus` (University of
  California copy, digitised by Google). The OCR was not trusted. Every page was read against the page
  image and corrected by hand, and four badly read pages were retyped in full. The proofread text,
  line for line as printed, is `sources/bruce-lamplugh-1918.txt`, with a page marker per printed page.
* Corrections to the OCR, all checked against the scan, include:
  * Greek letters restored: ΑΑΑ ΗΗΗ ΕΕΕ ΙΙΙ ΟΟΟ ΥΥΥ ΩΩΩ; ΑΩ; ΧΜΓ; ΕΙϹ ΘΕΟΣ.
  * Accents restored: Plêrôma, Gnôsis, Sêtheus, Prôtogennêtôr, Barbêlô, Èlêlthêth, Ôroiaêl.
  * ÏAÔ is printed with a diaeresis. A low-resolution reading of Ĭ was corrected after checking the
    full-size scan.
  * Æ/æ: "Æon" and "æon" are both used in the print, and each place follows the page.
  * Italics restored (*Cp.*, *locus classicus*, *Ray of the Divine Darkness*), and verse numbers set
    raised (John 17<sup>16</sup>, Ps. 104<sup>1, 2</sup>).
* Kept as printed, not corrected: "Irenacus" (p. 13), "was, good" (p. 45), "darkness] of" (p. 54), and
  the mixed lunate Ϲ in ΕΙϹ ΘΕΟΣ (p. 86). A reader's pencilled χ marks in the margins of the scanned
  copy are not part of the book and are left out.
* Layout only, no word changed:
  * Lines are joined into paragraphs. An end-of-line hyphen is dropped when it only breaks a word
    (investi-gations), and kept when the word is a compound found elsewhere in the book, or is a name
    (Alone-begotten, Beyond-the-Deeps, That-which-really-is, super-lucent, pre-existent).
  * Straight quotes from the OCR become the curly quotes of the print, and the space 1918 printers put
    before ; : ? ! and inside quotation marks is closed up.
  * Running heads, page numbers, the printer's imprint and the scanner's stamps are left out. The
    printed page numbers are shown in brackets instead.
  * The frontispiece is the scanned drawing, cropped to the figure; its caption is set as text.

## 10. The Books of Jeu (new): Mead's summary, 1906

* New page `gnostic/books-of-jeu.html`: G. R. S. Mead's "Summary of the Fragments of the Book of the
  Great Logos according to the Mystery" from *Fragments of a Faith Forgotten*, 2nd ed. (London, 1906),
  pp. 518–546, in full. It ends on p. 546; the next section, "Selections from the Untitled Apocalypse",
  begins on p. 547 and is not part of it (the full Untitled Apocalypse is on the Bruce Codex page).
* Source: the archive.org scan `fragmentsoffaith00meaduoft` (University of Toronto copy). Every page was
  read against the page image and corrected by hand. The proofread text, line for line as printed, with
  a page marker per printed page and each marginal note at the line it stands beside, is
  `sources/jeu-mead-1906.txt`.
* Corrections to the OCR, all checked against the scan, include:
  * Macrons restored as printed: Plērōma, Barbēlō, Sabaōth, Iabraōth, Iaō, Ōmega.
  * Æ and æ restored (Æon, Chaldæan, æther), and Greek words restored in italics (ἀγνοία, γνῶσις,
    χαρακτήρ and others).
  * The 45 marginal notes are separated from the text they were mixed into, and their wording checked.
* Kept as printed, not corrected: the closing quotation mark after "unrighteousness and ignorance."
  (p. 520), which has no opening mark, and the repeated "the the fifty-sixth" (p. 540).
* Layout only, no word changed: lines are joined into paragraphs, using the same rules for end-of-line
  hyphens as the Bruce Codex. Compounds that Mead hyphenates elsewhere are kept (store-houses,
  praise-givings, incense-offering, light-image). The space printed before ; : ? ! and inside quotation marks is
  closed up. Running heads, page numbers and the signature mark are left out. The marginal notes are set
  in small type in square brackets where they stand.

## 11. The Books of Jeu (new): Schmidt's German translation, 1905

* New page `gnostic/books-of-jeu-schmidt.html`: "Die beiden Bücher des Jeû" from Carl Schmidt,
  *Koptisch-gnostische Schriften*, Bd. 1 (Leipzig: Hinrichs, 1905), pp. 257–329, complete. It ends on
  p. 329 with Schmidt's "Schluss fehlt" (the end is lost in the manuscript). Linked from the Mead page.
* Source: the archive.org scan `koptischgnostisc01schmuoft` (University of Toronto copy). The OCR garbles
  every Greek word, so each page was typed from the page image. The text, line for line as printed, is
  `sources/jeu-schmidt-1905.txt`.
* The page is set line for line, not joined into paragraphs, because the notes under each page cite lines
  by the numbers in the margin. Both margin numbers are kept: the manuscript pages (bold) and the line
  count. Both blocks of notes under each page are kept: the Bible references and the readings.
* The 96 seal diagrams and drawn signs are cropped from the page scans (`sources/jeu-schmidt-fig/`) and
  shown where they stand, so the words and letters inside them are exactly as printed and are not retyped.
  Each printed page marker also gives the address of the page's scan.
* Typography: Greek in polytonic Unicode (Schmidt's curly ϑ is given as θ), small capitals shown as
  capitals, and letter-spacing kept. German quotation marks » « and the spelling of 1905 (giebt, Örter,
  "Ortern" without the umlaut where so printed) are left as printed.
* Kept as printed: "(θησαυρό )" on p. 292, the manuscript number printed "33" for 133 on p. 325, and
  readings Schmidt marks "(?)". Letters broken in the print are read from what remains (p. 308 βαπτίσματα).
* Uncertain readings: the long strings of mystery names (ζωζηζω…) carry small raised letters whose exact
  place over the line is hard to see in the scan. They are typed as closely as the scan allows; the scan
  address on each page is given so they can be checked.

## How it was verified

Independent scripts (not sharing code with `build.js`) compare each page with its source:
* KJV: verse by verse, exact.
* Apocrypha: verse by verse against the USFM plus the correction table; every word and mark against the
  1769 transcription and the printed Oxford text.
* Nag Hammadi and the Odes: line by line and note by note, letters only, in order.
* Aligned corpus: word by word.
* Hermetica and Pearl: letter by letter.
* Greek papyri: letter by letter against the edition XML.
* Bruce Codex and Books of Jeu: letter by letter against the proofread line-for-line sources, with
  footnotes, marginal notes and apparatus checked as separate streams.
* Photographs: magic bytes, catalogue codex, captions.
* Whole site: internal links (83,440 links, none broken) and a scan for leaked markup.

The scripts are in the audit folder `freeandopenbible-audit-2026-12-15/verifiers/`.
