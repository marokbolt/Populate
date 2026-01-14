# User Guide - Populate Form Filler

Welcome to Populate! This guide will help you get the most out of your AI-powered form filling assistant.

## Table of Contents
1. [First-Time Setup](#first-time-setup)
2. [Getting API Keys](#getting-api-keys)
3. [Using the Extension](#using-the-extension)
4. [Supported Websites](#supported-websites)
5. [Troubleshooting](#troubleshooting)
6. [FAQ](#faq)

---

## First-Time Setup

### 1. Install the Extension
See [Installation Guide](INSTALLATION_GUIDE.md) for detailed installation steps.

### 2. Configure API Keys
On first launch, youll see the setup screen:

1. **Choose your AI provider**:
   - **Gemini** (Recommended for beginners - FREE tier available)
   - **Claude** (Best quality, paid)
   - **OpenAI** (GPT-4, paid)

2. **Enter your API key**
   - Get free Gemini key: https://aistudio.google.com/app/apikey
   - See [API Keys Guide](API_KEYS.md) for other providers

3. **Click "Save Settings"**

### 3. Activate License (if purchased)
If you purchased a license:
1. Check your email for the license key
2. Paste it in the license activation screen
3. Click "Activate License"

---

## Getting API Keys

### Gemini API (FREE Tier Available) ⭐
**Best for**: Getting started, testing, moderate usage

1. Visit [Google AI Studio](https://aistudio.google.com/app/apikey)
2. Sign in with your Google account
3. Click "Create API Key"
4. Copy the key immediately (it won't be shown again)

**Free tier**: 60 requests per minute

### Claude API (Paid)
**Best for**: Highest quality transcriptions and form filling

1. Visit [Anthropic Console](https://console.anthropic.com/)
2. Create an account
3. Go to API Keys section
4. Generate new key
5. Add credits to your account ($5 minimum)

**Cost**: ~$3 per million tokens (varies by model)

### OpenAI API (Paid)
**Best for**: Whisper voice transcription

1. Visit [OpenAI Platform](https://platform.openai.com/api-keys)
2. Create account or sign in
3. Create new API key
4. Add payment method

**Cost**: Whisper is $0.006 per minute of audio

See [API Keys Guide](API_KEYS.md) for more details.

---

## Using the Extension

### Method 1: Voice Input 🎤

Perfect for: Verbal information, phone calls, interviews

1. Open Populate on any form page
2. Click the **Microphone button**
3. Speak your information clearly
4. Click **Stop** when done
5. Wait for AI to transcribe (~2-5 seconds)
6. Review the transcribed text
7. Click **"Generate Mappings"**
8. Click **"Fill Form"**

**Example**: 
> "My name is John Smith, email john@example.com, phone 555-1234, address 123 Main Street, San Francisco, CA 94102"

### Method 2: File Upload 📁

Perfect for: CSVs, PDFs, invoices, receipts, structured data

1. Click **"Upload File"** or drag & drop
2. Supported formats:
   - CSV / XLSX (spreadsheets)
   - PDFs (invoices, forms, documents)
   - Images (screenshots, photos of documents)
3. AI extracts all visible data
4. Click **"Generate Mappings"**
5. Preview the field mappings
6. Click **"Fill Form"**

**Pro tip**: For CSVs with multiple rows, the AI will ask which row to use.

### Method 3: Text/Paste 📝

Perfect for: Quick data entry, copied information

1. Type or paste your information into the text area
2. No specific format required - just natural text
3. Click **"Generate Mappings"**
4. Click **"Fill Form"**

### Method 4: Screenshot Context 📸

The extension automatically captures a screenshot of the form to understand visual context. This helps with:
- Complex multi-page forms
- Forms with unclear labels
- Conditional fields
- Dynamic forms

No action needed - this happens automatically!

---

## Supported Websites

### ✅ Fully Supported
- **Google Forms** - All field types
- **Salesforce** - CRM forms, leads, contacts
- **NetSuite** - ERP forms
- **Typeform** - Single-field multi-step forms
- **Standard HTML forms** - Most websites

### ⚠️ Partially Supported
- **Shadow DOM websites** - May require manual field selection
- **Heavy JavaScript frameworks** - Forms that load dynamically

### ❌ Not Supported
- **File uploads** - Cannot upload files to forms (yet)
- **CAPTCHAs** - You'll need to complete these manually
- **Payment forms** - For security, the extension doesn't touch payment fields

---

## Troubleshooting

### "No fields detected"
**Solution**:
1. Make sure you're on a page with form inputs
2. Refresh the page and try again
3. Click directly into a form field first
4. Try the "Scan Page" button (if available)

### "API key invalid"
**Solution**:
1. Double-check you copied the entire key (no spaces)
2. Verify the key is for the correct provider
3. Check your API dashboard to confirm key is active
4. Try creating a new key

### "Transcription failed"
**Solution**:
1. Check your microphone permissions in Chrome
2. Speak more clearly and closer to mic
3. Try a different AI model
4. Check your API key has remaining quota

### Voice recording shows "Permission denied"
**Solution**:
1. Chrome → Settings → Privacy → Site Settings → Microphone
2. Allow for all sites or add exception for forms you use
3. Restart Chrome

### Fields are filled incorrectly
**Solution**:
1. Be more specific in your input ("Billing address: ..." vs just "123 Main St")
2. Use the preview before clicking "Fill Form"
3. Manually edit individual fields in the preview
4. Try adding more context to your input

### Extension not appearing
**Solution**:
1. Go to `chrome://extensions/`
2. Verify "Populate" is enabled
3. Pin the extension (click puzzle icon 🧩 → pin Populate)
4. Reload the extension
5. Refresh your form page

---

## FAQ

### Q: Do you store my data?
**A**: No. All data is processed in real-time and never stored. API calls go directly to your chosen AI provider.

### Q: Can I use multiple AI providers?
**A**: Yes! You can switch between Gemini, Claude, and OpenAI anytime in Settings.

### Q: Does this work offline?
**A**: No, an internet connection is required to call the AI APIs.

### Q: How accurate is the form filling?
**A**: With good input data, 90-95% accuracy. Always review before submitting important forms.

### Q: Can I use this for work/commercial purposes?
**A**: Yes! The lifetime license includes commercial use.

### Q: What about GDPR/privacy compliance?
**A**: The extension processes data on-device and via your own API keys. You control what data you input. Review your AI provider's privacy policy for details on how they handle data.

### Q: Can I get a refund?
**A**: Please contact support within 14 days if you're not satisfied.

### Q: How do I update the extension?
**A**: 
- **Chrome Web Store version**: Updates automatically
- **Manual installation**: Download new version and reload in `chrome://extensions/`

---

## Tips for Best Results

1. **Be specific**: "Full name: John Smith" is better than just "John Smith"
2. **Use context**: "Invoice from Acme Corp, dated Jan 15, amount $250" 
3. **Preview first**: Always review the field mappings before clicking "Fill"
4. **Edit mappings**: Click any field in preview to edit before filling
5. **Save templates**: For recurring forms, save your data as a CSV for reuse

---

## Need More Help?

- **Technical issues**: Check [Debugging Guide](../technical/DEBUGGING.md)
- **API setup**: See [API Keys Guide](API_KEYS.md)
- **Installation problems**: Review [Installation Guide](INSTALLATION_GUIDE.md)
- **Email support**: support@populate.ai (replace with your actual email)

---

**Enjoy Populate! 🚀**
