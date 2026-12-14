/**
 * Verified Bible Translation Management Registry
 *
 * Translation identifiers match the Free Use Bible API (bible.helloao.org) directory.
 * Only verified Public Domain / freely redistributable translations are enabled.
 */

export const DEFAULT_TRANSLATION_ID = "ENGWEBP";
export const HINDI_TRANSLATION_ID = "HINIRV";

export const VERIFIED_TRANSLATIONS = [
  {
    id: "ENGWEBP",
    apiId: "ENGWEBP",
    name: "World English Bible",
    englishName: "World English Bible",
    abbreviation: "WEB",
    shortName: "WEB",
    language: "eng",
    languageName: "English",
    textDirection: "ltr",
    license: "Public Domain",
    licenseDetails: {
      publicDomain: true,
      attribution: "not-required",
      commercialUse: "allowed",
      derivatives: "allowed",
      copyleft: false,
    },
    copyright: "Public Domain — Dedicated to the Public Domain (World English Bible, eBible.org engwebp).",
    licenseUrl: "https://ebible.org/Scriptures/details.php?id=engwebp",
    website: "https://ebible.org/Scriptures/details.php?id=engwebp",
    description: "Modern, clear English public-domain translation across all 66 canonical books.",
    numberOfBooks: 66,
    totalNumberOfChapters: 1189,
    totalNumberOfVerses: 31103,
    availability: {
      status: "available",
      hasCompleteLocal: true,
      remoteApi: true,
      isDefault: true,
    },
  },
  {
    id: "BSB",
    apiId: "BSB",
    name: "Berean Standard Bible",
    englishName: "Berean Standard Bible",
    abbreviation: "BSB",
    shortName: "BSB",
    language: "eng",
    languageName: "English",
    textDirection: "ltr",
    license: "Public Domain",
    licenseDetails: {
      publicDomain: true,
      attribution: "not-required",
      commercialUse: "allowed",
      derivatives: "allowed",
      copyleft: false,
    },
    copyright: "Public Domain — Berean Standard Bible (CC0 / Public Domain dedication, berean.bible).",
    licenseUrl: "https://berean.bible/",
    website: "https://berean.bible/",
    description: "Contemporary literal-idiomatic balance released freely into the public domain.",
    numberOfBooks: 66,
    totalNumberOfChapters: 1189,
    totalNumberOfVerses: 31086,
    availability: {
      status: "api",
      hasCompleteLocal: false,
      remoteApi: true,
      isDefault: false,
    },
  },
  {
    id: "eng_asv",
    apiId: "eng_asv",
    name: "American Standard Version (1901)",
    englishName: "American Standard Version (1901)",
    abbreviation: "ASV",
    shortName: "ASV",
    language: "eng",
    languageName: "English",
    textDirection: "ltr",
    license: "Public Domain",
    licenseDetails: {
      publicDomain: true,
      attribution: "not-required",
      commercialUse: "allowed",
      derivatives: "allowed",
      copyleft: false,
    },
    copyright: "Public Domain — American Standard Version (1901), eBible.org eng-asv.",
    licenseUrl: "https://ebible.org/Scriptures/details.php?id=eng-asv",
    website: "https://ebible.org/Scriptures/details.php?id=eng-asv",
    description: "Classic 1901 formal-equivalence English revision in the public domain.",
    numberOfBooks: 66,
    totalNumberOfChapters: 1189,
    totalNumberOfVerses: 31102,
    availability: {
      status: "api",
      hasCompleteLocal: false,
      remoteApi: true,
      isDefault: false,
    },
  },
  {
    id: "eng_kjv",
    apiId: "eng_kjv",
    name: "King James (Authorized) Version",
    englishName: "King James Version",
    abbreviation: "KJV",
    shortName: "KJAV",
    language: "eng",
    languageName: "English",
    textDirection: "ltr",
    license: "Public Domain",
    licenseDetails: {
      publicDomain: true,
      attribution: "not-required",
      commercialUse: "allowed",
      derivatives: "allowed",
      copyleft: false,
    },
    copyright: "Public Domain — Authorized King James Version (eBible.org eng-kjv2006).",
    licenseUrl: "https://ebible.org/Scriptures/details.php?id=eng-kjv2006",
    website: "https://ebible.org/Scriptures/details.php?id=eng-kjv2006",
    description: "Historic 1611/1769 literary English translation in the public domain.",
    numberOfBooks: 66,
    totalNumberOfChapters: 1189,
    totalNumberOfVerses: 31102,
    availability: {
      status: "api",
      hasCompleteLocal: false,
      remoteApi: true,
      isDefault: false,
    },
  },
  {
    id: "eng_webpb",
    apiId: "eng_webpb",
    name: "World English Bible British Edition",
    englishName: "World English Bible British Edition",
    abbreviation: "WEBBE",
    shortName: "WEBBE",
    language: "eng",
    languageName: "English",
    textDirection: "ltr",
    license: "Public Domain",
    licenseDetails: {
      publicDomain: true,
      attribution: "not-required",
      commercialUse: "allowed",
      derivatives: "allowed",
      copyleft: false,
    },
    copyright: "Public Domain — World English Bible British Edition (eBible.org engwebpb).",
    licenseUrl: "https://ebible.org/Scriptures/details.php?id=engwebpb",
    website: "https://ebible.org/Scriptures/details.php?id=engwebpb",
    description: "World English Bible formatted with British spelling conventions.",
    numberOfBooks: 66,
    totalNumberOfChapters: 1189,
    totalNumberOfVerses: 31103,
    availability: {
      status: "api",
      hasCompleteLocal: false,
      remoteApi: true,
      isDefault: false,
    },
  },
  {
    id: "eng_webu",
    apiId: "eng_webu",
    name: "World English Bible Updated",
    englishName: "World English Bible Updated",
    abbreviation: "WEBU",
    shortName: "WEBU",
    language: "eng",
    languageName: "English",
    textDirection: "ltr",
    license: "Public Domain",
    licenseDetails: {
      publicDomain: true,
      attribution: "not-required",
      commercialUse: "allowed",
      derivatives: "allowed",
      copyleft: false,
    },
    copyright: "Public Domain — World English Bible Updated Edition (eBible.org engwebu).",
    licenseUrl: "https://ebible.org/Scriptures/details.php?id=engwebu",
    website: "https://ebible.org/Scriptures/details.php?id=engwebu",
    description: "Updated World English Bible retaining the covenant name Yahweh.",
    numberOfBooks: 66,
    totalNumberOfChapters: 1189,
    totalNumberOfVerses: 31103,
    availability: {
      status: "api",
      hasCompleteLocal: false,
      remoteApi: true,
      isDefault: false,
    },
  },
  {
    id: "eng_bbe",
    apiId: "eng_bbe",
    name: "Bible in Basic English",
    englishName: "Bible in Basic English",
    abbreviation: "BBE",
    shortName: "BBE",
    language: "eng",
    languageName: "English",
    textDirection: "ltr",
    license: "Public Domain",
    licenseDetails: {
      publicDomain: true,
      attribution: "not-required",
      commercialUse: "allowed",
      derivatives: "allowed",
      copyleft: false,
    },
    copyright: "Public Domain — Bible in Basic English (eBible.org engBBE).",
    licenseUrl: "https://ebible.org/Scriptures/details.php?id=engBBE",
    website: "https://ebible.org/Scriptures/details.php?id=engBBE",
    description: "Simple 1,000-word vocabulary English translation ideal for accessible reading.",
    numberOfBooks: 66,
    totalNumberOfChapters: 1189,
    totalNumberOfVerses: 31102,
    availability: {
      status: "api",
      hasCompleteLocal: false,
      remoteApi: true,
      isDefault: false,
    },
  },
  {
    id: "eng_ylt",
    apiId: "eng_ylt",
    name: "Young's Literal Translation",
    englishName: "Young's Literal Translation",
    abbreviation: "YLT",
    shortName: "YLT",
    language: "eng",
    languageName: "English",
    textDirection: "ltr",
    license: "Public Domain",
    licenseDetails: {
      publicDomain: true,
      attribution: "not-required",
      commercialUse: "allowed",
      derivatives: "allowed",
      copyleft: false,
    },
    copyright: "Public Domain — Young's Literal Translation (1898, eBible.org engylt).",
    licenseUrl: "https://ebible.org/Scriptures/details.php?id=engylt",
    website: "https://ebible.org/Scriptures/details.php?id=engylt",
    description: "Strictly literal rendering preserving Hebrew and Greek tense structures.",
    numberOfBooks: 66,
    totalNumberOfChapters: 1189,
    totalNumberOfVerses: 31102,
    availability: {
      status: "api",
      hasCompleteLocal: false,
      remoteApi: true,
      isDefault: false,
    },
  },
  {
    id: "HINIRV",
    apiId: "HINIRV",
    name: "इंडियन रिवाइज्ड वर्जन (हिन्दी)",
    englishName: "Hindi Indian Revised Version Bible",
    abbreviation: "IRV",
    shortName: "IRV",
    language: "hin",
    languageName: "Hindi",
    textDirection: "ltr",
    license: "CC BY-SA 4.0",
    licenseDetails: {
      publicDomain: false,
      attribution: "required",
      commercialUse: "allowed",
      derivatives: "allowed",
      copyleft: true,
    },
    copyright:
      "CC BY-SA 4.0 — Hindi Indian Revised Version (Bridge Connectivity Solutions / eBible.org hin2017).",
    licenseUrl: "https://ebible.org/Scriptures/details.php?id=hin2017",
    website: "https://ebible.org/Scriptures/details.php?id=hin2017",
    description:
      "Clear modern Hindi translation (Devanagari) across all 66 canonical books.",
    numberOfBooks: 66,
    totalNumberOfChapters: 1189,
    totalNumberOfVerses: 31104,
    availability: {
      status: "api",
      hasCompleteLocal: false,
      remoteApi: true,
      isDefault: false,
    },
  },
];

