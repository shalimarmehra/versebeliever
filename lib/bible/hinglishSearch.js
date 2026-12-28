import { BIBLE_BOOKS, getBookById } from "@/data/bibleBooks";
import { getHindiBookName } from "@/data/hindiBookNames";

/**
 * Hinglish & Devanagari Bible Book Aliases -> canonical bookId.
 * Covers natural phonetic spellings used across North Indian Christian reading & spoken Hindi.
 */
export const HINGLISH_BOOK_ALIASES = {
  // Old Testament
  utpatti: "genesis",
  utpati: "genesis",
  paidaish: "genesis",
  nirgaman: "exodus",
  khuruj: "exodus",
  laivyavyavastha: "leviticus",
  levyavyavastha: "leviticus",
  laivya: "leviticus",
  ginti: "numbers",
  vyavasthavivaran: "deuteronomy",
  vyavastha: "deuteronomy",
  yahoshu: "joshua",
  yoshua: "joshua",
  nyayiyon: "judges",
  nyayiyo: "judges",
  rut: "ruth",
  "1shamuel": "1-samuel",
  "1 shamuel": "1-samuel",
  shamuel: "1-samuel",
  "2shamuel": "2-samuel",
  "2 shamuel": "2-samuel",
  "1rajaon": "1-kings",
  "1 rajaon": "1-kings",
  rajaon: "1-kings",
  "2rajaon": "2-kings",
  "2 rajaon": "2-kings",
  "1itihas": "1-chronicles",
  "1 itihas": "1-chronicles",
  itihas: "1-chronicles",
  "2itihas": "2-chronicles",
  "2 itihas": "2-chronicles",
  ejra: "ezra",
  nahemyah: "nehemiah",
  nehemyah: "nehemiah",
  ester: "esther",
  ayyub: "job",
  ayub: "job",
  bhajan: "psalms",
  "bhajan sanhita": "psalms",
  "bhajan samita": "psalms",
  bhajansanhita: "psalms",
  zaboor: "psalms",
  zabur: "psalms",
  nitivachan: "proverbs",
  neetivachan: "proverbs",
  niti: "proverbs",
  neeti: "proverbs",
  amsal: "proverbs",
  sabhupdeshak: "ecclesiastes",
  sabhopdeshak: "ecclesiastes",
  sabhapdeshak: "ecclesiastes",
  shreshthgeet: "song-of-solomon",
  shreshtgeet: "song-of-solomon",
  shresthgeet: "song-of-solomon",
  yashayah: "isaiah",
  yashaya: "isaiah",
  yeshayah: "isaiah",
  ishaya: "isaiah",
  yirmayah: "jeremiah",
  yermiyah: "jeremiah",
  yirmaya: "jeremiah",
  yirmiah: "jeremiah",
  vilapgeet: "lamentations",
  vilap: "lamentations",
  yahejkel: "ezekiel",
  yehajkel: "ezekiel",
  daniyyel: "daniel",
  daniyal: "daniel",
  danial: "daniel",
  hoshe: "hosea",
  yoel: "joel",
  aamos: "amos",
  obadyah: "obadiah",
  yona: "jonah",
  yunus: "jonah",
  meeka: "micah",
  mika: "micah",
  nahoom: "nahum",
  sapanyah: "zephaniah",
  safanyah: "zephaniah",
  jakaryah: "zechariah",
  zakariya: "zechariah",
  zekaryah: "zechariah",
  malaki: "malachi",
  malaaki: "malachi",

  // New Testament
  matti: "matthew",
  mati: "matthew",
  mathew: "matthew",
  markus: "mark",
  marakus: "mark",
  marcus: "mark",
  luka: "luke",
  looka: "luke",
  luqa: "luke",
  yuhanna: "john",
  yuhana: "john",
  yohanna: "john",
  yohana: "john",
  yuhna: "john",
  prerit: "acts",
  preriton: "acts",
  "preriton ke kaam": "acts",
  prerito: "acts",
  romiyo: "romans",
  romiyon: "romans",
  romi: "romans",
  "1kurinthiyon": "1-corinthians",
  "1 kurinthiyon": "1-corinthians",
  "1korinthiyon": "1-corinthians",
  "1 korinthiyon": "1-corinthians",
  kurinthiyon: "1-corinthians",
  korinthiyon: "1-corinthians",
  "2kurinthiyon": "2-corinthians",
  "2 kurinthiyon": "2-corinthians",
  "2korinthiyon": "2-corinthians",
  "2 korinthiyon": "2-corinthians",
  galatiyon: "galatians",
  galatiyo: "galatians",
  galatiya: "galatians",
  ifisiyon: "ephesians",
  ifisiyo: "ephesians",
  ephisiyon: "ephesians",
  filippiyon: "philippians",
  filippiyo: "philippians",
  philippiyon: "philippians",
  kulussiyon: "colossians",
  kulussiyo: "colossians",
  kolossiyon: "colossians",
  "1thissalunikiyon": "1-thessalonians",
  "1 thissalunikiyon": "1-thessalonians",
  thissalunikiyon: "1-thessalonians",
  "2thissalunikiyon": "2-thessalonians",
  "2 thissalunikiyon": "2-thessalonians",
  "1timuthiyus": "1-timothy",
  "1 timuthiyus": "1-timothy",
  timuthiyus: "1-timothy",
  "2timuthiyus": "2-timothy",
  "2 timuthiyus": "2-timothy",
  teetus: "titus",
  filemon: "philemon",
  ibraaniyo: "hebrews",
  ibraniyon: "hebrews",
  ibraniyo: "hebrews",
  ibrani: "hebrews",
  yaqub: "james",
  yakoob: "james",
  yakub: "james",
  "1pataras": "1-peter",
  "1 pataras": "1-peter",
  "1patras": "1-peter",
  "1 patras": "1-peter",
  pataras: "1-peter",
  patras: "1-peter",
  "2pataras": "2-peter",
  "2 pataras": "2-peter",
  "2patras": "2-peter",
  "2 patras": "2-peter",
  "1yuhanna": "1-john",
  "1 yuhanna": "1-john",
  "2yuhanna": "2-john",
  "2 yuhanna": "2-john",
  "3yuhanna": "3-john",
  "3 yuhanna": "3-john",
  yahuda: "jude",
  yehuda: "jude",
  yehudah: "jude",
  prakashitvakya: "revelation",
  "prakashit vakya": "revelation",
  prakashit: "revelation",
  prakashan: "revelation",
  mukashafa: "revelation",
};

