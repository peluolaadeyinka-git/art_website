# Live Data Protection — K Peluola Art

## Sources of truth

- **Vercel Blob** is the only source of truth for live business data:
  - `managed/store.json` — artwork catalogue, shop listings and shipping profiles.
  - `uploads/...` — uploaded artwork images (served publicly via `/api/media/uploads/...`).
  - The private auth store holds the separate immutable authentication revision chain (`auth/rev/...`); it is never changed by deployments or backups.
- **GitHub / local project** is the only source of truth for code, design and functionality. Never commit management-dashboard edits or Blob backups to GitHub.

## Deployment rule

Deployments update the application and never reset, re-seed, duplicate or delete live Blob data. Startup and read paths only write with `allowOverwrite: false` when the Blob store is completely empty; if `managed/store.json` is missing from a non-empty store, reads fail with a clear error instead of seeding starter data. If a Blob read fails, the error is reported visibly (`storageMessage`) and starter data is never substituted.

## Export a live backup / local snapshot

1. Sign in at `/manage` with Google Authenticator.
2. Scroll to **04 · Backup, Snapshot & Restore** and click **Download Live Backup**.
3. Save `kpeluola-live-backup-YYYY-MM-DD.json` outside this project (for example in Downloads or a private backup folder).

The file contains the live `catalogue`, `shopListings`, `profiles` and a list of `uploads/` image pathnames. It does not contain TOTP secrets, recovery codes, encryption keys or sessions.

For a local development snapshot, keep the same exported JSON outside the repository (or in gitignored `.env.local`/`.data/` — never committed). You can upload it into a local Blob store and restore it through the local `/manage` screen, or upload `managed/store.json` directly in the Vercel dashboard.

## Restore a backup (deliberate confirmation only)

1. Export a fresh live backup first so the current state is recoverable.
2. Sign in at `/manage`, open **04 · Backup, Snapshot & Restore**, choose the backup JSON file.
3. Type `RESTORE LIVE DATA` exactly and click **Replace Live Data With Backup**.

Restore requires an authenticated full session, a valid origin + CSRF token, a structurally valid backup, and the exact confirmation phrase. It replaces only `managed/store.json`; uploaded images in `uploads/` are never deleted. Nothing restores automatically.

## Preserving uploaded images

Uploaded artwork images remain in `uploads/` in the private Blob store and are served read-only through `/api/media/uploads/...`. Deployments and restore operations never delete or rewrite them. When replacing a catalogue artwork image in `/manage`, the old uploaded file is deleted only as part of that explicit edit.
