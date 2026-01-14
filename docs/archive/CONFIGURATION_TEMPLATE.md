# Configuration Template

This file provides a quick reference for configuring the Gumroad license system.

## Step 1: Gumroad Product Setup

Create your Gumroad product and enable license keys:

```
Product Name: Populate Form Filler
Price: $5.00 (one-time payment)
License Keys: ✅ ENABLED
```

## Step 2: Get Your Product Details

After creating your product, collect these details:

### Product ID
**Location:** Found in your product edit URL
```
URL Format: https://gumroad.com/products/XXXXXXXXXX/edit
Your Product ID: XXXXXXXXXX
```

### Purchase URL
**Location:** Get from "Share" button on product page
```
URL Format: https://gumroad.com/l/your-permalink
Your Purchase URL: _______________________________
```

## Step 3: Update Extension Configuration

Edit: `/Users/atulrokkam/Form Filler/src/lib/license.js`

### Lines to Modify:

**Line 29** - Product ID:
```javascript
// BEFORE:
PRODUCT_ID: 'YOUR_GUMROAD_PRODUCT_ID_HERE',

// AFTER:
PRODUCT_ID: 'your-actual-product-id',
```

**Line 32** - Purchase URL:
```javascript
// BEFORE:
PURCHASE_URL: 'https://gumroad.com/l/your-product-permalink',

// AFTER:
PURCHASE_URL: 'https://gumroad.com/l/your-actual-permalink',
```

**Line 35** - Development Mode:
```javascript
// For development/testing:
DEV_MODE: true,  // Allows 'DEV_LICENSE' to bypass validation

// For production:
DEV_MODE: false, // IMPORTANT: Set to false before release!
```

## Step 4: Build Extension

```bash
cd "/Users/atulrokkam/Form Filler"
npm run build
```

## Step 5: Test License Flow

### Development Testing (DEV_MODE: true)
1. Load extension in Chrome
2. Open extension
3. Enter license key: `DEV_LICENSE`
4. Should activate successfully

### Production Testing (DEV_MODE: false)
1. Generate a real license key from Gumroad
2. Load extension in Chrome
3. Open extension
4. Enter the real license key
5. Should validate via Gumroad API and activate

## Quick Configuration Checklist

- [ ] Created Gumroad product ($5 one-time)
- [ ] Enabled license keys in Gumroad
- [ ] Copied Product ID from Gumroad
- [ ] Copied Purchase URL from Gumroad
- [ ] Updated `PRODUCT_ID` in license.js
- [ ] Updated `PURCHASE_URL` in license.js
- [ ] Set `DEV_MODE: true` for testing
- [ ] Tested with `DEV_LICENSE` key
- [ ] Generated real license key from Gumroad
- [ ] Set `DEV_MODE: false` for production
- [ ] Tested with real license key
- [ ] Built production version
- [ ] Verified all features work
- [ ] Ready to publish!

## Common Issues

### Issue: "Product ID and license key are required"
**Fix:** Check that PRODUCT_ID is set correctly in license.js

### Issue: "Invalid license key" (in production)
**Fix:**
- Verify license keys are enabled in Gumroad product settings
- Check that PRODUCT_ID matches your Gumroad product
- Test with a freshly generated license key

### Issue: License screen keeps showing
**Fix:**
- Check browser console for errors
- Verify DEV_MODE is set correctly
- Clear extension storage and try again

## Support Resources

- **Gumroad License Keys Documentation:** https://help.gumroad.com/article/76-license-keys
- **Gumroad API Documentation:** https://help.gumroad.com/article/280-gumroad-api
- **Extension Logs:** Check browser console (F12) for `[License]` messages

## Production Deployment Checklist

Before submitting to Chrome Web Store:

1. Configuration
   - [ ] `DEV_MODE: false` in license.js
   - [ ] Real `PRODUCT_ID` configured
   - [ ] Real `PURCHASE_URL` configured

2. Testing
   - [ ] License activation with valid key works
   - [ ] Invalid key shows proper error
   - [ ] Purchase link opens correct page
   - [ ] License persists after reload
   - [ ] Settings show "Active License"
   - [ ] Manage License button works
   - [ ] Generate Mappings blocked without license

3. Build
   - [ ] Run `npm run build`
   - [ ] Test built extension
   - [ ] No console errors

4. Documentation
   - [ ] Update extension description to mention license
   - [ ] Add purchase link to extension page
   - [ ] Include setup instructions

5. Publish
   - [ ] Upload to Chrome Web Store
   - [ ] Update product description on Gumroad
   - [ ] Link Gumroad product to Chrome extension