const HINDI_NAME_TO_BOOK_ID = new Map();
for (const book of BIBLE_BOOKS) {
  const hi = getHindiBookName(book.id);
  if (hi?.name) {
    HINDI_NAME_TO_BOOK_ID.set(hi.name.toLowerCase(), book.id);
  }
  if (hi?.shortName) {
    HINDI_NAME_TO_BOOK_ID.set(hi.shortName.replace(/\./g, "").toLowerCase(), book.id);
  }
}

export function resolveHinglishOrHindiBook(rawBookInput) {
  if (!rawBookInput || typeof rawBookInput !== "string") return null;
  const cleaned = rawBookInput.replace(/\./g, "").trim().toLowerCase().replace(/\s+/g, " ");
  if (!cleaned) return null;
  const compact = cleaned.replace(/\s+/g, "");

  const fromHindi = HINDI_NAME_TO_BOOK_ID.get(cleaned) || HINDI_NAME_TO_BOOK_ID.get(compact);
  if (fromHindi) return getBookById(fromHindi);

  const fromHinglish = HINGLISH_BOOK_ALIASES[cleaned] || HINGLISH_BOOK_ALIASES[compact];
  if (fromHinglish) return getBookById(fromHinglish);

  return null;
}

export function findMatchingBooksMultiLang(rawQuery, limit = 6) {
  const clean = String(rawQuery || "")
    .toLowerCase()
    .replace(/\./g, "")
    .trim();
  if (!clean) return [];

  const directAliasId =
    HINGLISH_BOOK_ALIASES[clean] || HINGLISH_BOOK_ALIASES[clean.replace(/\s+/g, "")];
  const matched = [];
  const seen = new Set();

  if (directAliasId) {
    const b = getBookById(directAliasId);
    if (b) {
      seen.add(b.id);
      matched.push(b);
    }
  }

  for (const [alias, bookId] of Object.entries(HINGLISH_BOOK_ALIASES)) {
    if (clean.length >= 3 && alias.includes(clean) && !seen.has(bookId)) {
      const b = getBookById(bookId);
      if (b) {
        seen.add(b.id);
        matched.push(b);
      }
    }
  }

  for (const book of BIBLE_BOOKS) {
    if (seen.has(book.id)) continue;
    const hiName = getHindiBookName(book.id)?.name?.toLowerCase() || "";
    if (
      book.name.toLowerCase().includes(clean) ||
      book.shortName.toLowerCase().includes(clean) ||
      book.apiId.toLowerCase() === clean ||
      (hiName && hiName.includes(clean))
    ) {
      seen.add(book.id);
      matched.push(book);
    }
  }

  return matched.slice(0, limit);
}

