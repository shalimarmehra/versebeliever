import {
  DAILY_NAMES_OF_JESUS,
  JESUS_EXALTED_PASSAGES,
  JOHNS_SEVEN_SIGNS,
  RESURRECTION_APPEARANCES,
  SEVEN_WORDS_FROM_CROSS,
} from "@/data/jesusGloryData";
import { JESUS_I_AM_AND_TITLES } from "@/data/bibleTheology";
import { MESSIANIC_PROPHECIES } from "@/data/bibleCovenantsAndProphecy";
import { getPassageFromDataset } from "@/lib/bible/bibleProvider";
import { formatVerseReference, makeCanonicalVerseId } from "@/lib/bible/bibleReferences";
import { DEFAULT_TRANSLATION_ID, resolveTranslationId } from "@/lib/bible/bibleTranslations";
import { getMomentsVersePool } from "@/lib/bible/momentsFeed";

function makeReelKey(spec) {
  if (!spec?.bookId) return "";
  return `${spec.bookId}:${Number(spec.chapter)}:${Number(spec.verse || 1)}${
    spec.endVerse && Number(spec.endVerse) > Number(spec.verse)
      ? `-${Number(spec.endVerse)}`
      : ""
  }`;
}

function hydrateReelText(spec, txId, opts = {}) {
  if (!spec?.bookId) return null;
  const hit =
    getPassageFromDataset(spec, txId, opts) ||
    getPassageFromDataset(spec, DEFAULT_TRANSLATION_ID, opts);
  if (!hit) return null;
  return {
    text: hit.text,
    reference: hit.reference,
    translation: hit.translation,
    translationId: hit.translationId,
    wordsOfJesus: Boolean(hit.verses?.[0]?.wordsOfJesus),
    verses: hit.verses,
  };
}

function makeFallbackReference(spec) {
  if (!spec?.bookId) return "";
  return formatVerseReference({
    bookId: spec.bookId,
    chapter: spec.chapter,
    verse: spec.verse,
    endVerse: spec.endVerse,
  });
}

function getRedLetterContextTitle(verseObj) {
  if (verseObj.bookId === "matthew" && verseObj.chapter >= 5 && verseObj.chapter <= 7) {
    return "Sermon on the Mount";
  }
  if (verseObj.bookId === "matthew" && verseObj.chapter === 11) {
    return "Rest for the Weary";
  }
  if (verseObj.bookId === "john" && verseObj.chapter === 10) {
    return "The Good Shepherd";
  }
  if (verseObj.bookId === "john" && verseObj.chapter >= 14 && verseObj.chapter <= 17) {
    return "Upper Room & High Priestly Prayer";
  }
  if (verseObj.bookId === "luke" && verseObj.chapter === 15) {
    return "Heart of Seeking Grace";
  }
  if (verseObj.bookId === "revelation") {
    return "Risen Alpha & Omega";
  }
  return "Words of Jesus";
}

function pushUnique(list, seen, reel) {
  const key = reel.canonicalRangeKey || reel.reelId;
  if (!key || seen.has(key)) return;
  seen.add(key);
  list.push(reel);
}

