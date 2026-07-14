# Google Drive mirror

Synced locally via:

```bash
# After OAuth (see /connections)
npm run sync:drive

# Force root Litiguh folder instead of Prism
npm run sync:drive -- --root
```

Or from the app: **Connections → Sync root / Sync Prism**.

Default destination for bulk sync. Curate important files into:

- `content/manuscripts/`
- `content/planning/snowflake/`
- `content/feedback/`
- `public/art/`

Set `GOOGLE_DRIVE_PRISM_FOLDER_ID` in `.env.local` when you point us at Prism files.