/**
 * Curated Bilingual Hinglish -> English + Hindi Devanagari Concept Map
 * Enables instant Hinglish keyword search across all 31,103 English verses & Hindi corpus.
 */
export const HINGLISH_CONCEPT_LEXICON = [
  { keys: ["dar mat", "daro mat", "mat daro", "mat ghabrao"], en: ["fear not", "be afraid", "not afraid"], hi: ["मत डर", "न डरना"] },
  { keys: ["pavitra atma", "pavitra aatma", "pavitr atma", "pak rooh"], en: ["holy spirit"], hi: ["पवित्र आत्मा"] },
  { keys: ["yeshu", "yesu", "ishu", "eeshu", "masih", "maseeh"], en: ["jesus", "christ"], hi: ["यीशु", "मसीह"] },
  { keys: ["prabhu", "prabhoo"], en: ["lord"], hi: ["प्रभु"] },
  { keys: ["parmeshwar", "parmeswar", "parmeshvar", "bhagwan", "ishwar", "khuda"], en: ["god"], hi: ["परमेश्वर"] },
  { keys: ["yahova", "yahowa", "yahweh", "jehova"], en: ["yahweh", "lord"], hi: ["यहोवा"] },
  { keys: ["pyar", "pyaar", "prem", "mohabbat", "sneh", "sneha"], en: ["love", "loved", "loves"], hi: ["प्रेम", "प्यार"] },
  { keys: ["shanti", "shaanti", "santi", "sukun", "chain", "vishram"], en: ["peace", "rest", "still"], hi: ["शान्ति", "शांति", "विश्राम"] },
  { keys: ["vishwas", "vishwaas", "viswas", "bharosa", "imaan"], en: ["faith", "believe", "trust"], hi: ["विश्वास", "भरोसा"] },
  { keys: ["asha", "aasha", "umeed", "ummeed"], en: ["hope"], hi: ["आशा"] },
  { keys: ["daya", "kripa", "krupa", "anugrah", "karuna", "rahmat"], en: ["grace", "mercy", "compassion"], hi: ["अनुग्रह", "कृपा", "दया", "करुणा"] },
  { keys: ["prarthana", "prarthna", "dua", "vinti", "binati"], en: ["pray", "prayer", "prayers"], hi: ["प्रार्थना", "विनती"] },
  { keys: ["charwaha", "charvaha", "gadariya"], en: ["shepherd"], hi: ["चरवाहा"] },
  { keys: ["udhar", "uddhar", "mukti", "najat", "bachao", "bachaya"], en: ["salvation", "save", "saved", "deliver"], hi: ["उद्धार", "बचाव"] },
  { keys: ["trankarta", "uddharak", "uddharkarta"], en: ["savior", "redeemer"], hi: ["उद्धारकर्ता", "छुड़ानेवाला"] },
  { keys: ["kshama", "maafi", "maaf"], en: ["forgive", "forgiven", "forgiveness"], hi: ["क्षमा"] },
  { keys: ["pap", "paap", "gunah", "apradh"], en: ["sin", "sins", "iniquity"], hi: ["पाप", "अपराध"] },
  { keys: ["swarg", "swarga", "jannat", "aakash", "akash"], en: ["heaven", "heavens", "heavenly"], hi: ["स्वर्ग", "आकाश"] },
  { keys: ["pavitra", "pavitr", "pavitar", "pak", "shuddh"], en: ["holy", "pure", "sanctified"], hi: ["पवित्र", "शुद्ध"] },
  { keys: ["aatma", "atma", "rooh"], en: ["spirit"], hi: ["आत्मा"] },
  { keys: ["vachan", "bachan", "kalam", "sandesh", "shastra"], en: ["word", "scripture", "gospel"], hi: ["वचन", "सुसमाचार"] },
  { keys: ["dil", "hriday", "hridaya", "man", "mann"], en: ["heart", "mind", "soul"], hi: ["मन", "हृदय"] },
  { keys: ["roshni", "jyoti", "ujala", "prakash"], en: ["light", "shine"], hi: ["ज्योति", "प्रकाश"] },
  { keys: ["andhera", "andhkaar", "andhkar"], en: ["darkness", "dark"], hi: ["अन्धकार", "अंधेरा"] },
  { keys: ["raja", "badshah", "maharaja", "rajya"], en: ["king", "kingdom"], hi: ["राजा", "राज्य"] },
  { keys: ["krus", "krush", "saliib", "balidan"], en: ["cross", "crucified", "sacrifice"], hi: ["क्रूस", "बलिदान"] },
  { keys: ["lahu", "khoon", "rakt"], en: ["blood"], hi: ["लहू", "रक्त"] },
  { keys: ["jeevan", "jivan", "zindagi", "jeevit", "jivit"], en: ["life", "live", "living", "eternal"], hi: ["जीवन", "जीवित"] },
  { keys: ["mrityu", "maut", "maran"], en: ["death", "dead", "die"], hi: ["मृत्यु"] },
  { keys: ["satya", "sach", "sachai", "sachchai"], en: ["truth", "true"], hi: ["सत्य"] },
  { keys: ["anand", "aanand", "khushi", "harsha"], en: ["joy", "rejoice", "gladness"], hi: ["आनन्द", "आनंद"] },
  { keys: ["stuti", "prashansa", "aaradhana", "aradhana", "dhanyawad"], en: ["praise", "worship", "thanksgiving"], hi: ["स्तुति", "आराधना", "धन्यवाद"] },
  { keys: ["ashish", "aashish", "ashirwad", "barkat", "dhanya"], en: ["bless", "blessed", "blessing"], hi: ["आशीष", "धन्य"] },
  { keys: ["dar", "darr", "bhay", "daro", "ghabrao"], en: ["fear", "afraid", "dismayed"], hi: ["डर", "भय"] },
  { keys: ["bal", "shakti", "taqat", "takat", "samarth", "samarthya"], en: ["strength", "strong", "power", "mighty"], hi: ["सामर्थ", "सामर्थ्य", "बल"] },
  { keys: ["sharan", "raksha", "rakhwala", "aashray", "panah"], en: ["refuge", "fortress", "shelter", "protect"], hi: ["शरण", "गढ़", "रक्षा"] },
  { keys: ["pita", "baap", "abba"], en: ["father"], hi: ["पिता"] },
  { keys: ["putra", "beta"], en: ["son"], hi: ["पुत्र"] },
  { keys: ["maata", "mata", "maa"], en: ["mother"], hi: ["माता"] },
  { keys: ["bhai", "bhaai", "bandhu"], en: ["brother", "brothers"], hi: ["भाई"] },
  { keys: ["dost", "mitra", "sakha"], en: ["friend", "friends"], hi: ["मित्र"] },
  { keys: ["dushman", "shatru"], en: ["enemy", "enemies"], hi: ["शत्रु"] },
  { keys: ["duniya", "jagat", "sansar"], en: ["world"], hi: ["जगत", "संसार"] },
  { keys: ["dharti", "prithvi", "zameen", "bhumi"], en: ["earth", "land", "ground"], hi: ["पृथ्वी", "भूमि"] },
  { keys: ["paani", "pani", "jal"], en: ["water", "waters"], hi: ["जल", "पानी"] },
  { keys: ["roti"], en: ["bread"], hi: ["रोटी"] },
  { keys: ["gyan", "buddhi", "samajh"], en: ["wisdom", "knowledge", "understanding"], hi: ["ज्ञान", "बुद्धि", "समझ"] },
  { keys: ["nyay", "dharm", "dharmikta"], en: ["righteousness", "justice", "righteous"], hi: ["धार्मिकता", "न्याय"] },
  { keys: ["changa", "changai", "shifa", "swasth"], en: ["heal", "healed", "healing"], hi: ["चंगा", "चंगाई"] },
  { keys: ["swargdoot", "farishta", "doot"], en: ["angel", "angels"], hi: ["स्वर्गदूत", "दूत"] },
  { keys: ["mahima", "gaurav"], en: ["glory", "glorious"], hi: ["महिमा"] },
  { keys: ["srishti", "rachna"], en: ["create", "creation", "created"], hi: ["सृष्टि"] },
  { keys: ["marg", "rasta", "raasta"], en: ["way", "path"], hi: ["मार्ग"] },
  { keys: ["dukh", "dard", "musibat", "kasht", "sankat", "klesh"], en: ["trouble", "sorrow", "affliction", "suffering"], hi: ["संकट", "क्लेश", "दुःख"] },
  { keys: ["subah", "bhor", "savera"], en: ["morning", "dawn"], hi: ["भोर", "प्रातः"] },
  { keys: ["raat", "ratri"], en: ["night"], hi: ["रात"] },
  { keys: ["namrata", "namra", "deen"], en: ["humble", "meek", "humility"], hi: ["नम्र", "दीन"] },
  { keys: ["dheeraj", "dhairya", "sabr"], en: ["patient", "patience", "endurance"], hi: ["धीरज"] },
  { keys: ["aag", "agni", "jwala"], en: ["fire", "flame"], hi: ["आग", "अग्नि"] },
  { keys: ["bhed", "bhedon", "jhund"], en: ["sheep", "flock"], hi: ["भेड़", "झुण्ड"] },
  { keys: ["dakh", "daakh", "dakhlata"], en: ["vine"], hi: ["दाखलता"] },
  { keys: ["phal"], en: ["fruit"], hi: ["फल"] },
  { keys: ["nadi"], en: ["river", "rivers", "streams"], hi: ["नदी"] },
  { keys: ["pahar", "parvat", "pahaad"], en: ["mountain", "mountains", "hill", "hills"], hi: ["पहाड़", "पर्वत"] },
  { keys: ["chattan", "chatan"], en: ["rock"], hi: ["चट्टान"] },
  { keys: ["aagya", "aagyaon", "hukm"], en: ["commandment", "commandments", "command"], hi: ["आज्ञा"] },
  { keys: ["vyavstha", "kanoon"], en: ["law"], hi: ["व्यवस्था"] },
  { keys: ["wada", "vaada", "pratigya"], en: ["promise", "promised", "promises"], hi: ["प्रतिज्ञा"] },
  { keys: ["sewa", "seva", "das", "sevak"], en: ["serve", "servant", "service"], hi: ["सेवा", "दास"] },
  { keys: ["mukut", "taaj"], en: ["crown"], hi: ["मुकुट"] },
  { keys: ["kavach", "dhal"], en: ["armor", "shield"], hi: ["हथियार", "ढाल"] },
  { keys: ["punarutthan", "jee utha", "jinda"], en: ["resurrection", "risen", "raised"], hi: ["पुनरुत्थान"] },
  { keys: ["shaitan", "dusht"], en: ["devil", "satan", "evil"], hi: ["शैतान", "दुष्ट"] },
];