export const VERIFIED_TRANSLATION_MAP = Object.fromEntries(
  VERIFIED_TRANSLATIONS.map((t) => [t.id, t])
);

const TRANSLATION_ALIASES = {
  web: "ENGWEBP",
  engwebp: "ENGWEBP",
  "world english bible": "ENGWEBP",
  bsb: "BSB",
  asv: "eng_asv",
  eng_asv: "eng_asv",
  kjv: "eng_kjv",
  kjav: "eng_kjv",
  eng_kjv: "eng_kjv",
  webbe: "eng_webpb",
  eng_webpb: "eng_webpb",
  webu: "eng_webu",
  eng_webu: "eng_webu",
  bbe: "eng_bbe",
  eng_bbe: "eng_bbe",
  ylt: "eng_ylt",
  eng_ylt: "eng_ylt",
  hinirv: "HINIRV",
  hindi: "HINIRV",
  irv: "HINIRV",
};

/**
 * Resolve legacy labels ("WEB") or API identifiers ("ENGWEBP") to verified canonical translation IDs.
 * Returns null when an unrecognized translation is requested so callers can fail loudly rather than guess.
 */
export function resolveTranslationId(input, { fallbackToDefault = false } = {}) {
  if (!input || typeof input !== "string") {
    return fallbackToDefault ? DEFAULT_TRANSLATION_ID : null;
  }
  const trimmed = input.trim();
  if (!trimmed) return fallbackToDefault ? DEFAULT_TRANSLATION_ID : null;

  if (VERIFIED_TRANSLATION_MAP[trimmed]) return trimmed;
  const alias = TRANSLATION_ALIASES[trimmed.toLowerCase()];
  if (alias && VERIFIED_TRANSLATION_MAP[alias]) return alias;

  return fallbackToDefault ? DEFAULT_TRANSLATION_ID : null;
}

