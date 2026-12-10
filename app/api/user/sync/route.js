import { NextResponse } from "next/server";
import { auth } from "@/auth";
import {
  mergeAndSaveUserWorkspace,
  readUserAccountWorkspace,
} from "@/lib/storage/serverUserStore";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = {
  "Cache-Control": "private, no-store, max-age=0",
};

const MAX_PAYLOAD_BYTES = 2 * 1024 * 1024;

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
      { ok: false, error: "Authentication required." },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  try {
    const workspace = await readUserAccountWorkspace(session.user.id);
    return NextResponse.json(
      {
        ok: true,
        user: {
          id: session.user.id,
          name: session.user.name || null,
          email: session.user.email || null,
          image: session.user.image || null,
        },
        workspace: {
          updatedAt: workspace.updatedAt,
          revision: workspace.revision,
          data: workspace.data,
        },
      },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err?.message || "Failed to load user workspace." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function POST(request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
      { ok: false, error: "Authentication required." },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  let bodyText = "";
  try {
    bodyText = await request.text();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Unable to read request body." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  if (Buffer.byteLength(bodyText, "utf8") > MAX_PAYLOAD_BYTES) {
    return NextResponse.json(
      { ok: false, error: "Workspace payload exceeds 2 MB limit." },
      { status: 413, headers: NO_STORE_HEADERS }
    );
  }

  let body;
  try {
    body = JSON.parse(bodyText || "{}");
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON payload." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  if (!body || typeof body !== "object" || typeof body.data !== "object" || Array.isArray(body.data)) {
    return NextResponse.json(
      { ok: false, error: "Request body must contain a `data` object." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const mode = body.mode === "push" ? "push" : "merge";

  try {
    const saved = await mergeAndSaveUserWorkspace(session.user.id, body.data, {
      mode,
      baseUpdatedAt: typeof body.baseUpdatedAt === "string" ? body.baseUpdatedAt : null,
      profile: {
        email: session.user.email || null,
        name: session.user.name || null,
      },
    });

    return NextResponse.json(
      {
        ok: true,
        mode,
        mergedWithConcurrentUpdate: saved.mergedWithConcurrentUpdate,
        workspace: {
          updatedAt: saved.updatedAt,
          revision: saved.revision,
          data: saved.data,
        },
      },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err?.message || "Failed to save user workspace." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