const LEXICON_BY_KEY = new Map();
for (const entry of HINGLISH_CONCEPT_LEXICON) {
  for (const k of entry.keys) {
    LEXICON_BY_KEY.set(k.toLowerCase(), entry);
  }
}

// Phonetic Devanagari -> Romanized Hinglish lookup tables
const DEVA_VOWELS = {
  अ: "a",
  आ: "a",
  इ: "i",
  ई: "i",
  उ: "u",
  ऊ: "u",
  ऋ: "ri",
  ए: "e",
  ऐ: "ai",
  ओ: "o",
  औ: "au",
};

const DEVA_MATRAS = {
  "ा": "a",
  "ि": "i",
  "ी": "i",
  "ु": "u",
  "ू": "u",
  "ृ": "ri",
  "े": "e",
  "ै": "ai",
  "ो": "o",
  "ौ": "au",
  "ॉ": "o",
  "ॅ": "e",
};

const DEVA_CONSONANTS = {
  क: "k",
  ख: "kh",
  ग: "g",
  घ: "gh",
  ङ: "n",
  च: "ch",
  छ: "chh",
  ज: "j",
  झ: "jh",
  ञ: "n",
  ट: "t",
  ठ: "th",
  ड: "d",
  ढ: "dh",
  ण: "n",
  त: "t",
  थ: "th",
  द: "d",
  ध: "dh",
  न: "n",
  प: "p",
  फ: "ph",
  ब: "b",
  भ: "bh",
  म: "m",
  य: "y",
  र: "r",
  ल: "l",
  व: "v",
  श: "sh",
  ष: "sh",
  स: "s",
  ह: "h",
  क़: "q",
  ख़: "kh",
  ग़: "gh",
  ज़: "z",
  ड़: "d",
  ढ़: "dh",
  फ़: "f",
  य़: "y",
};

