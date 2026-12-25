# Hosting Shelf Online (Free Options)

**Can you host this on GitHub Pages alone?**
No — GitHub Pages only serves static HTML/CSS/JS files. It cannot run `server.js`, verify your private `/admin` password, or accept uploaded `.apk` / `.exe` files.

You **should** push this folder to a **GitHub repo**, and then connect that repo to one of the free options below:

---

## Option 1 — Best Free Always-On Setup: Render (or Koyeb) + Cloudflare R2

1. **Push this folder to a GitHub repo** (keep `data/` gitignored).
2. **Create a free Cloudflare R2 bucket** (10 GB storage, **zero egress/download fees**):
   - Cloudflare Dashboard → **R2** → **Create bucket** (e.g. `my-shelf-apps`).
   - Create an **R2 API Token** with **Object Read & Write** permission on that bucket.
   - Copy:
     - `S3_ENDPOINT` (`https://<ACCOUNT_ID>.r2.cloudflarestorage.com`)
     - `S3_BUCKET` (`my-shelf-apps`)
     - `S3_ACCESS_KEY_ID`
     - `S3_SECRET_ACCESS_KEY`
3. **Deploy to Render** (free tier, auto-deploys from GitHub):
   - Go to [render.com](https://render.com) → **New → Web Service** (or **Blueprint**, since `render.yaml` is already included!).
   - Connect your GitHub repo.
   - Set environment variables:
     - `NODE_ENV=production`
     - `HOST=0.0.0.0`
     - `ADMIN_PASSWORD=<choose a strong passphrase>`
     - `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`
4. Share the public URL (`https://your-app.onrender.com/`) with your girlfriend.
   - Open `https://your-app.onrender.com/admin` yourself to sign in, upload builds, toggle Draft/Public, and view server stats.

> **Why R2 matters:** Free tiers on Render/Koyeb wipe local disks when the server sleeps or redeploys. Setting the `S3_*` variables automatically switches Shelf to store **all uploaded apps, icons, AND `db.json`** safely in R2 with zero extra npm packages.
>
> **Note:** Render's free tier sleeps after ~15 minutes of inactivity, so the first visit takes ~30–50 seconds to wake up. After that, it's instant.

---

## Option 2 — Zero Cloud Setup / Zero Sleep: Run on Your PC + Cloudflare Tunnel

If you leave your PC on (or only share links while it's on), this is **100% free with zero card, zero cold starts, and unlimited storage** (just your own hard drive):

1. Set a password locally by opening `http://localhost:3000/admin` first (or set `ADMIN_PASSWORD`).
2. Start the server: `npm start` (or double-click `start.bat`).
3. Install `cloudflared` and run:
   ```bash
   cloudflared tunnel --url http://localhost:3000
   ```
4. Cloudflare gives you a live HTTPS URL (e.g. `https://random-words.trycloudflare.com`) you can send directly to your girlfriend.
   - Your public shelf is at `/`
   - Your private console is at `/admin` (protected by your password + rate limiting + HttpOnly session cookie)

*(If you own a cheap domain on Cloudflare, you can create a permanent named tunnel so the URL never changes.)*

---

## Option 3 — Koyeb (Docker alternative to Render)

A `Dockerfile` is included in the repo root. Connect the repo to [koyeb.com](https://www.koyeb.com), choose Docker deployment, expose port `3000`, and add the same `ADMIN_PASSWORD` and `S3_*` environment variables.
