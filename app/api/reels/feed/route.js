import { NextResponse } from "next/server";
import { getJesusVideoFeed } from "@/lib/bible/videoReelsFeed";

export const dynamic = "force-dynamic";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category") || "all";
    const q = searchParams.get("q") || "";
    const wave = Number(searchParams.get("wave")) || 0;
    const limit = Number(searchParams.get("limit")) || 90;

    const payload = await getJesusVideoFeed({ category, query: q, wave, limit });
    return NextResponse.json(payload, {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    });
  } catch {
    return NextResponse.json(
      { status: "error", error: "Unable to load Jesus video feed", items: [] },
      { status: 500 }
    );
  }
}
