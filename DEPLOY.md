# Deploying Wheel of Jeopardy (Permanent)

Choose **Render** (recommended, free tier) or **Railway**. Both use the included `Dockerfile` and persist your SQLite question database on a volume.

---

## Option A: Render (Recommended)

### 1. Push code to GitHub

```bash
cd /home/jeanpeng/wheel-of-jeopardy
git init
git add .
git commit -m "Wheel of Jeopardy web app"

# Create a new repo on github.com, then:
git remote add origin https://github.com/YOUR_USERNAME/wheel-of-jeopardy.git
git branch -M main
git push -u origin main
```

### 2. Create Render service

1. Go to [render.com](https://render.com) and sign up / log in.
2. Click **New +** → **Blueprint**.
3. Connect your GitHub account and select the `wheel-of-jeopardy` repo.
4. Render detects [`render.yaml`](render.yaml) automatically:
   - Docker build
   - 1 GB persistent disk at `/app/data` (keeps questions & admin edits)
   - Health check at `/api/health`
5. Click **Apply** and wait ~5–10 minutes for the first deploy.

### 3. Share the URL

Render gives you a URL like:

`https://wheel-of-jeopardy.onrender.com`

Share that with teammates. Admin panel: `https://your-app.onrender.com/admin`

> **Note:** On Render's free plan, the app sleeps after ~15 minutes of inactivity. The first visit after sleep takes ~30 seconds to wake up.

---

## Option B: Railway

### 1. Push to GitHub (same as above)

### 2. Deploy via Railway dashboard

1. Go to [railway.app](https://railway.app) and sign up / log in.
2. **New Project** → **Deploy from GitHub repo** → select `wheel-of-jeopardy`.
3. Railway auto-detects the `Dockerfile`.
4. Add a **Volume**:
   - Mount path: `/app/data`
   - This persists the SQLite database across redeploys.
5. Under **Settings → Networking**, click **Generate Domain**.

### 3. (Alternative) Deploy via CLI

```bash
npm install -g @railway/cli   # or: npx @railway/cli
cd /home/jeanpeng/wheel-of-jeopardy
railway login
railway init
railway up
railway volume add --mount-path /app/data
railway domain
```

---

## Option C: Any VPS / Docker host

```bash
cd /home/jeanpeng/wheel-of-jeopardy
docker compose up --build -d
```

App runs at `http://YOUR_SERVER_IP:3001`. Put nginx or Caddy in front for HTTPS.

---

## Verify deployment

After deploy, check:

```bash
curl https://YOUR-APP-URL/api/health
# → {"status":"ok"}

curl https://YOUR-APP-URL/api/categories
# → JSON array of 8 categories
```

---

## Updating the live app

Push to `main` on GitHub — Render and Railway redeploy automatically:

```bash
git add .
git commit -m "Your changes"
git push
```

---

## Troubleshooting

| Issue | Fix |
|-------|-----|
| Build fails on `better-sqlite3` | Use Docker deploy (already configured), not native Node build |
| Questions reset after redeploy | Ensure disk/volume is mounted at `/app/data` |
| 502 on first visit (Render free) | Normal cold start — wait 30s and refresh |
| Admin changes lost | Check volume mount path is exactly `/app/data` |
