import { NextResponse } from "next/server";
import { BibleServiceError, searchBible } from "@/lib/bible/bibleService";
import { DEFAULT_TRANSLATION_ID } from "@/lib/bible/bibleTranslations";

export const dynamic = "force-dynamic";

export async function GET(request) {
  try {
    const searchParams = request.nextUrl?.searchParams || new URL(request.url).searchParams;
    const query = searchParams.get("q") || "";
    const translation = searchParams.get("translation") || DEFAULT_TRANSLATION_ID;
    const bookId = searchParams.get("book") || "all";
    const testament = searchParams.get("testament") || "all";
    const wordsOfJesusOnly = searchParams.get("jesusOnly") === "1";
    const matchMode = searchParams.get("mode") || "all";
    const limit = Number(searchParams.get("limit") || 40);
    const source = searchParams.get("source") || "auto";

    const data = await searchBible(query, translation, {
      bookId,
      testament,
      wordsOfJesusOnly,
      matchMode,
      limit,
      source,
    });
    return NextResponse.json(
      { ok: true, ...data },
      {
        status: 200,
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600",
        },
      }
    );
  } catch (err) {
    const status = err instanceof BibleServiceError ? err.status : 500;
    return NextResponse.json(
      {
        ok: false,
        code: err?.code || "INTERNAL_ERROR",
        error: err?.message || "Scripture search failed.",
      },
      { status, headers: { "Cache-Control": "no-store" } }
    );
  }
}
