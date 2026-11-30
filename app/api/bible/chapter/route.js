import { NextResponse } from "next/server";
import {
  BibleServiceError,
  getChapter,
  getPassage,
  getVerse,
} from "@/lib/bible/bibleService";
import { DEFAULT_TRANSLATION_ID } from "@/lib/bible/bibleTranslations";

export const dynamic = "force-dynamic";

export async function GET(request) {
  try {
    const searchParams = request.nextUrl?.searchParams || new URL(request.url).searchParams;
    const translation = searchParams.get("translation") || DEFAULT_TRANSLATION_ID;
    const source = searchParams.get("source") || "auto";
    const reference = searchParams.get("reference");
    const book = searchParams.get("book");
    const chapter = searchParams.get("chapter");
    const verse = searchParams.get("verse");
    const endVerse = searchParams.get("endVerse");

    let data;
    if (reference) {
      data = await getPassage(reference, translation, { source });
    } else if (book && chapter && verse && endVerse) {
      data = await getPassage(
        { bookId: book, chapter: Number(chapter), verse: Number(verse), endVerse: Number(endVerse) },
        translation,
        { source }
      );
    } else if (book && chapter && verse) {
      data = await getVerse(book, Number(chapter), Number(verse), translation, { source });
    } else if (book && chapter) {
      data = await getChapter(book, Number(chapter), translation, { source });
    } else {
      throw new BibleServiceError(
        "INVALID_REFERENCE",
        "Provide either `reference` or both `book` and `chapter` query parameters.",
        400
      );
    }

    return NextResponse.json(
      { ok: true, ...data },
      {
        status: 200,
        headers: {
          "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
        },
      }
    );
  } catch (err) {
    const status = err instanceof BibleServiceError ? err.status : 500;
    return NextResponse.json(
      {
        ok: false,
        code: err?.code || "INTERNAL_ERROR",
        error: err?.message || "Unable to retrieve requested Scripture passage.",
        details: err?.details || null,
      },
      { status, headers: { "Cache-Control": "no-store" } }
    );
  }
}