const DEVA_SIGNS = {
  "ं": "n",
  "ँ": "n",
  "ः": "h",
};

/**
 * Normalize a Romanized Hinglish string so minor spelling variations converge cleanly.
 * Examples: "shaanti" / "shanti" -> "santi", "vishwaas" / "vishwas" -> "visvas", "yeshu" -> "yesu".
 */
export function normalizeHinglishWord(word) {
  let s = String(word || "").toLowerCase().trim();
  if (!s) return "";
  s = s
    .replace(/aa+/g, "a")
    .replace(/ee+/g, "i")
    .replace(/ii+/g, "i")
    .replace(/oo+/g, "u")
    .replace(/uu+/g, "u")
    .replace(/ph/g, "f")
    .replace(/sh/g, "s")
    .replace(/q/g, "k")
    .replace(/z/g, "j")
    .replace(/w/g, "v")
    .replace(/(.)\1+/g, "$1");
  return s;
}

/**
 * Fast, deterministic Devanagari -> Romanized Hinglish transliterator for Bible verse indexing.
 */
export function devanagariToHinglish(text) {
  if (!text || typeof text !== "string") return "";
  let out = "";
  const len = text.length;

  for (let i = 0; i < len; i += 1) {
    // Handle common "ज्ञ" (j + halant + ny) conjunct as Hinglish "gy" ("gyan", "agyat")
    if (
      text[i] === "ज" &&
      text[i + 1] === "\u094d" &&
      text[i + 2] === "ञ"
    ) {
      const afterConj = text[i + 3];
      if (afterConj === "\u094d") {
        out += "gy";
        i += 3;
      } else if (DEVA_MATRAS[afterConj]) {
        out += `gy${DEVA_MATRAS[afterConj]}`;
        i += 3;
      } else {
        const atWordEnd = !afterConj || /[\s.,;:!?।"'\-\u0964\u0965]/.test(afterConj);
        out += atWordEnd ? "gy" : "gya";
        i += 2;
      }
      continue;
    }

    const ch = text[i];
    if (DEVA_VOWELS[ch]) {
      out += DEVA_VOWELS[ch];
      continue;
    }

    if (DEVA_CONSONANTS[ch]) {
      const next = text[i + 1];
      let base = DEVA_CONSONANTS[ch];
      // Support nukta dot \u093c
      let offset = 1;
      if (next === "\u093c") {
        if (ch === "ज") base = "z";
        else if (ch === "फ") base = "f";
        offset = 2;
      }
      const after = text[i + offset];
      if (after === "\u094d") {
        // Halant suppresses inherent vowel
        out += base;
        i += offset;
      } else if (DEVA_MATRAS[after]) {
        out += base + DEVA_MATRAS[after];
        i += offset;
      } else {
        // Append inherent schwa except at word end when word already has a stem
        const atWordEnd = !after || /[\s.,;:!?।"'\-\u0964\u0965]/.test(after);
        out += atWordEnd ? base : `${base}a`;
        if (offset === 2) i += 1;
      }
      continue;
    }

    if (DEVA_MATRAS[ch]) {
      out += DEVA_MATRAS[ch];
      continue;
    }
    if (DEVA_SIGNS[ch]) {
      out += DEVA_SIGNS[ch];
      continue;
    }
    if (/[\sA-Za-z0-9]/.test(ch)) {
      out += ch.toLowerCase();
    } else if (/[.,;:!?।\-]/.test(ch)) {
      out += " ";
    }
  }

  return out
    .split(/\s+/)
    .filter(Boolean)
    .map((tok) => normalizeHinglishWord(tok))
    .join(" ");
}

/**
 * Collapse non-leading schwa 'a' characters on >=5 char Hinglish words
 * so "parmesvar" == "paramesvar" and "charvaha" == "charavaha".
 */
export function collapseHinglishSchwa(word) {
  const s = normalizeHinglishWord(word);
  if (s.length < 5) return s;
  const firstVowel = s.search(/[aeiou]/);
  if (firstVowel === -1) return s;
  const head = s.slice(0, firstVowel + 1);
  const tail = s.slice(firstVowel + 1).replace(/a/g, "");
  return `${head}${tail}`;
}

export const HINGLISH_CONNECTOR_WORDS = new Set([
  "ka",
  "ke",
  "ki",
  "ko",
  "se",
  "mein",
  "pe",
  "hai",
  "hain",
  "tha",
  "thi",
  "aur",
  "bhi",
  "mat",
  "nahi",
  "karo",
  "kare",
  "hoon",
]);

/**
 * Expand a query string or single term with Hinglish -> English & Devanagari concepts.
 */
export function expandHinglishQuery(rawQuery) {
  const clean = String(rawQuery || "").trim().toLowerCase();
  if (!clean) {
    return {
      isHinglishDetected: false,
      matchedConcepts: [],
      termExpansions: new Map(),
      ignoredConnectors: new Set(),
      allHighlightTerms: [],
    };
  }

  const matchedConcepts = [];
  const seenLabels = new Set();
  const termExpansions = new Map();
  const highlightSet = new Set();

  let remainingText = clean.replace(/["'.,;:!?]/g, " ").replace(/\s+/g, " ").trim();

  // Check multi-word Hinglish concept phrases first (e.g. "pavitra atma", "dar mat", "parmeshwar ka prem")
  for (const entry of HINGLISH_CONCEPT_LEXICON) {
    for (const k of entry.keys) {
      if (!k.includes(" ")) continue;
      const idx = ` ${remainingText} `.indexOf(` ${k} `);
      if (idx !== -1) {
        const label = `${k} → ${entry.en[0]} · ${entry.hi[0]}`;
        if (!seenLabels.has(label)) {
          seenLabels.add(label);
          matchedConcepts.push(label);
        }
        const phraseCandidates = new Set([...entry.en, ...entry.hi]);
        termExpansions.set(k, Array.from(phraseCandidates));
        for (const en of entry.en) highlightSet.add(en);
        for (const hi of entry.hi) highlightSet.add(hi);
        remainingText = ` ${remainingText} `.replace(` ${k} `, " ").replace(/\s+/g, " ").trim();
      }
    }
  }

  const rawTokens = remainingText ? remainingText.split(/\s+/).filter(Boolean) : [];

  for (const tok of rawTokens) {
    const direct = LEXICON_BY_KEY.get(tok);
    const normalized = normalizeHinglishWord(tok);
    const entry = direct || LEXICON_BY_KEY.get(normalized);
    const candidates = new Set([tok, normalized]);

    if (entry) {
      const label = `${tok} → ${entry.en[0]} · ${entry.hi[0]}`;
      if (!seenLabels.has(label)) {
        seenLabels.add(label);
        matchedConcepts.push(label);
      }
      for (const en of entry.en) {
        candidates.add(en);
        highlightSet.add(en);
      }
      for (const hi of entry.hi) {
        candidates.add(hi);
        highlightSet.add(hi);
      }
    }

    termExpansions.set(tok, Array.from(candidates));
  }

  // Only treat grammatical connectors ("ka", "ke", "ki", etc.) as skippable when a Hinglish concept is present
  const ignoredConnectors = new Set();
  if (matchedConcepts.length > 0) {
    for (const tok of rawTokens) {
      if (HINGLISH_CONNECTOR_WORDS.has(tok) && !LEXICON_BY_KEY.has(tok)) {
        ignoredConnectors.add(tok);
      }
    }
  }

  return {
    isHinglishDetected: matchedConcepts.length > 0,
    matchedConcepts,
    termExpansions,
    ignoredConnectors,
    allHighlightTerms: Array.from(highlightSet),
  };
}
