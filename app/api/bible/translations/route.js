import { NextResponse } from "next/server";
import { BibleServiceError, getTranslations } from "@/lib/bible/bibleService";

export const dynamic = "force-dynamic";

export async function GET(request) {
  try {
    const searchParams = request.nextUrl?.searchParams || new URL(request.url).searchParams;
    const includeRemote =
      searchParams.get("refresh") === "1" || searchParams.get("includeRemote") === "1";
    const source = searchParams.get("source") || "auto";

    const data = await getTranslations({ includeRemote, source });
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
        error: err?.message || "Failed to list available translations.",
      },
      { status, headers: { "Cache-Control": "no-store" } }
    );
  }
}
