# Deployment Checklist - Gumroad License System

Use this checklist to deploy your extension with the license system.

## Pre-Deployment Checklist

### 1. Gumroad Setup ☐

- [ ] Sign up for Gumroad account (https://gumroad.com)
- [ ] Create new product:
  - [ ] Name: "Populate Form Filler" (or your choice)
  - [ ] Price: $5 USD
  - [ ] Type: Digital product
  - [ ] Description: Add compelling description
  - [ ] Add screenshots/demo video
- [ ] Enable license keys:
  - [ ] Go to Settings → Advanced
  - [ ] Toggle "Generate license keys" ON
  - [ ] Set "Uses per key": 1 (recommended)
  - [ ] Save changes
- [ ] Get your Product ID:
  - [ ] Open product edit page
  - [ ] Look at URL: `https://gumroad.com/products/PRODUCT_ID/edit`
  - [ ] Copy the PRODUCT_ID
- [ ] Get your Product Link:
  - [ ] Click "Share" on product page
  - [ ] Copy public link (e.g., `https://gumroad.com/l/your-link`)
- [ ] Test purchase flow:
  - [ ] Make test purchase
  - [ ] Verify license key is sent via email
  - [ ] Save test license key for testing

### 2. Extension Configuration ☐

- [ ] Open `/Users/atulrokkam/Form Filler/src/lib/license.js`
- [ ] Update line 39:
  ```javascript
  PRODUCT_ID: 'YOUR_GUMROAD_PRODUCT_ID',  // Replace with actual ID
  ```
- [ ] Update line 42:
  ```javascript
  PURCHASE_URL: 'https://gumroad.com/l/your-link',  // Replace with actual URL
  ```
- [ ] Update line 45 (CRITICAL):
  ```javascript
  DEV_MODE: false,  // MUST be false for production!
  ```
- [ ] Save file

### 3. Testing with Real License ☐

- [ ] Run `npm run build`
- [ ] Load extension in Chrome:
  - [ ] Go to `chrome://extensions/`
  - [ ] Enable "Developer mode"
  - [ ] Click "Load unpacked"
  - [ ] Select `dist` folder
- [ ] Test license flow:
  - [ ] Open extension → Should show license screen
  - [ ] Enter test license key
  - [ ] Click "Activate License"
  - [ ] Should activate successfully
  - [ ] Should show setup screen or input screen
- [ ] Test settings:
  - [ ] Go to Settings (⚙️)
  - [ ] Check license section shows "Active License"
  - [ ] Click "Revalidate" → Should succeed
  - [ ] Click "Deactivate" → Should clear license
- [ ] Test purchase link:
  - [ ] Deactivate license
  - [ ] Click "Purchase for $5" button
  - [ ] Should open your Gumroad product page
  - [ ] Verify page looks good

### 4. Functionality Testing ☐

- [ ] Test with valid license:
  - [ ] Can access "Generate Mappings" button
  - [ ] Can scan forms
  - [ ] Can fill forms
  - [ ] No errors in console
- [ ] Test without license:
  - [ ] Deactivate license
  - [ ] Reload extension
  - [ ] Should show license screen
  - [ ] Should block functionality
- [ ] Test invalid license:
  - [ ] Enter invalid key "INVALID-KEY"
  - [ ] Should show error message
  - [ ] Error should be clear and actionable

### 5. Edge Case Testing ☐

- [ ] Test with empty license key
  - [ ] Should show validation error
- [ ] Test with whitespace in key
  - [ ] Should trim and validate correctly
- [ ] Test browser restart
  - [ ] Close and reopen Chrome
  - [ ] Extension should remember license
  - [ ] Should not ask for key again
- [ ] Test extension reload
  - [ ] Click "Reload" on extension
  - [ ] License should persist
- [ ] Test multiple tabs
  - [ ] Open extension in multiple tabs
  - [ ] License should work in all tabs

### 6. Documentation Review ☐

- [ ] Read `LICENSE_SETUP.md` for complete details
- [ ] Read `QUICK_START_LICENSE.md` for quick reference
- [ ] Read `LICENSE_SYSTEM_SUMMARY.md` for overview
- [ ] Read `IMPLEMENTATION_CHANGES.md` for what changed

### 7. Final Build ☐

- [ ] Verify `DEV_MODE: false` in license.js
- [ ] Verify `PRODUCT_ID` is correct
- [ ] Verify `PURCHASE_URL` is correct
- [ ] Clean build:
  ```bash
  rm -rf dist
  npm run build
  ```
- [ ] Check build size:
  - [ ] Should be under 10MB
  - [ ] No unnecessary files included
- [ ] Test built extension one more time:
  - [ ] Load `dist` folder in Chrome
  - [ ] Test complete flow
  - [ ] Verify no console errors

### 8. Chrome Web Store Preparation ☐

- [ ] Prepare store listing:
  - [ ] Extension name
  - [ ] Short description (132 chars max)
  - [ ] Detailed description
  - [ ] Screenshots (1280x800 or 640x400)
  - [ ] Promotional images
  - [ ] Demo video (optional but recommended)
- [ ] Prepare promotional materials:
  - [ ] Feature highlights
  - [ ] Benefits over competitors
  - [ ] Pricing information ($5 one-time)
  - [ ] Support/contact information
- [ ] Privacy policy:
  - [ ] Create privacy policy page
  - [ ] Mention data handling
  - [ ] Mention license validation
  - [ ] Host on your website

### 9. Chrome Web Store Submission ☐

- [ ] Go to Chrome Developer Dashboard
- [ ] Click "New Item"
- [ ] Upload `dist` folder as ZIP:
  ```bash
  cd dist
  zip -r ../extension.zip .
  cd ..
  ```
- [ ] Fill in store listing:
  - [ ] Name: "Populate - AI Form Filler"
  - [ ] Category: Productivity
  - [ ] Language: English
  - [ ] Description: [Your compelling description]
  - [ ] Screenshots: Upload 3-5 screenshots
  - [ ] Icon: 128x128 PNG
- [ ] Set pricing:
  - [ ] Extension: Free (no Chrome Web Store fee)
  - [ ] License: $5 via Gumroad (mentioned in description)
- [ ] Submit for review
- [ ] Wait for approval (typically 1-3 days)

### 10. Post-Deployment ☐

- [ ] Monitor console for license issues
- [ ] Check Gumroad dashboard for purchases
- [ ] Respond to user reviews
- [ ] Track metrics:
  - [ ] Install count
  - [ ] Purchase conversion rate
  - [ ] License activation rate
  - [ ] Support requests
- [ ] Set up support channel:
  - [ ] Email: support@yourdomain.com
  - [ ] FAQ page
  - [ ] Troubleshooting guide

## Common Issues & Solutions

### "DEV_MODE still enabled in production!"
**Fix**: Set `DEV_MODE: false` in license.js and rebuild

### "Purchase link doesn't work"
**Fix**: Verify `PURCHASE_URL` is correct in license.js

### "License validation fails with real key"
**Fix**: Check `PRODUCT_ID` matches your Gumroad product

### "Extension too large for Chrome Web Store"
**Fix**:
- Remove source maps from build
- Exclude unnecessary files
- Optimize images

### "Users can't activate license"
**Fix**:
- Verify Gumroad license keys are enabled
- Check product ID is correct
- Test with fresh license key

## Support Resources

### For You (Developer)
- **Documentation**: All `.md` files in project root
- **Console Logs**: All license ops log with `[License]` prefix
- **Gumroad Dashboard**: Monitor purchases and keys
- **Chrome Developer Dashboard**: Monitor installs and reviews

### For Users
- **Activation Issues**: Check spam folder for license email
- **Invalid Key**: Verify copied correctly (no spaces)
- **Purchase Help**: Contact Gumroad support
- **Extension Issues**: Contact your support email

## Success Criteria

✅ Extension loads without errors
✅ License screen shows on first launch
✅ Purchase link opens Gumroad correctly
✅ Valid license activates successfully
✅ Invalid license shows clear error
✅ Settings show license status
✅ Revalidation works correctly
✅ Grace period functions properly
✅ No console errors
✅ User experience is smooth

## Rollback Plan

If critical issues arise after deployment:

1. **Quick Fix**: Enable dev mode temporarily
   ```javascript
   DEV_MODE: true,  // Temporarily bypass license
   ```
2. **Submit update** to Chrome Web Store
3. **Notify users** via update notes
4. **Fix issues** properly
5. **Re-deploy** with fix

## Next Steps After Deployment

1. **Marketing**:
   - Share on Twitter/LinkedIn
   - Post on Product Hunt
   - Create demo video
   - Write blog post

2. **Support**:
   - Set up email support
   - Create FAQ
   - Monitor reviews
   - Respond quickly

3. **Analytics**:
   - Track conversions
   - Monitor activations
   - Analyze drop-off points
   - Optimize pricing if needed

4. **Improvements**:
   - Collect user feedback
   - Fix bugs promptly
   - Add requested features
   - Iterate on UX

## Final Checklist Before Publishing

- [ ] ✅ DEV_MODE is FALSE
- [ ] ✅ PRODUCT_ID is correct
- [ ] ✅ PURCHASE_URL is correct
- [ ] ✅ Tested with real license key
- [ ] ✅ Purchase link works
- [ ] ✅ Extension works end-to-end
- [ ] ✅ No console errors
- [ ] ✅ Privacy policy created
- [ ] ✅ Store listing prepared
- [ ] ✅ Screenshots ready
- [ ] ✅ Support email set up

**If all checked, you're ready to deploy! 🚀**

---

**Good luck with your launch!**

Need help? Check the documentation files:
- `LICENSE_SETUP.md` - Complete setup guide
- `QUICK_START_LICENSE.md` - Quick reference
- `LICENSE_SYSTEM_SUMMARY.md` - Overview
- `GUMROAD_LICENSE_IMPLEMENTATION.md` - Technical details
