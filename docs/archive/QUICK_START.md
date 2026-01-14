# Quick Start Guide - Gumroad License Integration

## 🚀 Get Started in 5 Minutes

### Step 1: Create Your Gumroad Product (2 minutes)

1. Go to [Gumroad.com](https://gumroad.com) and sign in
2. Click "+ New Product"
3. Fill in:
   - **Name:** Populate Form Filler
   - **Price:** $5 (or your preferred price)
   - **Description:** Add a compelling description
4. Click "Edit" → "Advanced" → Enable "Generate license keys"
5. Save your product

### Step 2: Get Your Product Details (1 minute)

1. From your product edit page, copy the **Product ID** from the URL:
   ```
   URL: https://gumroad.com/products/ABC123XYZ/edit
   Product ID: ABC123XYZ
   ```

2. Click "Share" on your product and copy the **Purchase URL**:
   ```
   https://gumroad.com/l/your-permalink
   ```

### Step 3: Configure Extension (1 minute)

Open `/Users/atulrokkam/Form Filler/src/lib/license.js` and update:

```javascript
// Line 29 - Replace with your Product ID
PRODUCT_ID: 'ABC123XYZ',

// Line 32 - Replace with your Purchase URL
PURCHASE_URL: 'https://gumroad.com/l/your-permalink',

// Line 35 - Set to false for production (true for testing)
DEV_MODE: false,
```

### Step 4: Build & Test (1 minute)

```bash
cd "/Users/atulrokkam/Form Filler"
npm run build
```

Load the extension in Chrome:
1. Go to `chrome://extensions/`
2. Enable "Developer mode"
3. Click "Load unpacked"
4. Select the `dist` folder

### Step 5: Test License Flow

1. **For Testing (DEV_MODE: true):**
   - Open extension
   - Enter license key: `DEV_LICENSE`
   - Should activate instantly

2. **For Production (DEV_MODE: false):**
   - Generate a test license key from Gumroad
   - Open extension
   - Enter the real license key
   - Should validate via API and activate

## ✅ You're Done!

Your extension now has a complete license system with:
- License activation screen
- Gumroad API validation
- Encrypted storage
- Settings management
- Paywall protection

## 🔧 Testing Checklist

- [ ] License screen shows on first launch
- [ ] Valid key activates successfully
- [ ] Invalid key shows error message
- [ ] Purchase link opens Gumroad page
- [ ] License persists after reload
- [ ] Settings show "Active License"
- [ ] "Generate Mappings" blocked without license

## 📝 Before Publishing

1. Set `DEV_MODE: false` in license.js
2. Test with real Gumroad license key
3. Build production version: `npm run build`
4. Upload to Chrome Web Store

## 🆘 Need Help?

- Check `LICENSE_SETUP.md` for detailed documentation
- Check `CONFIGURATION_TEMPLATE.md` for config reference
- Check browser console for `[License]` logs
- Check Gumroad docs: https://help.gumroad.com/article/76-license-keys

## 💡 Tips

### Development Testing
Set `DEV_MODE: true` and use `DEV_LICENSE` as the license key to bypass API validation.

### Purchase Link
Make sure your Gumroad purchase link is public and active before releasing.

### Pricing
$5 is recommended for a one-time purchase. You can adjust based on your target market.

### Support
Add your email or support link in the extension description for user support.

## 🎯 What Happens Next

1. **User installs extension** → Sees license screen
2. **User clicks "Purchase"** → Goes to Gumroad
3. **User buys product** → Receives license key via email
4. **User enters key** → Extension validates via API
5. **Success!** → User can now use the extension

---

**That's it!** Your extension now has a professional licensing system. Happy selling! 🎉
