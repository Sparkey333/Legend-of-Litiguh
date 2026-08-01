#!/usr/bin/env node
/**
 * CLI: sync Google Drive → content/drive-mirror
 *
 *   npm run sync:drive
 *   npm run sync:drive -- --root
 *   npm run sync:drive -- --max=100
 *
 * Requires .env.local with Google OAuth refresh token or service account.
 */

const { readFileSync, existsSync } = require("fs");
const { join } = require("path");

function loadEnvFile(path) {
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq < 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) process.env[key] = val;
  }
}

async function main() {
  const root = join(__dirname, "..");
  loadEnvFile(join(root, ".env.local"));
  loadEnvFile(join(root, ".env"));

  const args = process.argv.slice(2);
  const forceRoot = args.includes("--root");
  const maxArg = args.find((a) => a.startsWith("--max="));
  const maxFiles = maxArg ? Number(maxArg.split("=")[1]) : 300;

  // Dynamic import compiled TS via next/tsx isn't available; call Drive via
  // googleapis inline for CLI independence from Next bundling.
  const { google } = require("googleapis");
  const {
    createWriteStream,
    mkdirSync,
    writeFileSync,
    existsSync: exists,
  } = require("fs");
  const { dirname, join: pathJoin } = require("path");
  const { pipeline } = require("stream/promises");

  const SCOPES = ["https://www.googleapis.com/auth/drive.readonly"];
  const folderId =
    !forceRoot && process.env.GOOGLE_DRIVE_PRISM_FOLDER_ID
      ? process.env.GOOGLE_DRIVE_PRISM_FOLDER_ID
      : process.env.GOOGLE_DRIVE_FOLDER_ID ||
        "1n-qs33OhjlytqqPyoQMluXfhJ7b_EUpX";

  let auth;
  if (process.env.GOOGLE_SERVICE_ACCOUNT_JSON) {
    const raw = process.env.GOOGLE_SERVICE_ACCOUNT_JSON.trim();
    const credentials = raw.startsWith("{")
      ? JSON.parse(raw)
      : JSON.parse(readFileSync(raw, "utf8"));
    auth = new google.auth.GoogleAuth({ credentials, scopes: SCOPES });
  } else if (
    process.env.GOOGLE_CLIENT_ID &&
    process.env.GOOGLE_CLIENT_SECRET &&
    process.env.GOOGLE_REFRESH_TOKEN
  ) {
    const oauth2 = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
      process.env.GOOGLE_REDIRECT_URI ||
        "http://localhost:6063/api/connections/google/callback",
    );
    oauth2.setCredentials({ refresh_token: process.env.GOOGLE_REFRESH_TOKEN });
    auth = oauth2;
  } else {
    console.error(
      "Missing Google credentials.\n" +
        "1) https://console.cloud.google.com/apis/credentials\n" +
        "2) Set GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET / GOOGLE_REFRESH_TOKEN in .env.local\n" +
        "3) Or open /connections and connect OAuth\n" +
        "4) Point GOOGLE_DRIVE_PRISM_FOLDER_ID when ready",
    );
    process.exit(1);
  }

  const drive = google.drive({ version: "v3", auth });
  const outRoot = pathJoin(root, "content/drive-mirror");
  mkdirSync(outRoot, { recursive: true });

  const EXPORT_MAP = {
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

  function safe(name) {
    return name.replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_").trim() || "untitled";
  }

  async function listChildren(id) {
    const items = [];
    let pageToken;
    do {
      const res = await drive.files.list({
        q: `'${id}' in parents and trashed = false`,
        fields:
          "nextPageToken, files(id, name, mimeType, modifiedTime, size)",
        pageSize: 100,
        pageToken,
        supportsAllDrives: true,
        includeItemsFromAllDrives: true,
      });
      items.push(...(res.data.files || []));
      pageToken = res.data.nextPageToken || undefined;
    } while (pageToken);
    return items;
  }

  const downloaded = [];
  const skipped = [];
  const errors = [];

  async function walk(id, rel) {
    if (downloaded.length >= maxFiles) return;
    const children = await listChildren(id);
    for (const child of children) {
      if (downloaded.length >= maxFiles) break;
      const name = safe(child.name);
      const relPath = rel ? `${rel}/${name}` : name;
      if (child.mimeType === "application/vnd.google-apps.folder") {
        await walk(child.id, relPath);
        continue;
      }
      const exportAs = EXPORT_MAP[child.mimeType];
      if (
        !exportAs &&
        child.mimeType.startsWith("application/vnd.google-apps.")
      ) {
        skipped.push(relPath);
        continue;
      }
      const fileName =
        exportAs && !/\.[^.]+$/.test(name) ? `${name}${exportAs.ext}` : name;
      const abs = pathJoin(outRoot, rel, fileName);
      const report = pathJoin(rel, fileName).replace(/\\/g, "/");
      try {
        if (exists(abs)) {
          skipped.push(report);
          continue;
        }
        mkdirSync(dirname(abs), { recursive: true });
        let stream;
        if (exportAs) {
          const res = await drive.files.export(
            { fileId: child.id, mimeType: exportAs.mime },
            { responseType: "stream" },
          );
          stream = res.data;
        } else {
          const res = await drive.files.get(
            { fileId: child.id, alt: "media", supportsAllDrives: true },
            { responseType: "stream" },
          );
          stream = res.data;
        }
        await pipeline(stream, createWriteStream(abs));
        downloaded.push(report);
        console.log("↓", report);
      } catch (e) {
        errors.push({ path: report, error: e.message || String(e) });
        console.error("✗", report, e.message || e);
      }
    }
  }

  console.log("Syncing folder", folderId, "→", outRoot);
  await walk(folderId, "");
  const manifest = {
    syncedAt: new Date().toISOString(),
    folderId,
    downloaded,
    skipped,
    errors,
  };
  writeFileSync(
    pathJoin(outRoot, "sync-manifest.json"),
    JSON.stringify(manifest, null, 2),
  );
  console.log(
    `Done. downloaded=${downloaded.length} skipped=${skipped.length} errors=${errors.length}`,
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
