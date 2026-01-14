# Quick Start: Gumroad License System

This is a quick reference for getting the license system up and running.

## 5-Minute Setup

### 1. Create Gumroad Product (5 minutes)

1. Go to [Gumroad](https://gumroad.com)
2. Create new product:
   - **Name**: Populate Form Filler
   - **Price**: $5 USD
   - **Type**: Digital product
3. Enable license keys:
   - Go to Settings → Advanced
   - Toggle "Generate license keys" ON
   - Set "Uses per key": 1 (recommended)
4. Save and note your:
   - **Product ID**: Found in URL `https://gumroad.com/products/PRODUCT_ID/edit`
   - **Product Link**: Your shareable link (e.g., `gumroad.com/l/your-link`)

### 2. Configure Extension (1 minute)

Edit `/Users/atulrokkam/Form Filler/src/lib/license.js`:

```javascript
export const LicenseManager = {
    // Line 39: Replace with YOUR product ID
    PRODUCT_ID: 'YOUR_PRODUCT_ID_HERE',

    // Line 42: Replace with YOUR Gumroad link
    PURCHASE_URL: 'https://gumroad.com/l/your-product-link',

    // Line 45: Set to FALSE for production
    DEV_MODE: false,  // IMPORTANT: Must be false for production!

    // Keep these as-is (already configured)
    REVALIDATION_INTERVAL: 7 * 24 * 60 * 60 * 1000,  // 7 days
    GRACE_PERIOD: 30 * 24 * 60 * 60 * 1000,  // 30 days
};
```

### 3. Test (2 minutes)

```bash
# Build extension
npm run build

# Load in Chrome
# 1. Go to chrome://extensions/
# 2. Enable "Developer mode"
# 3. Click "Load unpacked"
# 4. Select the 'dist' folder
```

**Test the flow:**
1. Open extension → Should show license screen
2. Click "Purchase for $5" → Should open your Gumroad page
3. For testing with DEV_MODE=true: Enter `DEV_LICENSE`
4. For production: Use a real license key from Gumroad

### 4. Deploy

**Before publishing:**

```javascript
// In src/lib/license.js
DEV_MODE: false,  // ✅ Must be false!
```

Then:
```bash
npm run build
```

Upload `dist` folder to Chrome Web Store.

## Current Configuration

Your extension is currently configured with:

- **Product ID**: `POPULATE_V1` (placeholder - replace with yours)
- **Purchase URL**: `https://gumroad.com/l/populate-form-filler` (placeholder)
- **Dev Mode**: `true` (change to `false` for production)
- **Revalidation**: Every 7 days
- **Grace Period**: 30 days offline

## Testing with DEV_MODE

When `DEV_MODE: true`:
- Enter license key: `DEV_LICENSE`
- All validation bypassed
- Shows dev mode warning
- Perfect for testing UI/UX

**Remember**: Set `DEV_MODE: false` before publishing!

## Troubleshooting

### "Invalid license key" error
**Solution**: Check that `PRODUCT_ID` matches your Gumroad product

### Purchase link doesn't work
**Solution**: Update `PURCHASE_URL` with your actual Gumroad link

### License not persisting
**Solution**: Check chrome.storage permissions in manifest.json

### Always shows license screen
**Solution**: Check if DEV_MODE is false and product ID is correct

## Files to Modify

Only these files need changes:

1. **`src/lib/license.js`** - Line 39 (PRODUCT_ID), Line 42 (PURCHASE_URL), Line 45 (DEV_MODE)

That's it! Everything else is already implemented.

## What's Already Done

✅ License activation UI
✅ License validation with Gumroad API
✅ Encrypted storage
✅ 7-day revalidation
✅ 30-day grace period
✅ Warning banners
✅ Settings management
✅ Error handling
✅ Dev mode for testing

## Production Checklist

Before deploying:

- [ ] Set `DEV_MODE: false` in license.js
- [ ] Update `PRODUCT_ID` with real Gumroad ID
- [ ] Update `PURCHASE_URL` with real Gumroad link
- [ ] Test with real license key
- [ ] Test purchase flow
- [ ] Run `npm run build`
- [ ] Test built extension
- [ ] Upload to Chrome Web Store

## Support

For detailed documentation, see:
- `LICENSE_SETUP.md` - Complete setup guide
- `GUMROAD_LICENSE_IMPLEMENTATION.md` - Technical details

For issues, check browser console - all license operations log with `[License]` prefix.

---

**Ready to go!** Just update the 3 values in `license.js` and you're production-ready.