export function buildJesusReelsFeed(
  channelId = "all-glory",
  translationId = DEFAULT_TRANSLATION_ID,
  options = {}
) {
  const txId = resolveTranslationId(translationId, { fallbackToDefault: true });
  const list = [];
  const seen = new Set();

  if (channelId === "all-glory" || channelId === "worship-hymns") {
    for (const item of JESUS_EXALTED_PASSAGES) {
      const spec = {
        bookId: item.bookId,
        chapter: item.chapter,
        verse: item.verse,
        endVerse: item.endVerse,
      };
      const resolved = hydrateReelText(spec, txId, options);
      pushUnique(list, seen, {
        reelId: `exalt:${item.id}`,
        canonicalId: makeCanonicalVerseId(spec),
        canonicalRangeKey: makeReelKey(spec),
        channelId: "all-glory",
        categoryLabel: item.jesusTitle,
        heading: item.title,
        jesusTitle: item.jesusTitle,
        worshipInsight: item.meaning,
        prayerPrompt: `Lord Jesus, ${item.jesusTitle}, we praise Your matchless name through ${
          resolved?.reference || makeFallbackReference(spec)
        }.`,
        glowTone: item.category === "cross" ? "crimson" : "gold",
        spec,
        secondarySpec: null,
        text: resolved?.text || item.meaning,
        reference: resolved?.reference || makeFallbackReference(spec),
        translation: resolved?.translation || "WEB",
        translationId: resolved?.translationId || txId,
        wordsOfJesus: Boolean(resolved?.wordsOfJesus),
        verses: resolved?.verses || null,
      });
    }

    for (const nameCard of DAILY_NAMES_OF_JESUS) {
      const spec = {
        bookId: nameCard.bookId,
        chapter: nameCard.chapter,
        verse: nameCard.verse,
        endVerse: nameCard.endVerse,
      };
      const resolved = hydrateReelText(spec, txId, options);
      pushUnique(list, seen, {
        reelId: `daily:${nameCard.id}`,
        canonicalId: makeCanonicalVerseId(spec),
        canonicalRangeKey: makeReelKey(spec),
        channelId: "i-am",
        categoryLabel: nameCard.name,
        heading: nameCard.hebrewOrGreek,
        jesusTitle: nameCard.name,
        worshipInsight: nameCard.meaning,
        prayerPrompt: nameCard.devotionLine,
        glowTone: "emerald",
        spec,
        secondarySpec: null,
        text: resolved?.text || nameCard.devotionLine,
        reference: resolved?.reference || makeFallbackReference(spec),
        translation: resolved?.translation || "WEB",
        translationId: resolved?.translationId || txId,
        wordsOfJesus: Boolean(resolved?.wordsOfJesus),
        verses: resolved?.verses || null,
      });
    }

    // Add curated Cross & Risen highlights + 7 Signs highlights into All Glory stream
    for (const cw of SEVEN_WORDS_FROM_CROSS.slice(0, 3)) {
      const spec = cw.passageSpec;
      const resolved = hydrateReelText(spec, txId, options);
      pushUnique(list, seen, {
        reelId: `all-cross:${cw.id}`,
        canonicalId: makeCanonicalVerseId(spec),
        canonicalRangeKey: makeReelKey(spec),
        channelId: "cross-risen",
        categoryLabel: `Calvary Word ${cw.order} · ${cw.theme}`,
        heading: cw.word,
        jesusTitle: "Crucified Savior",
        worshipInsight: cw.summary,
        prayerPrompt: `Thank You Jesus for Your sacrifice: "${cw.word}".`,
        glowTone: "crimson",
        spec,
        secondarySpec: null,
        text: resolved?.text || `"${cw.word}" — ${cw.summary}`,
        reference: resolved?.reference || makeFallbackReference(spec),
        translation: resolved?.translation || "WEB",
        translationId: resolved?.translationId || txId,
        wordsOfJesus: true,
        verses: resolved?.verses || null,
      });
    }

    for (const ra of RESURRECTION_APPEARANCES.slice(0, 3)) {
      const spec = ra.passageSpec;
      const resolved = hydrateReelText(spec, txId, options);
      pushUnique(list, seen, {
        reelId: `all-risen:${ra.id}`,
        canonicalId: makeCanonicalVerseId(spec),
        canonicalRangeKey: makeReelKey(spec),
        channelId: "cross-risen",
        categoryLabel: "Risen Victor",
        heading: ra.title,
        jesusTitle: "My Lord and My God",
        worshipInsight: ra.summary,
        prayerPrompt: `Risen Jesus, You conquered death—be glorified in my life today.`,
        glowTone: "gold",
        spec,
        secondarySpec: null,
        text: resolved?.text || ra.summary,
        reference: resolved?.reference || makeFallbackReference(spec),
        translation: resolved?.translation || "WEB",
        translationId: resolved?.translationId || txId,
        wordsOfJesus: Boolean(resolved?.wordsOfJesus),
        verses: resolved?.verses || null,
      });
    }
  }

  if (channelId === "jesus-spoke") {
    const redPool = getMomentsVersePool("red-letter", txId);
    // Prioritize iconic sayings first cleanly, then remaining red-letter verses
    const priorityIds = new Set([
      "john:3:16",
      "john:14:6",
      "john:10:11",
      "matthew:11:28",
      "john:14:27",
      "john:15:5",
      "matthew:5:14",
      "matthew:6:33",
      "revelation:22:13",
    ]);
    const getCanon = (v) =>
      v.canonicalKey ||
      v.canonicalId ||
      makeCanonicalVerseId({ bookId: v.bookId, chapter: v.chapter, verse: v.verse });

    const prioritized = [
      ...redPool.filter((v) => priorityIds.has(getCanon(v))),
      ...redPool.filter((v) => !priorityIds.has(getCanon(v))),
    ].slice(0, 48);

    for (const v of prioritized) {
      const canonId = getCanon(v);
      const spec = {
        bookId: v.bookId,
        chapter: v.chapter,
        verse: v.verse,
      };
      const contextTitle = getRedLetterContextTitle(v);
      pushUnique(list, seen, {
        reelId: `rl:${canonId}`,
        canonicalId: canonId,
        canonicalRangeKey: makeReelKey(spec),
        channelId: "jesus-spoke",
        categoryLabel: `Jesus Spoke · ${contextTitle}`,
        heading: contextTitle,
        jesusTitle: "Voice of Jesus",
        worshipInsight: `Hear the living voice of Christ directly from ${v.reference}.`,
        prayerPrompt: `Lord Jesus, thank You for speaking these living words in ${v.reference}.`,
        glowTone: "crimson",
        spec,
        secondarySpec: null,
        text: v.text,
        reference: v.reference,
        translation: v.translation,
        translationId: v.translationId || txId,
        wordsOfJesus: true,
        verses: [v],
      });
    }
  }

  if (channelId === "i-am") {
    for (const item of JESUS_I_AM_AND_TITLES) {
      const spec = item.passageSpec;
      const resolved = hydrateReelText(spec, txId, options);
      pushUnique(list, seen, {
        reelId: `iam:${item.id}`,
        canonicalId: makeCanonicalVerseId(spec),
        canonicalRangeKey: makeReelKey(spec),
        channelId: "i-am",
        categoryLabel: item.kind === "i-am" ? 'Jesus "I AM" Declaration' : "Messianic Title",
        heading: item.title,
        jesusTitle: item.title,
        worshipInsight: item.meaning,
        prayerPrompt: `${item.jesusDeclaration} — Lord Jesus, You are ${item.title}.`,
        glowTone: "emerald",
        spec,
        secondarySpec: null,
        text: resolved?.text || item.jesusDeclaration,
        reference: resolved?.reference || item.referenceLabel,
        translation: resolved?.translation || "WEB",
        translationId: resolved?.translationId || txId,
        wordsOfJesus: item.kind === "i-am" || Boolean(resolved?.wordsOfJesus),
        verses: resolved?.verses || null,
      });
    }

    for (const daily of DAILY_NAMES_OF_JESUS) {
      const spec = {
        bookId: daily.bookId,
        chapter: daily.chapter,
        verse: daily.verse,
        endVerse: daily.endVerse,
      };
      const resolved = hydrateReelText(spec, txId, options);
      pushUnique(list, seen, {
        reelId: `name:${daily.id}`,
        canonicalId: makeCanonicalVerseId(spec),
        canonicalRangeKey: makeReelKey(spec),
        channelId: "i-am",
        categoryLabel: daily.hebrewOrGreek,
        heading: daily.name,
        jesusTitle: daily.name,
        worshipInsight: daily.meaning,
        prayerPrompt: daily.devotionLine,
        glowTone: "gold",
        spec,
        secondarySpec: null,
        text: resolved?.text || daily.devotionLine,
        reference: resolved?.reference || makeFallbackReference(spec),
        translation: resolved?.translation || "WEB",
        translationId: resolved?.translationId || txId,
        wordsOfJesus: Boolean(resolved?.wordsOfJesus),
        verses: resolved?.verses || null,
      });
    }

    for (const sign of JOHNS_SEVEN_SIGNS) {
      const spec = sign.iAmSpec;
      const resolved = hydrateReelText(spec, txId, options);
      pushUnique(list, seen, {
        reelId: `sign-iam:${sign.id}`,
        canonicalId: makeCanonicalVerseId(spec),
        canonicalRangeKey: makeReelKey(spec),
        channelId: "i-am",
        categoryLabel: `John's Sign ${sign.signNumber} → "I AM"`,
        heading: sign.iAmTitle,
        jesusTitle: sign.iAmTitle,
        worshipInsight: sign.worshipReflection,
        prayerPrompt: sign.prayerPrompt,
        glowTone: "emerald",
        spec,
        secondarySpec: sign.signSpec,
        text: resolved?.text || sign.worshipReflection,
        reference: resolved?.reference || sign.iAmRefLabel,
        translation: resolved?.translation || "WEB",
        translationId: resolved?.translationId || txId,
        wordsOfJesus: Boolean(resolved?.wordsOfJesus),
        verses: resolved?.verses || null,
      });
    }
  }

  if (channelId === "cross-risen") {
    for (const cw of SEVEN_WORDS_FROM_CROSS) {
      const spec = cw.passageSpec;
      const resolved = hydrateReelText(spec, txId, options);
      pushUnique(list, seen, {
        reelId: `cross:${cw.id}`,
        canonicalId: makeCanonicalVerseId(spec),
        canonicalRangeKey: makeReelKey(spec),
        channelId: "cross-risen",
        categoryLabel: `Word ${cw.order} of 7 · ${cw.theme}`,
        heading: cw.word,
        jesusTitle: "Lamb Upon Calvary",
        worshipInsight: cw.summary,
        prayerPrompt: `Thank You Lord Jesus for Your saving love on the cross ("${cw.word}").`,
        glowTone: "crimson",
        spec,
        secondarySpec: null,
        text: resolved?.text || `${cw.word} — ${cw.summary}`,
        reference: resolved?.reference || makeFallbackReference(spec),
        translation: resolved?.translation || "WEB",
        translationId: resolved?.translationId || txId,
        wordsOfJesus: true,
        verses: resolved?.verses || null,
      });
    }

    for (const ra of RESURRECTION_APPEARANCES) {
      const spec = ra.passageSpec;
      const resolved = hydrateReelText(spec, txId, options);
      pushUnique(list, seen, {
        reelId: `risen:${ra.id}`,
        canonicalId: makeCanonicalVerseId(spec),
        canonicalRangeKey: makeReelKey(spec),
        channelId: "cross-risen",
        categoryLabel: `Risen Appearance #${ra.order}`,
        heading: ra.title,
        jesusTitle: "Resurrection & Life",
        worshipInsight: ra.summary,
        prayerPrompt: `Risen Savior Jesus, fill today with resurrection hope and fearless joy.`,
        glowTone: "gold",
        spec,
        secondarySpec: null,
        text: resolved?.text || ra.summary,
        reference: resolved?.reference || makeFallbackReference(spec),
        translation: resolved?.translation || "WEB",
        translationId: resolved?.translationId || txId,
        wordsOfJesus: Boolean(resolved?.wordsOfJesus),
        verses: resolved?.verses || null,
      });
    }
  }

  if (channelId === "prophecy") {
    for (const prop of MESSIANIC_PROPHECIES) {
      const otSpec = prop.otSpec;
      const ntSpec = prop.ntSpec;
      const otResolved = hydrateReelText(otSpec, txId, options);
      const ntResolved = hydrateReelText(ntSpec, txId, options);
      const primarySpec = ntResolved ? ntSpec : otSpec;
      const primaryResolved = ntResolved || otResolved;

      pushUnique(list, seen, {
        reelId: `prop:${prop.id}`,
        canonicalId: makeCanonicalVerseId(primarySpec),
        canonicalRangeKey: `prop:${prop.id}`,
        channelId: "prophecy",
        categoryLabel: `${prop.theme} · ${prop.otRefLabel} → ${prop.ntRefLabel}`,
        heading: prop.title,
        jesusTitle: "Promised Messiah",
        worshipInsight: prop.summary,
        prayerPrompt: `Lord Jesus, centuries of prophecy meet in You (${prop.otRefLabel} → ${prop.ntRefLabel}). Faithful God, we trust You!`,
        glowTone: "gold",
        spec: primarySpec,
        secondarySpec: primarySpec === ntSpec ? otSpec : ntSpec,
        otRefLabel: prop.otRefLabel,
        ntRefLabel: prop.ntRefLabel,
        otText: otResolved?.text || "",
        ntText: ntResolved?.text || "",
        text: primaryResolved?.text || prop.summary,
        reference: primaryResolved?.reference || makeFallbackReference(primarySpec),
        translation: primaryResolved?.translation || "WEB",
        translationId: primaryResolved?.translationId || txId,
        wordsOfJesus: Boolean(primaryResolved?.wordsOfJesus),
        verses: primaryResolved?.verses || null,
      });
    }
  }

  return list;
}
