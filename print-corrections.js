// Slips of the web transcriptions, corrected to the printed books.
// Every entry was read on the page images of the printed book (archive.org), not from machine-read text.
// Form: [wrong reading in the source file, reading of the printed book].
// A wrong reading must stand in its source exactly once, or the build stops: a changed source can never pass unseen.

function toPrint(html, pairs, label) {
  for (const [wrong, right] of pairs || []) {
    // one space in the table stands for any run of white space in the source
    const re = new RegExp(wrong.split(/\s+/).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("\\s+"), "g");
    const n = (html.match(re) || []).length;
    if (n !== 1) throw new Error(label + ": correction matches " + n + " times: " + wrong);
    html = html.replace(re, () => right);
  }
  return html;
}

// G. R. S. Mead, Pistis Sophia (London, 1921). Scan: pistissophiagnos1921mead
const PISTIS_SOPHIA = {
  "ps001.htm": [
    ["power of Sell-willed", "power of Self-willed"],
    ["glory of the thirteenth Hon", "glory of the thirteenth &aelig;on"]
  ],
  "ps003.htm": [["The Twelve Eons.", "The Twelve &AElig;ons."]],
  "ps004.htm": [
    ["System des Ruches", "System des Buches"],
    ["'Pistil Sophia,'", "'Pistis Sophia,'"],
    ["V. eel. VI.", "V. vel. VI."],
    ["Bin vorirenaeisches", "Ein vorirenaeisches"],
    ["two Jell Books", "two Je&ucirc; Books"],
    ["Hippolytus and seine Zeit", "Hippolytus und seine Zeit"],
    ["Anf&auml;nge and Aussichten", "Anf&auml;nge und Aussichten"],
    ["Christenthums and der", "Christenthums und der"],
    ["Christenthum and die christliche", "Christenthum und die christliche"],
    ["Iren&auml;us and seine Quelle", "Iren&auml;us und seine Quelle"],
    ["Pistis Sophia and die in", "Pistis Sophia und die in"]
  ],
  "ps008.htm": [["Jesus deseendeth", "Jesus descendeth"]],
  "ps010.htm": [["right up to the Fulness,. both", "right up to the Fulness, both"]],
  "ps011.htm": [
    ["took hi soul", "took his soul"],
    ["soul of the ruler which", "soul of the rulers which"]
  ],
  "ps045.htm": [["emanations of my eon", "emanations of my &aelig;on"]],
  "ps050.htm": [["therefore fore will", "therefore will"]],
  "ps059.htm": [["powers of his emanation be", "powers of his emanations be"]],
  "ps061.htm": [["<A HREF=\"errata.htm#1\">thoroughly</A> from", "throughly from"]],
  "ps068.htm": [["Treasury of the Light., and", "Treasury of the Light, and"]],
  "ps071.htm": [["emanations of Sell-willed", "emanations of Self-willed"]],
  "ps082.htm": [["to the twelve moons.", "to the twelve &aelig;ons."]],
  "ps087.htm": [["word in Booth", "word in sooth"]],
  "ps100.htm": [["I have in Booth", "I have in sooth"]],
  "ps107.htm": [
    ["they have been in al! the sins", "they have been in all the sins"],
    ["therein and all its care and", "therein and all its cares and"]
  ],
  "ps109.htm": [["from the be-ginning onwards", "from the beginning onwards"]],
  "ps116.htm": [["and ceaseth her light-power", "and casteth her light-power"]],
  "ps122.htm": [["all the sine", "all the sins"]],
  "ps127.htm": [["then cloth she", "then doth she"]],
  "ps145.htm": [
    ["Of Ariouth the Ethiopian", "Of Ariouth the &AElig;thiopian"],
    ["dwellings of Ariouth the Ethiopian", "dwellings of Ariouth the &AElig;thiopian"]
  ],
  "ps149.htm": [
    ["into the coons", "into the &aelig;ons"],
    ["below into Ameute", "below into Amente"]
  ],
  "ps152.htm": [
    ["into the peons", "into the &aelig;ons"],
    ["man who path not", "man who hath not"]
  ]
};

// G. R. S. Mead, Fragments of a Faith Forgotten. Scan: fragmentsoffaith00meaduoft
const FRAGMENTS = {
  "mead-fff44.htm": [["Good Father path regard", "Good Father hath regard"]],
  "mead-fff72.htm": [
    ["made by Resell,", "made by Resch,"],
    ["I am front the realms", "I am from the realms"]
  ]
};

