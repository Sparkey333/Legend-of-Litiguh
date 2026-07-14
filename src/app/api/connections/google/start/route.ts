import { NextResponse } from "next/server";
import { getAuthUrl, hasGoogleOAuthConfig } from "@/lib/google-auth";

export const runtime = "nodejs";

export async function GET() {
  if (!hasGoogleOAuthConfig()) {
    return NextResponse.json(
      {
        error:
          "Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET first. Create them at https://console.cloud.google.com/apis/credentials",
        setupUrl: "https://console.cloud.google.com/apis/credentials",
        driveApiUrl:
          "https://console.cloud.google.com/apis/library/drive.googleapis.com",
      },
      { status: 400 },
    );
  }

  const url = getAuthUrl("litiguh-drive");
  return NextResponse.redirect(url);
}
