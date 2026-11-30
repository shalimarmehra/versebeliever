import { NextResponse } from "next/server";
import { BibleServiceError, getBooks } from "@/lib/bible/bibleService";
import { DEFAULT_TRANSLATION_ID } from "@/lib/bible/bibleTranslations";

export const dynamic = "force-dynamic";

export async function GET(request) {
  try {
    const searchParams = request.nextUrl?.searchParams || new URL(request.url).searchParams;
    const translation = searchParams.get("translation") || DEFAULT_TRANSLATION_ID;
    const source = searchParams.get("source") || "auto";

    const data = await getBooks(translation, { source });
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
        error: err?.message || "Failed to load Bible books.",
      },
      { status, headers: { "Cache-Control": "no-store" } }
    );
  }
}