// G. R. S. Mead, The Hymn of the Robe of Glory (London, 1908), pages 10-24.
// Scan: MeadGRSEchoesFromTheGnosisVolXTheHymnOfTheRobeOfGlory1908
const PEARL_MEAD = [
  ["Archibishop", "Archbishop"],
  // the printed book has the misprint "154-122"
  ["Bardaisan (<em>Bardaiṣān</em>, also Latinized as Bardesanes, 154-222", "Bardaiṣān (Gk. <em>Bardēsánēs</em>, 154-222"],
  ["pointing to Bardaisan as", "pointing to Bardaiṣān as"],
  ["Bardais<font face=\"WP MultinationalA Roman\">~</font>n", "Bardaiṣān"],
  ["but Bardaisan subsequently", "but Bardaiṣān subsequently"],
  ["life of Bardaisan himself", "life of Bardaiṣān himself"],
  ["Beth-Ellaya,", "Gīlān,"],
  ["Gazak the Great,", "Ganzāk the Great,"],
  ["K&atilde;shan.", "Kūshān."],
  ["borders of Maish~ n,", "borders of Maishān,"],
  ["reached the Land of Babel,", "reached the Land of Bābel,"],
  ["walls of Sarb&atilde;g.", "walls of Sarbūg."],
  ["an arise from thy sleep", "and arise from thy sleep"],
  ["Children of Babel,", "Children of Bābel,"],
  ["Daimons of Sarb&atilde;g.", "Daimons of Sarbūg."],
  ["in letter of red", "in letters of red"],
  ["through Sarb&atilde;g I passed", "through Sarbūg I passed"],
  ["B~ bel-land", "Bābel-land"],
  ["unto Maishan the Great", "unto Maishān the Great"],
  ["saw it in all of me", "saw it all in all of me"],
  ["Heights of Hyrcania", "Heights of Hyrcānia"]
];

// William Wright, Apocryphal Acts of the Apostles, volume II (London, 1871), pages 238-245.
// Scan: apocryphalactsa02wriggoog
const PEARL_WRIGHT = [
  ["Judas Thomas the Apostle</h3>", "Judas Thomas the Apostle in the country of the Indians</h3>"],
  ["from the East, our home,", "from the East our home"],
  ["gold of Beth-Ellaya,", "gold of Beth-ʿEllāyē,"],
  ["Beth-Kashan,", "Beth-Ḳāshān;"],
  ["they made for me,", "they had made for me,"],
  ["there being two guardians", "there being with me two guardians"],
  ["Maishan,", "Maishān,"],
  ["walls of Sarbug.", "walls of Sarbūg."],
  ["dwelt in his abode", "dwelt around his abode"],
  ["should lumber", "should slumber"],
  ["was single and alone", "was single and was alone"],
  ["became strange", "become strange"],
  ["and Oriental,", "an Oriental,"],
  ["and associate with", "an associate with"],
  ["some way other or another", "some way or other"],
  ["gave their food", "gave me their food"],
  ["I forget that", "I forgot that"],
  ["all this things that befell", "all these things that befel"],
  ["and proclamation was", "and a proclamation was"],
  ["our gate [kingdom],", "our gate (<i>i.e.</i>, palace or residence),"],
  // the web copy leaves this sentence out
  ["in Egypt, greeting! <br>", "in Egypt, greeting! <br>\nUp and arise from thy sleep, <br>\nand listen to the words of our letter! <br>"],
  ["thou was sent", "thou wast sent"],
  ["and thy brother, our viceroy", "and with thy brother, our viceroy"],
  ["demons of Sarbug.", "demons of Sarbūg."],
  ["alight beside", "alighted beside"],
  ["the words of my letter.", "the words of my letter written."],
  ["asserted itself", "asserted its nature"],
  ["loud breathing serpent", "loud-breathing serpent"],
  ["hushed him asleep", "hushed him to sleep"],
  ["and the of my mother", "and of my mother"],
  ["our home in the East", "our home the East"],
  ["Sarbug;", "Sarbūg;"],
  ["great Maisan,", "great Maishān,"],
  ["Rantha and Reken(?)", "Rāmthā and Rĕḳen (?)"],
  ["their treasures,", "their treasurers,"],
  ["I to received", "I too received"],
  ["yet gain one", "yet again one"],
  ["glorious colors", "glorious colours"],
  ["varied in color.", "varied in colour."],
  ["skillfully", "skilfully"],
  ["his labors", "his labours"],
  ["urged me too run", "urged me too to run"],
  ["beauty of its colors", "beauty of its colours"],
  ["and the gate of his", "and at the gate of his"],
  ["praised him.", "praise him."],
  ["The Hymn of Judas Thomas the Apostles,", "The hymn of Judas Thomas the Apostle,"],
  ["spake in prison,", "spake in the prison,"]
];

module.exports = { toPrint, PISTIS_SOPHIA, FRAGMENTS, PEARL_MEAD, PEARL_WRIGHT };
