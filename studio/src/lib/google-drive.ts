import { google, type drive_v3 } from "googleapis";
import { createWriteStream, existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import { dirname, join } from "path";
import { pipeline } from "stream/promises";
import { Readable } from "stream";
import {
  createOAuthClient,
  DRIVE_SCOPES,
  driveFolderId,
  hasGoogleAuth,
  prismFolderId,
} from "@/lib/google-auth";

export {
  driveFolderId,
  hasGoogleAuth,
  hasGoogleOAuthConfig,
  prismFolderId,
  getAuthUrl,
  exchangeCode,
  siteUrl,
  redirectUri,
  createOAuthClient,
} from "@/lib/google-auth";

async function getAuthClient() {
  if (process.env.GOOGLE_SERVICE_ACCOUNT_JSON) {
    const raw = process.env.GOOGLE_SERVICE_ACCOUNT_JSON.trim();
    const credentials = raw.startsWith("{")
      ? JSON.parse(raw)
      : JSON.parse(readFileSync(raw, "utf8"));
    const auth = new google.auth.GoogleAuth({
      credentials,
      scopes: DRIVE_SCOPES,
    });
    return auth.getClient();
  }

  if (!process.env.GOOGLE_REFRESH_TOKEN) {
    throw new Error(
      "No GOOGLE_REFRESH_TOKEN or GOOGLE_SERVICE_ACCOUNT_JSON. Connect at /connections",
    );
  }

  const client = createOAuthClient();
  client.setCredentials({ refresh_token: process.env.GOOGLE_REFRESH_TOKEN });
  return client;
}

export async function getDrive(): Promise<drive_v3.Drive> {
  const auth = await getAuthClient();
  return google.drive({ version: "v3", auth: auth as never });
}

export type DriveListItem = {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string | null;
  size?: string | null;
  webViewLink?: string | null;
};

export async function listChildren(folderId: string): Promise<DriveListItem[]> {
  const drive = await getDrive();
  const items: DriveListItem[] = [];
  let pageToken: string | undefined;

  do {
    const res = await drive.files.list({
      q: `'${folderId}' in parents and trashed = false`,
      fields:
        "nextPageToken, files(id, name, mimeType, modifiedTime, size, webViewLink)",
      pageSize: 100,
      pageToken,
      supportsAllDrives: true,
      includeItemsFromAllDrives: true,
    });
    for (const f of res.data.files ?? []) {
      if (!f.id || !f.name || !f.mimeType) continue;
      items.push({
        id: f.id,
        name: f.name,
        mimeType: f.mimeType,
        modifiedTime: f.modifiedTime,
        size: f.size,
        webViewLink: f.webViewLink,
      });
    }
    pageToken = res.data.nextPageToken ?? undefined;
  } while (pageToken);

  return items.sort((a, b) => a.name.localeCompare(b.name));
}

const EXPORT_MAP: Record<string, { ext: string; mime: string }> = {
  "application/vnd.google-apps.document": {
    ext: ".docx",
    mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  },
  "application/vnd.google-apps.spreadsheet": {
    ext: ".xlsx",
    mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  },
  "application/vnd.google-apps.presentation": {
    ext: ".pptx",
    mime: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  },
};

function safeName(name: string) {
  return name.replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_").trim() || "untitled";
}

async function downloadFile(
  drive: drive_v3.Drive,
  file: DriveListItem,
  destPath: string,
) {
  mkdirSync(dirname(destPath), { recursive: true });
  const exportAs = EXPORT_MAP[file.mimeType];

  if (exportAs) {
    const res = await drive.files.export(
      { fileId: file.id, mimeType: exportAs.mime },
      { responseType: "stream" },
    );
    await pipeline(res.data as Readable, createWriteStream(destPath));
    return destPath;
  }

  if (file.mimeType.startsWith("application/vnd.google-apps.")) {
    return null;
  }

  const res = await drive.files.get(
    { fileId: file.id, alt: "media", supportsAllDrives: true },
    { responseType: "stream" },
  );
  await pipeline(res.data as Readable, createWriteStream(destPath));
  return destPath;
}

export type SyncResult = {
  rootId: string;
  prismId?: string;
  downloaded: string[];
  skipped: string[];
  errors: { path: string; error: string }[];
  manifestPath: string;
};

export async function syncDriveToLocal(options?: {
  rootDir?: string;
  maxFiles?: number;
  preferPrism?: boolean;
}): Promise<SyncResult> {
  if (!hasGoogleAuth()) {
    throw new Error("Google not authenticated");
  }

  const rootDir = options?.rootDir ?? join(process.cwd(), "content/drive-mirror");
  const maxFiles = options?.maxFiles ?? 500;
  const preferPrism = options?.preferPrism ?? true;

  const prismId = prismFolderId();
  const rootId = preferPrism && prismId ? prismId : driveFolderId();

  mkdirSync(rootDir, { recursive: true });

  const drive = await getDrive();
  const downloaded: string[] = [];
  const skipped: string[] = [];
  const errors: { path: string; error: string }[] = [];

  async function walk(folderId: string, rel: string) {
    if (downloaded.length >= maxFiles) return;
    const children = await listChildren(folderId);
    for (const child of children) {
      if (downloaded.length >= maxFiles) break;
      const name = safeName(child.name);
      const relPath = rel ? `${rel}/${name}` : name;

      if (child.mimeType === "application/vnd.google-apps.folder") {
        await walk(child.id, relPath);
        continue;
      }

      const exportAs = EXPORT_MAP[child.mimeType];
      const fileName = exportAs
        ? name.match(/\.[^.]+$/)
          ? name
          : `${name}${exportAs.ext}`
        : name;
      const abs = join(rootDir, rel, fileName);
      const reportPath = join(rel, fileName).replace(/\\/g, "/");

      try {
        if (existsSync(abs)) {
          skipped.push(reportPath);
          continue;
        }
        const saved = await downloadFile(drive, child, abs);
        if (saved) downloaded.push(reportPath);
        else skipped.push(reportPath);
      } catch (e) {
        errors.push({
          path: reportPath,
          error: e instanceof Error ? e.message : String(e),
        });
      }
    }
  }

  await walk(rootId, "");

  const manifest = {
    syncedAt: new Date().toISOString(),
    rootId,
    prismId: prismId || null,
    driveFolderId: driveFolderId(),
    downloaded,
    skipped,
    errors,
  };
  const manifestPath = join(rootDir, "sync-manifest.json");
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));

  return {
    rootId,
    prismId: prismId || undefined,
    downloaded,
    skipped,
    errors,
    manifestPath,
  };
}
