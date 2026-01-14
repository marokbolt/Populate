# Vercel Deployment Configuration

## Deploy Landing Page

### Option 1: Vercel CLI (Automated)

```bash
# Install Vercel CLI globally
npm install -g vercel

# Navigate to landing page
cd landing-page

# Deploy (follow prompts)
vercel

# For production deployment
vercel --prod
```

### Option 2: Vercel Dashboard (GUI - Recommended)

1. **Go to Vercel Dashboard**
   - Visit: https://vercel.com/new
   - Sign in with GitHub/GitLab/Bitbucket

2. **Import Project**
   - Click "Add New..." → "Project"
   - If code is on GitHub: Select repository
   - If not: Choose "Import Git Repository" or drag/drop

3. **Configure Project**
   ```
   Project Name: populate-landing
   Framework Preset: Other
   Root Directory: landing-page
   Build Command: (leave empty - static site)
   Output Directory: (leave empty or ".")
   Install Command: (leave empty)
   ```

4. **Deploy**
   - Click "Deploy"
   - Wait 30-60 seconds
   - Done! You'll get a URL like: `https://populate-landing.vercel.app`

### Option 3: Drag & Drop (Easiest!)

1. Go to https://vercel.com/new
2. Drag the `landing-page/` folder directly
3. Drop it on the Vercel upload area
4. Wait for deployment
5. Done!

---

## After Deployment

### 1. Get Your Live URL

Vercel will give you:
- **Default**: `https://populate-landing-abc123.vercel.app`
- **Custom domain** (optional): Configure in Vercel dashboard

### 2. Update Links

Once deployed, update these URLs in your landing page:

**In index.html**:
- Privacy link: Replace with `https://your-url.vercel.app/privacy.html`
- Terms link: Replace with `https://your-url.vercel.app/terms.html`

### 3. Add Custom Domain (Optional)

If you own `populate.ai`:

1. Vercel Dashboard → Your Project → Settings → Domains
2. Add `populate.ai` and `www.populate.ai`
3. Follow DNS configuration instructions
4. Wait for DNS propagation (5-60 minutes)

---

## Environment Variables

For future features, you can add environment variables in Vercel:

1. Dashboard → Project → Settings → Environment Variables
2. Add variables as needed
3. Redeploy for changes to take effect

---

## Continuous Deployment

If you connect via Git:

- Every push to `main` = auto-deploy to production
- Every PR = preview deployment
- Rollback to any previous deployment anytime

---

## Current Landing Page Status

✅ Files ready in `/landing-page`
⚠️ Need to update before deploying:
- Payment button URL (add Gumroad link)
- Download button URL (temporary: extension ZIP link)
- Support email (replace placeholder)

See below for next steps!
