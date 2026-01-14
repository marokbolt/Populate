# Gumroad License Key Integration Setup

This document explains how to configure and use the Gumroad license key validation system integrated into the Populate Form Filler extension.

## Overview

The extension now includes a complete license key validation system that:
- Shows a license entry screen on first launch
- Validates license keys via Gumroad License API
- Stores encrypted license keys in chrome.storage.local
- Checks license validity on each extension load
- Handles expired/invalid keys with clear error messages
- Allows users to update license keys in settings
- Blocks functionality if no valid license is present

## Configuration Steps

### 1. Set Up Your Gumroad Product

1. Create a product on Gumroad (if you haven't already)
2. Set the price to $5 (or your desired price)
3. Enable license keys in your Gumroad product settings:
   - Go to your product settings
   - Navigate to "Advanced" → "Generate license keys"
   - Enable license key generation
   - Set "Uses per key" based on your preference (recommended: 1 for single-user)

### 2. Configure the Extension

Edit `/Users/atulrokkam/Form Filler/src/lib/license.js` and update these values:

```javascript
// Line 39: Replace with your actual Gumroad product ID
PRODUCT_ID: 'POPULATE_V1',  // Replace with your product ID

// Line 42: Replace with your actual Gumroad product URL
PURCHASE_URL: 'https://gumroad.com/l/populate-form-filler',  // Replace with your product URL
```

**How to find your Product ID:**
- Go to your Gumroad product edit page
- Look at the URL: `https://gumroad.com/products/PRODUCT_ID/edit`
- The `PRODUCT_ID` in the URL is what you need

**How to create your Purchase URL:**
- Go to your product page on Gumroad
- Click "Share" to get the public link
- It will look like: `https://gumroad.com/l/your-product-permalink`

### 3. Development Mode (Optional)

For testing during development, DEV_MODE is enabled by default in `src/lib/license.js`:

```javascript
// Line 45: Set to false for production
DEV_MODE: true,
```

When DEV_MODE is enabled:
- License key `DEV_LICENSE` will bypass validation
- All license checks will pass automatically
- Dev mode warning shown in license activation screen
- **IMPORTANT:** Set this to `false` before production release!

**To disable dev mode for production:**
```javascript
DEV_MODE: false,
```

### 4. Build and Test

1. Build the extension:
   ```bash
   npm run build
   ```

2. Load the extension in Chrome:
   - Go to `chrome://extensions/`
   - Enable "Developer mode"
   - Click "Load unpacked"
   - Select the `dist` folder

3. Test the license flow:
   - Open the extension
   - You should see the license activation screen
   - Enter a valid license key (or `DEV_LICENSE` if in dev mode)
   - Verify that it activates successfully

## How It Works

### License Validation Flow

1. **On Extension Load:**
   - Extension checks for stored license key
   - If no key found → Show license activation screen
   - If key found → Check validation timestamp
   - If last validated < 7 days ago → Use cached validation
   - If last validated > 7 days ago → Revalidate with Gumroad API
   - If revalidation fails but cache < 30 days → Allow usage (grace period for offline)
   - If revalidation fails and cache > 30 days → Show license screen

2. **License Activation:**
   - User enters license key
   - Extension sends validation request to Gumroad API
   - If valid → Encrypt and store key + purchase data
   - If invalid → Show error message with purchase link

3. **License Checking:**
   - License is cached for 7 days to reduce API calls
   - Automatic revalidation after 7 days
   - Grace period of 30 days for offline/network issues
   - Warning banner shown when revalidation needed

### Security Features

- License keys are encrypted using XOR encryption before storage
- Keys are validated server-side via Gumroad API
- No plaintext storage of license keys
- Validation responses are cached to prevent API abuse

### Storage Schema

License data is stored in `chrome.storage.local` with these keys:

```javascript
{
  "populate_license_key": "encrypted_key_string",
  "populate_license_validated_at": 1234567890,
  "populate_license_email": "user@example.com",
  "populate_license_product": "Populate Form Filler"
}
```

## License Revalidation System

The extension implements a smart revalidation system to balance security, user experience, and API usage.

### Revalidation Timeline

```
Day 0:      License activated and validated
            ↓
Day 1-6:    Use cached validation (no API calls)
            ↓
Day 7:      Automatic revalidation triggered
            → Success: Cache updated, continue usage
            → Failure: Enter grace period
            ↓
Day 8-29:   Grace period (offline mode)
            → Warning banner shown
            → Full functionality available
            → Days remaining countdown
            ↓
Day 30+:    Grace period expired
            → License required
            → Show activation screen
```

### Why 7-Day Revalidation?

**Benefits:**
- Prevents unlimited license key sharing
- Detects refunded/chargebacked purchases
- Reduces API calls (vs daily validation)
- Allows reasonable offline usage

**User Impact:**
- Minimal: Checks happen automatically
- Transparent: Warning banners inform users
- Flexible: 30-day grace period for travel/offline work

### Offline Usage Support

The extension is designed to work offline for up to 30 days:

1. **Days 0-7**: Normal usage with cached validation
2. **Days 8-30**: Grace period with warning banner
3. **Day 30+**: Revalidation required to continue

This ensures users can:
- Work without internet for extended periods
- Travel without losing access
- Handle temporary network issues
- Not be locked out due to server downtime

### Manual Revalidation

Users can manually trigger revalidation in Settings:

1. Go to Settings (⚙️)
2. Scroll to License section
3. Click "Revalidate" button
4. Extension checks with Gumroad API
5. Status updates immediately

**Use cases:**
- After purchase to verify immediately
- Before extended offline period
- To clear warning banners
- To test license validity

## API Reference

### LicenseManager Methods

#### `validateLicense(licenseKey)`
Validates a license key with Gumroad API.

**Parameters:**
- `licenseKey` (string): The license key to validate

**Returns:**
```javascript
{
  success: boolean,
  error?: string,
  data?: {
    purchase: {
      email: string,
      product_name: string,
      sale_timestamp: string
    }
  }
}
```

#### `storeLicense(licenseKey, purchaseData)`
Stores encrypted license key in chrome.storage.local.

**Parameters:**
- `licenseKey` (string): The license key to store
- `purchaseData` (object): Purchase data from Gumroad

#### `checkLicense(forceRevalidate)`
Checks if stored license is valid.

**Parameters:**
- `forceRevalidate` (boolean): Force revalidation with API (default: false)

**Returns:**
```javascript
{
  valid: boolean,
  checking?: boolean,
  needsActivation?: boolean,
  error?: string,
  warning?: string
}
```

#### `revokeLicense()`
Clears stored license data.

#### `getPurchaseUrl()`
Returns the Gumroad purchase URL.

## User Interface

### License Activation Screen
- Shown on first launch or when license is invalid
- Input field for license key
- "Activate License" button
- Link to purchase page
- Clear error messages for invalid keys

### Settings - License Management
- Shows "Active License" status when valid
- Warning banner if license needs revalidation
- "Revalidate" button to manually check license
- "Deactivate" button to revoke license
- Accessible from settings (⚙️ button)

## Error Handling

The system handles various error scenarios:

### Network Errors
- Shows: "Unable to verify license online. X days remaining until revalidation required."
- Grace period: 30 days before blocking functionality
- User can continue working offline during grace period

### Invalid License Key
- Shows: "Invalid license key" with purchase link
- Provides clear call-to-action to purchase

### Expired License
- Shows: "License validation failed. Please check your license key."
- Allows user to re-enter or purchase new key

## Testing Checklist

### Basic Functionality
- [ ] License activation screen shows on first launch
- [ ] Valid license key activates successfully
- [ ] Invalid license key shows error message
- [ ] Settings show "Active License" when valid
- [ ] "Deactivate" button revokes license correctly
- [ ] Extension blocks "Generate Mappings" without license
- [ ] Purchase link opens correct Gumroad page
- [ ] License persists across extension reloads

### Revalidation & Caching
- [ ] License cached for 7 days (no API calls within 7 days)
- [ ] Automatic revalidation after 7 days
- [ ] Warning banner shows when revalidation needed
- [ ] "Revalidate" button in settings works
- [ ] Grace period allows offline usage (30 days)
- [ ] Grace period countdown shows days remaining

### Error Handling
- [ ] Network errors trigger grace period
- [ ] Invalid keys show clear error messages
- [ ] Expired licenses are blocked after grace period
- [ ] Dev mode warning shows when DEV_MODE enabled
- [ ] All errors are user-friendly and actionable

### UI/UX
- [ ] License UI matches Soft Grey theme
- [ ] Purchase button has hover effect
- [ ] Input field auto-trims whitespace
- [ ] Enter key activates license
- [ ] Loading states show during validation
- [ ] Success feedback after activation

## Troubleshooting

### "Product ID and license key are required" error
- Check that `PRODUCT_ID` is set correctly in `src/lib/license.js`
- Verify the license key is not empty

### "Gumroad API Error"
- Verify your product has license keys enabled in Gumroad
- Check that the product ID matches your Gumroad product
- Ensure the license key is valid and not already used (if single-use)

### License not persisting
- Check browser console for storage errors
- Verify chrome.storage permissions in manifest.json

### Always showing license screen
- Check if DEV_MODE is accidentally disabled in production
- Verify license validation is succeeding (check console logs)

## Production Deployment

Before deploying to production:

1. ✅ Set `DEV_MODE: false` in `src/lib/license.js`
2. ✅ Update `PRODUCT_ID` with real Gumroad product ID
3. ✅ Update `PURCHASE_URL` with real Gumroad purchase link
4. ✅ Test complete license flow with real license key
5. ✅ Test invalid license key handling
6. ✅ Test license revocation
7. ✅ Verify purchase link works correctly
8. ✅ Build production version: `npm run build`
9. ✅ Test built extension before publishing

## Support

For issues or questions:
- Check browser console for detailed error logs
- All license operations log to console with `[License]` prefix
- Gumroad API documentation: https://help.gumroad.com/article/76-license-keys

## License System Architecture

```
┌─────────────────┐
│   User Opens    │
│   Extension     │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Check License  │◄──────┐
│   in Storage    │       │
└────────┬────────┘       │
         │                │
         ▼                │
    ┌────────┐           │
    │ Valid? │           │
    └───┬────┘           │
        │                │
   ┌────┴────┐          │
   │         │          │
  YES       NO          │
   │         │          │
   ▼         ▼          │
┌──────┐  ┌──────────┐ │
│ Allow│  │  Show    │ │
│ Use  │  │ License  │ │
└──────┘  │  Screen  │ │
          └────┬─────┘ │
               │       │
               ▼       │
          ┌─────────┐ │
          │  User   │ │
          │ Enters  │ │
          │   Key   │ │
          └────┬────┘ │
               │      │
               ▼      │
          ┌─────────┐│
          │Validate ││
          │   via   ││
          │Gumroad  ││
          │   API   ││
          └────┬────┘│
               │     │
          ┌────┴─┐  │
          │Valid?│  │
          └───┬──┘  │
              │     │
         ┌────┴─┐  │
         │      │  │
        YES    NO  │
         │      │  │
         ▼      │  │
      ┌──────┐ │  │
      │Store │ │  │
      │ Key  │ │  │
      └───┬──┘ │  │
          │    │  │
          ├────┘  │
          │       │
          └───────┘
```

## Files Modified

### New Files:
- `/Users/atulrokkam/Form Filler/src/lib/license.js` - License validation logic
- `/Users/atulrokkam/Form Filler/LICENSE_SETUP.md` - This documentation

### Modified Files:
- `/Users/atulrokkam/Form Filler/src/lib/storage.js` - Added license storage functions
- `/Users/atulrokkam/Form Filler/manifest.json` - Added Gumroad API permission
- `/Users/atulrokkam/Form Filler/extension/background.js` - Added license validation handler
- `/Users/atulrokkam/Form Filler/src/content/App.jsx` - Added license UI and checking logic

## Next Steps

1. Create your Gumroad product
2. Configure the extension with your product details
3. Test thoroughly with both valid and invalid keys
4. Deploy to Chrome Web Store
5. Start selling!
