import { NextResponse } from "next/server";
import {
  driveFolderId,
  hasGoogleAuth,
  listChildren,
  prismFolderId,
  syncDriveToLocal,
} from "@/lib/google-drive";

export const runtime = "nodejs";
export const maxDuration = 300;

export async function GET(request: Request) {
  if (!hasGoogleAuth()) {
    return NextResponse.json(
      {
        error: "Google not authenticated",
        connect: "/api/connections/google/start",
        setupUrl: "https://console.cloud.google.com/apis/credentials",
      },
      { status: 401 },
    );
  }

  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("mode") || "list";
  const folder = searchParams.get("folder");
  const targetId =
    folder === "prism" && prismFolderId()
      ? prismFolderId()
      : folder || driveFolderId();

  if (mode === "list") {
    try {
      const items = await listChildren(targetId);
      return NextResponse.json({
        folderId: targetId,
        count: items.length,
        items: items.slice(0, 200),
        tip: "Add ?mode=sync to download into content/drive-mirror/. Set GOOGLE_DRIVE_PRISM_FOLDER_ID to prefer Prism files.",
      });
    } catch (e) {
      return NextResponse.json(
        {
          error: e instanceof Error ? e.message : "list failed",
          setupUrl: "https://console.cloud.google.com/apis/library/drive.googleapis.com",
        },
        { status: 500 },
      );
    }
  }

  if (mode === "sync") {
    try {
      const maxFiles = Number(searchParams.get("max") || "200");
      const result = await syncDriveToLocal({
        maxFiles: Number.isFinite(maxFiles) ? maxFiles : 200,
        preferPrism: folder !== "root",
      });
      return NextResponse.json({
        ok: true,
        ...result,
        note: "Large binaries stay under content/drive-mirror (gitignored patterns apply for media). Commit curated exports into content/manuscripts/ and public/art/ as needed.",
      });
    } catch (e) {
      return NextResponse.json(
        { error: e instanceof Error ? e.message : "sync failed" },
        { status: 500 },
      );
    }
  }

  return NextResponse.json({ error: "Unknown mode" }, { status: 400 });
}
