# License System Documentation

This document consolidates all information about the Gumroad license system integration.

> [!NOTE]  
> The license system is **optional**. You can distribute the extension for free by keeping `DEV_MODE: true` in production, or use this system to monetize via Gumroad.

---

## Overview

Populate includes an integrated license validation system that works with Gumroad:

- **Product**: Pay once, use forever
- **Validation**: License keys validated against Gumroad
- **Grace Period**: 7 days offline grace period
- **Dev Mode**: Bypass for development/testing

---

## Quick Setup (5 Minutes)

### 1. Create Gumroad Product

1. Sign up at [gumroad.com](https://gumroad.com)
2. Create new product:
   - **Name**: "Populate Form Filler"
   - **Price**: $8.99 (or your choice)
   - **Type**: Digital Product
3. Enable license keys:
   - Settings → Advanced
   - Toggle "Generate license keys" ON
   - Set "Uses per key": 1
4. Get your Product ID:
   - Product edit URL: `https://gumroad.com/products/PRODUCT_ID/edit`
   - Copy the `PRODUCT_ID` part

### 2. Configure Extension

Edit `src/lib/license.js`:

```javascript
const CONFIG = {
  PRODUCT_ID: 'abc123xyz',  // Your Gumroad product ID
  PURCHASE_URL: 'https://gumroad.com/l/your-link',
  DEV_MODE: false,  // CRITICAL: Set to false for production!
};
```

### 3. Build & Deploy

```bash
npm run build
```

That's it! Extension now requires license activation.

---

## How It Works

### First Launch (No License)
1. User opens extension
2. Sees license activation screen
3. Can either:
   - Enter license key (if purchased)
   - Click "Purchase for $8.99" → Gumroad checkout

### After Purchase
1. User completes Gumroad purchase
2. Receives email with license key
3. Enters key in extension
4. Extension calls Gumroad API to validate
5. If valid, stores license locally
6. Extension unlocks

### Subsequent Launches
1. Extension checks stored license
2. Revalidates every 24 hours (if online)
3. Works offline for 7 days (grace period)
4. No interruption to user

---

## Configuration Reference

### DEV_MODE

**Development** (`DEV_MODE: true`):
- Bypasses all license checks
- Useful for testing
- Shows warning in console

**Production** (`DEV_MODE: false`):
- Enforces license validation
- Required for paid distribution
- **CRITICAL**: Must be false before publishing!

### Product Configuration

```javascript
const CONFIG = {
  // Your Gumroad product ID
  PRODUCT_ID: 'abc123xyz',
  
  // Your Gumroad product URL
  PURCHASE_URL: 'https://gumroad.com/l/populate',
  
  // Development bypass
  DEV_MODE: false,  // false for production!
  
  // Grace period (days)
  OFFLINE_GRACE_DAYS: 7,
  
  // Revalidation interval (hours)
  REVALIDATION_INTERVAL: 24,
};
```

---

## User Experience Flow

### Happy Path
1. User purchases on Gumroad → $8.99
2. Receives email: "Your license key: XXXX-XXXX-XXXX"
3. Installs extension
4. Enters license key
5. Clicks "Activate"
6. ✅ "License activated successfully!"
7. Extension works forever

### Error Cases

**Invalid License Key**
- Error: "Invalid license key"
- Action: Double-check for typos, ensure copied fully

**Already Used License**
- Error: "License key already activated"
- Action: Contact support for deactivation

**Network Error**
- Tries to validate
- If fails, uses grace period
- Works offline for 7 days
- Shows warning: "Validation pending"

---

## Testing

### Test with Real License Key

1. Make test purchase on Gumroad
2. Use provided license key
3. Verify activation flow
4. Check Settings shows "Active License"
5. Test deactivation/reactivation

### Test Without License

1. Clean install (no stored license)
2. Should show license screen
3. Should block functionality
4. Purchase link should work

### Test Offline Mode

1. Activate valid license
2. Disconnect internet
3. Extension should work normally
4. Reconnect after 7 days
5. Should prompt for revalidation

---

## Distribution Strategies

### Option 1: Free Extension
```javascript
DEV_MODE: true  // No license required
```
No license checks, completely free.

### Option 2: Paid via Gumroad (Manual Install)
```javascript
DEV_MODE: false
PURCHASE_URL: 'https://gumroad.com/l/populate'
```
Users buy on Gumroad, manually install extension, activate with license.

### Option 3: Freemium (Chrome Web Store + Gumroad)
1. Free tier: Limited functionality
2. Pro tier: Full features via Gumroad license
3. Modify code to check license before premium features

---

## Revenue & Analytics

### Gumroad Dashboard

Track:
- Total sales
- License activations (via API logs)
- Conversion rate (landing page → purchase)
- Customer emails

### Extension Analytics

Log (without PII):
- Install count
- License activation rate
- Feature usage
- Errors

---

## Troubleshooting

### "DEV_MODE still enabled in production!"

Check console. If you see this warning:
```javascript
DEV_MODE: false  // Set in src/lib/license.js
```
Rebuild: `npm run build`

### "License validation fails with real key"

1. Verify `PRODUCT_ID` matches Gumroad
2. Check license key is from correct product
3. Ensure license keys are enabled on Gumroad
4. Try generating new test key

### Users can't activate

1. Check Gumroad license system is enabled
2. Verify `PRODUCT_ID` is correct
3. Ensure user copied full key (no spaces/truncation)
4. Check their internet connection

---

## Security Considerations

### License Storage
- Stored in Chrome's encrypted storage
- Never exposed to web pages
- Per-user, per-device

### API Validation
- Validation happens via Gumroad API
- Keys are single-use by default
- Cannot be shared across devices (configurable)

### Bypassing
- Technically possible with code modification
- Trade-off: Trust + convenience vs. DRM overhead
- Most users will purchase if value is clear

---

## Grace Period Details

**Purpose**: Allow offline usage without constant validation

**How it works**:
1. License validated successfully
2. Timestamp stored: `lastValidated`
3. If offline, check if `now - lastValidated < 7 days`
4. If yes, allow usage
5. If no, require revalidation

**User message** (if approaching limit):
> "License validation pending. Connect to internet to revalidate."

---

## Support Scenarios

### User: "I lost my license key"
→ Check Gumroad purchase email or Gumroad Library

### User: "License shows as already used"
→ Gumroad allows 1 use by default. You can manually reset on Gumroad dashboard.

### User: "Can I transfer to new computer?"
→ Deactivate on old computer (Settings → Deactivate), then activate on new one.

---

## Going Live Checklist

Before production deployment:

- [ ] `DEV_MODE: false` in `src/lib/license.js`
- [ ] `PRODUCT_ID` matches Gumroad product
- [ ] `PURCHASE_URL` points to Gumroad product
- [ ] Tested with real Gumroad license key
- [ ] Purchase flow works end-to-end
- [ ] Grace period works as expected
- [ ] Settings revalidation works
- [ ] Deactivation works
- [ ] Clean build: `rm -rf dist && npm run build`

---

## Disabling License System

To distribute for free:

1. Set `DEV_MODE: true` in `src/lib/license.js`
2. Remove license UI references (optional)
3. Rebuild

**OR** just remove the license system entirely by removing `src/lib/license.js` and its references.

---

## Further Reading

- **Full Deployment Checklist**: [DEPLOYMENT_CHECKLIST.md](DEPLOYMENT_CHECKLIST.md)
- **Build Instructions**: [BUILD.md](BUILD.md)
- **Gumroad Docs**: https://help.gumroad.com/article/76-license-keys

---

**Questions?** See [User Guide](../guides/USER_GUIDE.md) or email support.
