import { NextResponse } from "next/server";
import { getJesusVideoFeed } from "@/lib/bible/videoReelsFeed";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category") || "all";
    const q = searchParams.get("q") || "";
    const payload = await getJesusVideoFeed({ category, query: q });
    return NextResponse.json(payload);
  } catch {
    return NextResponse.json(
      { status: "error", error: "Unable to load Jesus video feed", items: [] },
      { status: 500 }
    );
  }
}
