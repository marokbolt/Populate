# API Keys Guide

This guide explains how to obtain and configure API keys for each AI provider supported by Populate.

## Overview

Populate supports three AI providers:

| Provider | Best For | Pricing | Free Tier |
|----------|----------|---------|-----------|
| **Gemini** | Getting started, general use | Free tier available | ✅ 60 req/min |
| **Claude** | Highest quality results | ~$3 per 1M tokens | ❌ Paid only |
| **OpenAI** | Whisper voice transcription | ~$0.006/min audio | ❌ Paid only |

You only need ONE API key to use Populate. Choose based on your needs and budget.

---

## Gemini API (Google) - FREE TIER ⭐

### Why Choose Gemini?
- **FREE tier** with generous limits (60 requests per minute)
- Fast response times
- Great for testing and moderate usage
- Supports both text and audio processing

### How to Get Your Key

1. **Visit Google AI Studio**
   - Go to: https://aistudio.google.com/app/apikey
   - Sign in with your Google account

2. **Create API Key**
   - Click **"Create API Key"**
   - Choose "Create API key in new project" (recommended)
   - Copy the key immediately - **it won't be shown again!**

3. **Save Your Key**
   - Store it somewhere safe (password manager recommended)
   - Paste it into Populate's settings

### Free Tier Limits
- **60 requests per minute**
- **1,500 requests per day**
- Perfect for typical form-filling usage

### Pricing (if you exceed free tier)
- Pay-as-you-go pricing
- ~$0.075 per 1M input tokens
- ~$0.30 per 1M output tokens

### Models Used
- **Gemini 1.5 Flash** (text/audio processing)
- **Gemini 1.5 Pro** (complex forms, optional)

---

## Claude API (Anthropic) - PAID

### Why Choose Claude?
- **Highest quality** transcriptions and reasoning
- Best at understanding complex, nuanced forms
- Excellent context understanding
- Great for professional/business use

### How to Get Your Key

1. **Visit Anthropic Console**
   - Go to: https://console.anthropic.com/
   - Create account or sign in

2. **Add Credits**
   - Go to **Billing** → **Credits**
   - Add minimum $5 in credits
   - Payment via credit card

3. **Generate API Key**
   - Go to **API Keys** section
   - Click **"Create Key"**
   - Give it a name (e.g., "Populate Extension")
   - Copy the key (shown only once!)

4. **Configure in Populate**
   - Paste key in Populate settings
   - Select "Claude" as provider

### Pricing
- **Claude 3.5 Sonnet**: $3 per 1M input tokens, $15 per 1M output tokens
- **Typical usage**: $0.10-0.50 per form (depending on complexity)
- **Voice transcription**: ~$0.05 per minute of audio

### Models Used
- **Claude 3.5 Sonnet** (all operations)

---

## OpenAI API - PAID

### Why Choose OpenAI?
- **Whisper** - Industry-leading voice transcription
- GPT-4 for complex reasoning
- Widely trusted and documented

### How to Get Your Key

1. **Visit OpenAI Platform**
   - Go to: https://platform.openai.com/
   - Sign in or create account

2. **Add Payment Method**
   - Go to **Billing** → **Payment methods**
   - Add credit card
   - Set spending limits (recommended: $5-10/month)

3. **Create API Key**
   - Go to **API keys** section
   - Click **"Create new secret key"**
   - Name it (e.g., "Populate Form Filler")
   - Copy key (shown only once!)

4. **Configure in Populate**
   - Paste into Populate settings
   - Select "OpenAI" as provider

### Pricing
- **Whisper (audio transcription)**: $0.006 per minute
- **GPT-4o**: $2.50 per 1M input tokens, $10 per 1M output tokens
- **Typical usage**: $0.05-0.20 per form

### Models Used
- **Whisper-1** (voice transcription)
- **GPT-4o** (text processing and form filling)

---

## Which Provider Should I Choose?

### 🆓 Start with Gemini if:
- You're new to Populate
- You want to test before committing
- You fill forms occasionally (< 50/day)
- Budget is a concern

### 💼 Use Claude if:
- You need highest quality results
- You're using for professional/business purposes
- Forms are complex or mission-critical
- Budget allows ~$0.50 per form

### 🎤 Use OpenAI if:
- Voice transcription is your primary use case
- You already have OpenAI credits
- You need GPT-4 specifically

### 💡 Pro Tip: Use Multiple Keys
You can configure all three providers and switch between them:
- **Gemini**: General forms (free)
- **Claude**: Complex business forms (paid)
- **OpenAI**: Voice transcription (paid)

---

## Configuring in Populate

### Step 1: Open Settings
1. Click the Populate extension icon
2. Click the **⚙️ Settings** gear icon

### Step 2: Enter API Key
1. Select your provider (Gemini/Claude/OpenAI)
2. Paste your API key
3. Click **"Save Settings"**

### Step 3: Test
1. Go to any form page
2. Try voice or text input
3. Verify it processes correctly

### Switching Providers
You can change providers anytime in Settings. Your API keys are saved locally in Chrome.

---

## Security & Privacy

### Where are keys stored?
- **Locally** in Chrome's secure storage
- Never sent to Populate servers (we don't have servers!)
- Only sent directly to your chosen AI provider's API

### Can others access my keys?
- No, keys are encrypted by Chrome
- Each Chrome profile has separate storage
- Keys don't sync across devices (for security)

### Best Practices
1. **Don't share** your API keys
2. **Rotate keys** every few months
3. **Set spending limits** on paid providers
4. **Revoke old keys** if you stop using them
5. **Use password manager** to store backup copies

---

## Cost Estimates

### Typical Usage (50 forms/month)

| Provider | Cost/Form | Monthly Cost |
|----------|-----------|--------------|
| Gemini   | $0.00    | **FREE** ✅   |
| Claude   | $0.30    | $15          |
| OpenAI   | $0.10    | $5           |

### Heavy Usage (500 forms/month)

| Provider | Cost/Form | Monthly Cost |
|----------|-----------|--------------|
| Gemini   | $0.01    | $5           |
| Claude   | $0.25    | $125         |
| OpenAI   | $0.08    | $40          |

*Estimates based on average form complexity. Actual costs vary.*

---

## Troubleshooting

### "Invalid API Key" error
1. Verify you copied the entire key (no spaces/line breaks)
2. Check you selected the correct provider
3. Confirm key is active in provider dashboard
4. Try generating a new key

### "Rate limit exceeded"
**Gemini**: You've hit the 60 req/min or 1,500 req/day limit
- Wait a few minutes and try again
- Consider upgrading to paid tier

**Claude/OpenAI**: You've hit account limits
- Add more credits
- Increase spending limits
- Wait for limit reset (usually hourly/daily)

### "Insufficient credits"
**Claude**: Add more credits in console
**OpenAI**: Add payment method or increase limit

### API calls failing
1. Check your internet connection
2. Verify API key hasn't been revoked
3. Check provider status page:
   - Gemini: https://status.cloud.google.com/
   - Anthropic: https://status.anthropic.com/
   - OpenAI: https://status.openai.com/

---

## Getting Help

- **Setup issues**: See [User Guide](USER_GUIDE.md)
- **Extension bugs**: See [Debugging Guide](../technical/DEBUGGING.md)
- **Billing questions**: Contact your AI provider directly
- **General support**: support@populate.ai

---

**Ready to get started? Get your free Gemini key now!** 🚀  
👉 https://aistudio.google.com/app/apikey