export function getTranslationMeta(input) {
  const canonicalId = resolveTranslationId(input);
  if (!canonicalId) return null;
  return VERIFIED_TRANSLATION_MAP[canonicalId] || null;
}

export function getDefaultTranslation() {
  return VERIFIED_TRANSLATION_MAP[DEFAULT_TRANSLATION_ID];
}

export function isPublicDomainTranslation(meta) {
  if (!meta) return false;
  if (typeof meta.license === "object") {
    return Boolean(meta.license.publicDomain);
  }
  return String(meta.license || "").toLowerCase().includes("public domain");
}

export function normalizeRemoteTranslationRecord(raw) {
  if (!raw || typeof raw !== "object" || !raw.id) return null;
  const existing = VERIFIED_TRANSLATION_MAP[raw.id];
  const publicDomain = Boolean(raw.license?.publicDomain);
  return {
    id: raw.id,
    apiId: raw.id,
    name: raw.name || existing?.name || raw.englishName || raw.id,
    englishName: raw.englishName || existing?.englishName || raw.name || raw.id,
    abbreviation: existing?.abbreviation || raw.shortName || raw.id,
    shortName: raw.shortName || existing?.shortName || raw.id,
    language: raw.language || existing?.language || "eng",
    languageName: raw.languageName || existing?.languageName || "English",
    textDirection: raw.textDirection || existing?.textDirection || "ltr",
    license: publicDomain ? "Public Domain" : existing?.license || "Licensed",
    licenseDetails: raw.license || existing?.licenseDetails || null,
    copyright:
      existing?.copyright ||
      (publicDomain
        ? `Public Domain (${raw.name || raw.id}).`
        : "Check translation license before redistribution."),
    licenseUrl: raw.licenseUrl || existing?.licenseUrl || null,
    website: raw.website || existing?.website || null,
    description: existing?.description || `${raw.englishName || raw.name} (${raw.languageName || raw.language})`,
    numberOfBooks: Number(raw.numberOfBooks) || existing?.numberOfBooks || 66,
    totalNumberOfChapters: Number(raw.totalNumberOfChapters) || existing?.totalNumberOfChapters || 1189,
    totalNumberOfVerses: Number(raw.totalNumberOfVerses) || existing?.totalNumberOfVerses || 0,
    sha256: raw.sha256 || null,
    availability: {
      status: existing?.availability?.hasCompleteLocal ? "available" : "api",
      hasCompleteLocal: Boolean(existing?.availability?.hasCompleteLocal),
      remoteApi: true,
      isDefault: raw.id === DEFAULT_TRANSLATION_ID,
    },
  };
}
