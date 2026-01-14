# Build & Deployment Guide

This guide explains how to build, package, and deploy the Populate Form Filler extension.

## Table of Contents
1. [Prerequisites](#prerequisites)
2. [Development Build](#development-build)
3. [Production Build](#production-build)
4. [Packaging for Distribution](#packaging-for-distribution)
5. [Chrome Web Store Submission](#chrome-web-store-submission)
6. [Manual Distribution](#manual-distribution)
7. [Landing Page Deployment](#landing-page-deployment)

---

## Prerequisites

### Required Software
- **Node.js**: v18.0.0 or higher
- **npm**: v9.0.0 or higher (comes with Node.js)
- **Git**: For version control (optional)

### Verify Installation
```bash
node --version  # Should show v18+
npm --version   # Should show v9+
```

### Install Node.js
If you don't have Node.js:
- **macOS**: `brew install node` or download from https://nodejs.org
- **Windows**: Download from https://nodejs.org
- **Linux**: Use your package manager (e.g., `apt install nodejs npm`)

---

## Development Build

### Initial Setup

1. **Clone or navigate to project**
   ```bash
   cd /Users/atulrokkam/Form\ Filler
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```
   This installs all packages from `package.json` (~2-5 minutes first time)

3. **Build the extension**
   ```bash
   npm run build
   ```

4. **Load in Chrome**
   - Open Chrome → `chrome://extensions/`
   - Enable **Developer mode** (top right)
   - Click **Load unpacked**
   - Select the `dist/` folder
   - Extension icon should appear!

### Development Workflow

**Make code changes** → **Rebuild** → **Reload extension**

```bash
# After changing code in src/
npm run build

# Then in Chrome:
# chrome://extensions/ → Click reload icon on Populate extension
```

**Pro tip**: Keep `chrome://extensions/` pinned for quick reload access

---

## Production Build

### Pre-Production Checklist

Before building for production:

- [ ] Update version in `manifest.json`
- [ ] Set `DEV_MODE: false` in `src/lib/license.js` (if using licensing)
- [ ] Configure `GUMROAD_PRODUCT_ID` (if using Gumroad)
- [ ] Test all features work
- [ ] Run tests: `npm test`
- [ ] Review `CHANGELOG.md` - document changes

### Clean Production Build

```bash
# Remove old build artifacts
rm -rf dist/ node_modules/

# Fresh install
npm install

# Production build
npm run build
```

### Verify Build

```bash
ls -lh dist/

# Should see:
# - manifest.json
# - background.js (~7KB)
# - content.js (~378KB bundled)
# - assets/content.css (~35KB)
```

**Expected output**:
```
✓ 2099 modules transformed.
dist/assets/content.css   35.29 kB │ gzip:   7.04 kB
dist/background.js         6.72 kB │ gzip:   2.10 kB
dist/content.js          377.92 kB │ gzip: 121.48 kB
✓ built in 1.68s
```

### Test Production Build

1. Remove development version from Chrome
2. Load the fresh `dist/` folder
3. Test core features:
   - [ ] Extension loads without errors
   - [ ] Settings page works
   - [ ] Voice recording works
   - [ ] File upload works
   - [ ] Form detection works
   - [ ] Form filling works
   - [ ] No console errors

---

## Packaging for Distribution

### Option A: Chrome Web Store Package

```bash
cd dist
zip -r ../populate-extension-v1.0.0.zip .
cd ..
```

**Result**: `populate-extension-v1.0.0.zip` (~130KB compressed)

### Option B: Manual Distribution Package

Include README for manual installation:

```bash
# Create package directory
mkdir -p package/populate-extension
cp -r dist/* package/populate-extension/
cp docs/guides/INSTALLATION_GUIDE.md package/populate-extension/README.txt

# Create ZIP
cd package
zip -r ../populate-extension-v1.0.0-manual.zip populate-extension/
cd ..
```

**Result**: Package with installation instructions included

### Verify Package

```bash
unzip -l populate-extension-v1.0.0.zip
```

Should contain:
- manifest.json
- background.js
- content.js
- assets/content.css
- (and optionally README.txt for manual distribution)

---

## Chrome Web Store Submission

### Prerequisites

- [ ] Google Developer account
- [ ] $5 one-time developer fee (paid once, not per extension)
- [ ] Privacy policy URL (host on your website or GitHub)
- [ ] Screenshots (1280x800px recommended)
- [ ] Extension icon (128x128px)

### Step 1: Prepare Store Listing

**Required Materials**:

1. **Screenshots** (3-5 recommended)
   - Size: 1280x800px or 640x400px
   - Show key features
   - Use in actual Chrome on real forms

2. **Icons**
   - 128x128px (main icon)
   - Already in manifest.json, verify image exists

3. **Description**
   ```
   Title: Populate - AI Form Filler (max 45 chars)
   
   Short description (132 chars max):
   The intelligent form filling assistant. Voice, files, or text input. 
   Works on Salesforce, Google Forms, and more.
   
   Detailed description:
   [See landing-page/index.html for marketing copy to adapt]
   ```

4. **Privacy Policy**
   - Must be publicly hosted URL
   - Template: See `landing-page/privacy.html`
   - Host it and get URL (e.g., https://populate.yoursite.com/privacy.html)

### Step 2: Developer Dashboard

1. **Go to Chrome Web Store Developer Dashboard**
   https://chrome.google.com/webstore/devconsole

2. **Pay $5 fee** (if first time)
   - One-time payment
   - Allows unlimited extensions

3. **Click "New Item"**

4. **Upload ZIP**
   - Upload your `populate-extension-v1.0.0.zip`
   - Wait for upload to complete

### Step 3: Fill Store Listing

1. **Product details**
   - Name: "Populate - AI Form Filler"
   - Summary: [Your 132-char description]
   - Description: [Detailed description]
   - Category: Productivity
   - Language: English

2. **Graphic assets**
   - Upload screenshots
   - Upload promotional images (optional but recommended)

3. **Privacy practices**
   - Privacy policy URL: [Your hosted privacy.html URL]
   - Data usage: Check only what you actually collect
   - Justification: Explain why (e.g., "API keys stored locally for AI processing")

4. **Distribution**
   - Visibility: Public
   - Regions: All countries (or select specific)

### Step 4: Submit for Review

1. **Click "Submit for review"**
2. **Wait 1-3 days** for Google review
3. **Monitor your email** for approval/rejection

### Common Rejection Reasons

1. **Permissions not justified**: Explain in privacy policy why each permission is needed
2. **Privacy policy missing/inadequate**: Must clearly explain data handling
3. **Functionality doesn't match description**: Test thoroughly
4. **Security issues**: Review manifest.json for excessive permissions

---

## Manual Distribution (Alternative to Chrome Web Store)

If you prefer full control or want to test with early users before Chrome Web Store submission.

### Pros
- Full control over distribution
- Faster deployment (no review process)
- Can charge directly via Gumroad

### Cons
- Users must enable Developer Mode
- No automatic updates
- Chrome shows warning banner
- Lower trust factor

### Setup Instructions

1. **Build and package**
   ```bash
   npm run build
   cd dist
   zip -r ../populate-extension.zip .
   cd ..
   ```

2. **Host the ZIP file**
   - Upload to your website
   - Or use GitHub Releases
   - Or host on Gumroad as download

3. **Create download link**
   - Update `landing-page/index.html`
   - Replace download button href with actual ZIP URL

4. **Integrate with Gumroad** (if selling)
   - Create product on Gumroad
   - Attach ZIP file as download
   - Set price ($8.99 or your choice)
   - See [LICENSE.md](LICENSE.md) for license system setup

5. **User instructions**
   - Point users to `docs/guides/INSTALLATION_GUIDE.md`
   - Or create simplified install guide on landing page

---

## Landing Page Deployment

Your landing page in `landing-page/` needs to be hosted online.

### Option 1: Vercel (Recommended - FREE)

```bash
# Install Vercel CLI
npm install -g vercel

# Deploy
cd landing-page
vercel

# Follow prompts:
# - Set project name
# - Choose settings
# - Deploy!
```

**Result**: Live URL like `https://populate-form-filler.vercel.app`

### Option 2: Netlify (FREE)

```bash
# Install Netlify CLI
npm install -g netlify-cli

# Deploy
cd landing-page
netlify deploy

# For production:
netlify deploy --prod
```

**Result**: Live URL like `https://populate-form-filler.netlify.app`

### Option 3: GitHub Pages (FREE)

1. Create new repo: `populate-landing-page`
2. Push `landing-page/` contents to repo
3. Go to repo Settings → Pages
4. Set source to `main` branch
5. Save

**Result**: Live URL like `https://yourusername.github.io/populate-landing-page`

### Update Landing Page Links

After deployment, update:

1. **Download button** → Point to extension ZIP or Chrome Web Store
2. **Buy button** → Point to Gumroad product (if using)
3. **Privacy/Terms** → Verify links work
4. **Support email** → Update to your actual email

---

## Testing Checklist

### Pre-Launch Testing

- [ ] Extension builds without errors
- [ ] All features work in production build
- [ ] License system works (if applicable)
- [ ] Landing page loads correctly
- [ ] Download links work
- [ ] Payment flow works (if applicable)
- [ ] Privacy policy is accessible
- [ ] No console errors in extension
- [ ] Tested on multiple websites
- [ ] Tested on Google Forms, Salesforce, etc.

### Post-Launch Monitoring

- [ ] Monitor Chrome Web Store reviews
- [ ] Check Gumroad dashboard for sales (if applicable)
- [ ] Monitor error reports
- [ ] Track install count
- [ ] Respond to user issues

---

## Troubleshooting

### "npm run build fails"
```bash
rm -rf node_modules package-lock.json
npm install
npm run build
```

### "Extension too large for Chrome Web Store"
- Max size: 10MB (you're well under at ~130KB zipped)
- If over, check for unnecessary files in `dist/`

### "Extension won't load in Chrome"
1. Check console in `chrome://extensions/` for errors
2. Verify `manifest.json` is valid JSON
3. Try clearing `dist/` and rebuilding

### "Build works locally but not after upload"
- Ensure all files in `dist/` are included in ZIP
- Don't zip the `dist` folder itself - zip its contents

---

## Version Management

### Updating Version Number

Update in two places:

1. **package.json**
   ```json
   "version": "1.0.1"
   ```

2. **manifest.json** (in project root)
   ```json
   "version": "1.0.1"
   ```

### Release Process

1. Update version numbers
2. Update `CHANGELOG.md`
3. Build: `npm run build`
4. Test production build
5. Create git tag: `git tag v1.0.1`
6. Package extension
7. Deploy to Chrome Web Store or upload to host
8. Deploy landing page updates
9. Announce to users

---

## Need Help?

- **Build errors**: Check [Debugging Guide](../technical/DEBUGGING.md)
- **Chrome Web Store policies**: https://developer.chrome.com/docs/webstore/program-policies/
- **General questions**: See [User Guide](../guides/USER_GUIDE.md)

---

**You're ready to deploy! 🚀**
