# Deploying `clipr.lol` on Vercel (Free Tier, Zero Video Storage)

Videos upload **directly from CLIPR to Catbox/Litterbox** — zero video bytes ever hit Vercel. Vercel only serves tiny HTML embed pages with Discord `og:video` tags and your Download link.

## 1. Deploy to Vercel
1. Push this repository (or just the `vercel-site/` folder) to GitHub.
2. On [vercel.com](https://vercel.com), click **Add New → Project**, select your repo, and set **Root Directory** to `vercel-site`.
3. Click **Deploy**.
4. In **Project Settings → Environment Variables**, add:
   - `BASE_URL` = `https://clipr.lol`
   - `DOWNLOAD_URL` = link to your `CLIPR_0.1.0_x64-setup.exe` (e.g. from GitHub Releases)
   - *(Optional)* `UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN` — if you want short `clipr.lol/@user/title-a1b2` slugs instead of zero-DB stateless URLs. Even without Redis, embeds work immediately on day 1!

## 2. Connect `clipr.lol` in Namecheap
1. In Vercel: **Project Settings → Domains** → add `clipr.lol` (and `www.clipr.lol`).
2. Vercel will show two DNS records. In **Namecheap → Domain List → Manage → Advanced DNS**, add them:
   - **A Record** · Host: `@` · Value: `76.76.21.21` (use the exact IP Vercel shows)
   - **CNAME Record** · Host: `www` · Value: `cname.vercel-dns.com.`
3. HTTPS/SSL activates automatically in a few minutes.

## 3. Build CLIPR Pointed at `clipr.lol`
```powershell
$env:CLIPR_API_BASE_URL = "https://clipr.lol"
Set-Location C:\Users\zux\.gemini\antigravity\scratch\clipr\crates\clipr-app
npx --yes @tauri-apps/cli@2 build --bundles nsis --no-sign
```

Every clip uploaded with **Share** goes straight to Catbox/Litterbox, registers its tiny metadata record at `https://clipr.lol/api/register`, and copies **`https://clipr.lol/@<username>/<clip>`** — embedding inline in Discord with a link to download CLIPR!
