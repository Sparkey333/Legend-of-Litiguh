import { NextResponse } from "next/server";
import { exchangeCode, siteUrl } from "@/lib/google-auth";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const error = searchParams.get("error");

  if (error) {
    return NextResponse.redirect(
      `${siteUrl()}/connections?google=error&reason=${encodeURIComponent(error)}`,
    );
  }

  if (!code) {
    return NextResponse.json({ error: "Missing code" }, { status: 400 });
  }

  try {
    const tokens = await exchangeCode(code);
    const refresh = tokens.refresh_token;
    const html = `<!doctype html>
<html><head><meta charset="utf-8"/><title>Google Drive connected</title>
<style>
  body{font-family:system-ui,sans-serif;max-width:720px;margin:3rem auto;padding:0 1rem;background:#faf7f1;color:#1a1712}
  code,textarea{display:block;width:100%;font-size:13px;background:#fff;border:1px solid #ccc;border-radius:8px;padding:12px;margin:8px 0}
  textarea{min-height:88px}
  a{color:#1f7a88}
</style></head><body>
  <h1>Google Drive connected</h1>
  <p>Copy the refresh token into <code>.env.local</code> as <strong>GOOGLE_REFRESH_TOKEN</strong>, restart the app, then run <code>npm run sync:drive</code> or use Sync on the Connections page.</p>
  ${
    refresh
      ? `<label>GOOGLE_REFRESH_TOKEN</label><textarea readonly>${refresh}</textarea>`
      : `<p><strong>No refresh token returned.</strong> Revoke prior access at <a href="https://myaccount.google.com/permissions">Google Account permissions</a>, ensure <code>prompt=consent</code>, and connect again.</p>`
  }
  <p><a href="/connections">← Back to Connections</a></p>
</body></html>`;

    return new NextResponse(html, {
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "token exchange failed";
    return NextResponse.redirect(
      `${siteUrl()}/connections?google=error&reason=${encodeURIComponent(msg)}`,
    );
  }
}
