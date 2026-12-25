# Shelf

A personal software archive with two separate interfaces:

- **Public Shelf (`/`)** — for your girlfriend or anyone you share the link with. Browse builds, search, filter by platform, heart favorites, inspect release notes & SHA-256 checksums, and download files with live progress inside the button. No upload, edit, or delete controls are exposed.
- **Private Console (`/admin`)** — password-protected server interface only you can access. Upload new apps and versions, toggle Draft/Public visibility, customize site title/subtitle, inspect server uptime/memory/activity log, download `db.json` backups, manage active sessions, and hold-to-confirm destructive actions.

Zero external npm dependencies. Everything runs on built-in Node.js modules.

## Quick Start (Local)

```bash
npm start
```

Or double-click `start.bat`.

- Public view: `http://localhost:3000/`
- Admin console: `http://localhost:3000/admin` (creates your password on first local visit)

## Putting It Online (Free)

See [HOSTING.md](HOSTING.md) for step-by-step instructions on:
1. **Render (or Koyeb) + Cloudflare R2** — always-on free hosting with persistent file storage (10 GB free, zero egress fees).
2. **Cloudflare Tunnel from your PC** — zero cloud setup, zero cold starts, uses your local disk.

## High-Craft Transitions Included

1. Toggle squash (theme switch, admin publish switches, settings toggles)
2. Hold to confirm (delete app, delete version, sign out other devices)
3. Magnetic buttons (primary CTAs, download buttons)
4. Tap pill glide (platform filter bar, admin tabs, upload mode switcher)
5. Skeleton handoff (shimmer cards → staggered reveal)
6. Button to progress (real streamed downloads and uploads morph in place)
7. Origin-aware menus (Sort popover and card `⋯` menu)
8. Search expand (compact header search pill expands smoothly on click or `/`)
9. Velocity tilt (pointer-velocity 3D tilt + directional sheen on cards)
10. Liquid heart (animated wavy fill + droplet burst synced to server count)

## Environment Variables

See [.env.example](.env.example).
