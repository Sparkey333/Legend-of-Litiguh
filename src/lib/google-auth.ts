import { google } from "googleapis";
import { DEFAULT_DRIVE_FOLDER_ID } from "@/content/connections";

export const DRIVE_SCOPES = [
  "https://www.googleapis.com/auth/drive.readonly",
];

export function siteUrl() {
  return (
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
    "http://localhost:3000"
  );
}

export function redirectUri() {
  return (
    process.env.GOOGLE_REDIRECT_URI ||
    `${siteUrl()}/api/connections/google/callback`
  );
}

export function driveFolderId() {
  return process.env.GOOGLE_DRIVE_FOLDER_ID || DEFAULT_DRIVE_FOLDER_ID;
}

export function prismFolderId() {
  return process.env.GOOGLE_DRIVE_PRISM_FOLDER_ID || "";
}

export function hasGoogleOAuthConfig() {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

export function hasGoogleAuth() {
  return Boolean(
    process.env.GOOGLE_REFRESH_TOKEN || process.env.GOOGLE_SERVICE_ACCOUNT_JSON,
  );
}

export function createOAuthClient() {
  if (!hasGoogleOAuthConfig()) {
    throw new Error(
      "Missing GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET. Get them at https://console.cloud.google.com/apis/credentials",
    );
  }
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    redirectUri(),
  );
}

export function getAuthUrl(state?: string) {
  const client = createOAuthClient();
  return client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: DRIVE_SCOPES,
    state,
  });
}

export async function exchangeCode(code: string) {
  const client = createOAuthClient();
  const { tokens } = await client.getToken(code);
  return tokens;
}
