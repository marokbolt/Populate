# Populate Extension - Debugging Guide

## ✅ All Fixes Applied

### Fixed Issues:
1. **"Stuck on Synthesizing" Bug** - Added proper error handling with guaranteed view reset
2. **Rebranded to "Populate"** - All references updated
3. **Dual-theme system** - Light (Soft Grey) and Dark (Zinc Minimal)
4. **Session persistence** - Saves mappings/context per tab
5. **Pill button styling** - All buttons now use rounded pill design
6. **Comprehensive logging** - Debug console logs for troubleshooting

---

## 🚀 How to Install & Test

### 1. Load Extension in Chrome
```bash
# The extension is built and ready in the dist/ folder
```

1. Open Chrome and go to `chrome://extensions`
2. Enable **Developer mode** (top-right toggle)
3. Click **"Load unpacked"**
4. Navigate to `/Users/atulrokkam/Form Filler/dist`
5. Click **"Select"**

### 2. Test on a Form Page
- Go to any page with a form (e.g., Google Forms, job application, contact form)
- Click the Populate extension icon in Chrome toolbar
- The extension should open in light mode (Soft Grey theme)

---

## 🐛 Debugging "Stuck on Synthesizing" Issue

### Check Console Logs

**Step 1: Open DevTools on the Page**
1. Right-click on the page → "Inspect"
2. Go to **Console** tab
3. Look for `[Populate]` logs

**Expected Log Sequence:**
```
[Populate] Starting analysis...
[Populate] Detected fields: X
[Populate] Capturing screenshot...
[Populate] Screenshot captured: true
[Populate] Calling LLM with provider: gemini
[Populate] LLM payload: {provider: "gemini", hasImage: true, contextLength: XXX}
[Populate] LLM response received: {success: true, data: [...]}
[Populate] LLM success, data: [...]
[Populate] Final response: [...]
```

**If it gets stuck, check WHERE it stops:**

### Common Issues & Solutions

#### Issue 1: No Fields Detected
```
[Populate] Detected fields: 0
[Populate] Error: No form fields detected on this page
```
**Solution:** The page doesn't have standard form inputs. Try a different page with `<input>`, `<textarea>`, or `<select>` elements.

#### Issue 2: No Context Provided
```
[Populate] Error: Please provide some context
```
**Solution:** Add text in the textarea or upload a file before clicking "Generate Mappings"

#### Issue 3: Screenshot Fails
```
[Populate] Screenshot captured: false
```
**Solution:** Check background script (see below)

#### Issue 4: LLM Call Never Returns
```
[Populate] Calling LLM with provider: gemini
[Populate] LLM payload: {...}
(no response after this)
```
**Solution:**
- Check API key in settings (⚙️ button)
- Check background script console (see below)
- Check internet connection
- Verify API quota (not exceeded)

#### Issue 5: Invalid API Key
```
[Populate] LLM failed: Invalid API key or quota exceeded
```
**Solution:**
- Go to settings (⚙️)
- Regenerate API key from provider:
  - **Gemini**: https://makersuite.google.com/app/apikey
  - **Claude**: https://console.anthropic.com/settings/keys
  - **OpenAI**: https://platform.openai.com/api-keys
- Paste new key and click "Save Settings"

---

## 🔍 Check Background Script Console

The background script handles API calls. If LLM calls fail, check here:

**Step 1: Open Background Script Console**
1. Go to `chrome://extensions`
2. Find "Populate" extension
3. Click **"service worker"** (blue link)
4. This opens a new DevTools window

**Step 2: Look for Errors**
```javascript
// Expected output:
Populate Background Service Worker Initialized
Populate Extension Installed

// If you see errors here, they'll explain the issue
```

**Common Background Script Errors:**

### Error: "Failed to fetch"
```
TypeError: Failed to fetch
```
**Cause:** No internet connection or API endpoint unreachable
**Solution:** Check internet connection, try again

### Error: "Invalid API Key"
```
Error: Request failed with status 401
```
**Cause:** Wrong or expired API key
**Solution:** Generate new API key and save in settings

### Error: "Quota exceeded"
```
Error: Request failed with status 429
```
**Cause:** API rate limit or quota exceeded
**Solution:** Wait or upgrade API plan

---

## 🎨 Theme Switching

### Test Theme Toggle
1. Click settings (⚙️)
2. Click "🌙 Dark Mode" or "☀️ Light Mode"
3. Theme should switch immediately
4. Close and reopen extension - theme should persist

### If Theme Doesn't Switch
**Check:**
1. Open Console, look for `shadowRoot.host.setAttribute` calls
2. Verify theme is saved:
   - Open DevTools → Application → Storage → Local Storage → chrome-extension://...
   - Look for `populate_theme` key
3. If missing, check storage.js is loaded correctly

---

## 💾 Session Persistence

### Test Session Restore
1. Add context text: "John Doe, email: john@example.com"
2. Click "Generate Mappings"
3. Close extension popup (click X)
4. Reopen extension on same tab
5. **Expected:** Context text should still be there

### If Session Doesn't Persist
**Check Console for:**
```
[Populate] GET_TAB_ID response
[Populate] Session loaded: {...}
```

**Debug storage:**
```javascript
// In console, run:
chrome.storage.local.get(null, (items) => console.log(items))
```

Look for keys like:
- `populate_session_{tabId}_{domain}`
- `populate_provider`
- `populate_apiKey`
- `populate_theme`

---

## 📊 Testing Checklist

### Basic Functionality
- [ ] Extension loads without errors
- [ ] Settings page opens (⚙️ button)
- [ ] Can save API key and provider
- [ ] Can add context text
- [ ] Can upload CSV/XLSX files
- [ ] Voice recording button appears (🎤)
- [ ] "Generate Mappings" button is clickable

### Advanced Features
- [ ] Screenshot capture works
- [ ] LLM call succeeds (check both consoles)
- [ ] Field mappings appear in review screen
- [ ] Can edit mapped values
- [ ] "Confirm & Fill All" populates form fields
- [ ] Theme switching works (light ↔ dark)
- [ ] Session persists after closing/reopening

### Error Handling
- [ ] Shows error if no fields detected
- [ ] Shows error if no context provided
- [ ] Shows error if API key invalid
- [ ] Returns to input screen on error (doesn't stay stuck)
- [ ] Timeout shows error after 60 seconds

---

## 🛠️ Manual Debug Commands

### Check Extension State
Open console on page and run:

```javascript
// Check if extension is injected
console.log(document.querySelector('div[id^="populate-"]'))

// Check storage
chrome.storage.local.get(null, console.log)

// Force clear session
chrome.storage.local.clear()

// Check tab ID
chrome.runtime.sendMessage({type: 'GET_TAB_ID'}, console.log)
```

### Test API Call Manually
In background script console:

```javascript
// Test Gemini API
fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=YOUR_API_KEY', {
  method: 'POST',
  headers: {'Content-Type': 'application/json'},
  body: JSON.stringify({
    contents: [{
      parts: [{text: 'Test'}]
    }]
  })
}).then(r => r.json()).then(console.log)
```

---

## 🔧 Rebuilding After Changes

If you modify source files:

```bash
cd "/Users/atulrokkam/Form Filler"
npm run build
```

Then in Chrome:
1. Go to `chrome://extensions`
2. Click reload icon (🔄) on Populate extension

---

## 📝 Known Limitations

1. **Content Script Permissions**: Some pages block content scripts (Chrome Web Store, chrome:// pages)
2. **Shadow DOM**: Forms inside closed shadow roots won't be detected
3. **iframes**: Cross-origin iframe forms are blocked by browser security
4. **Dynamic Forms**: Forms loaded after extension runs won't be detected (need to reopen extension)

---

## 🆘 Emergency Reset

If everything is broken:

### Reset Extension Data
```javascript
// In console:
chrome.storage.local.clear(() => {
  console.log('Storage cleared');
  location.reload();
})
```

### Reinstall Extension
1. `chrome://extensions`
2. Remove "Populate"
3. Rebuild: `npm run build`
4. Load unpacked again from `dist/`

---

## 🎯 Success Criteria

Extension is working correctly when:
- ✅ Loads without console errors
- ✅ Detects form fields on page
- ✅ Captures screenshot successfully
- ✅ Sends payload to LLM (check logs)
- ✅ Receives response from LLM (check logs)
- ✅ Displays field mappings in review screen
- ✅ Fills form fields correctly
- ✅ Never gets stuck on "Scanning fields & synthesizing data..."
- ✅ Shows clear error messages on failure
- ✅ Theme switches and persists
- ✅ Session restores on tab reopen

---

## 💡 Pro Tips

1. **Always check BOTH consoles** (page + background script)
2. **Check Network tab** for failed API requests
3. **Verify API key** is correct for the selected provider
4. **Test on simple forms first** (Google Forms, test-forms.html)
5. **Clear storage** if behavior seems inconsistent
6. **Check Chrome version** (Manifest V3 requires Chrome 88+)

---

## 📞 Common Error Messages Explained

| Error Message | Cause | Solution |
|---------------|-------|----------|
| "No form fields detected" | Page has no standard inputs | Try different page |
| "Please provide some context" | No text/files uploaded | Add context first |
| "Check your internet connection" | Network/API unreachable | Check connection, try again |
| "Invalid API key or quota exceeded" | Wrong key or rate limit | Regenerate API key |
| "Request timed out after 60 seconds" | LLM took too long | Simplify context, try again |
| "No mappings found" | LLM couldn't match fields | Add more detailed context |

---

## 🎓 Understanding the Logs

### Good Flow (Success)
```
[Populate] Starting analysis...           ← Button clicked
[Populate] Detected fields: 5             ← Found 5 form fields
[Populate] Capturing screenshot...        ← Taking picture
[Populate] Screenshot captured: true      ← Success
[Populate] Calling LLM with provider: gemini ← Sending to Gemini
[Populate] LLM payload: {provider: "gemini", hasImage: true, contextLength: 150}
[Populate] LLM response received: {success: true, data: [...]}
[Populate] LLM success, data: [{...}, {...}]  ← Got mappings!
[Populate] Final response: [{id: "field1", value: "John"}...]
```

### Bad Flow (Error)
```
[Populate] Starting analysis...
[Populate] Detected fields: 5
[Populate] Capturing screenshot...
[Populate] Screenshot captured: true
[Populate] Calling LLM with provider: gemini
[Populate] LLM payload: {...}
[Populate] LLM response received: {success: false, error: "Invalid API key"}
[Populate] LLM failed: Invalid API key
[Populate] Runtime error: Invalid API key or quota exceeded
```
**↑ View should reset to 'input' with error message displayed**

---

## 🚨 If It's STILL Stuck

If the extension is stuck on "Scanning fields & synthesizing data..." even after all fixes:

**Last Resort Debug:**

1. Open background script console
2. Check for any errors there
3. Try different API provider (Gemini → Claude or OpenAI)
4. Reduce context size (shorter text)
5. Test on extremely simple form (test-forms.html)
6. Check if background script is even receiving the message:

```javascript
// In background/index.js, temporarily add this at the top of message handler:
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    console.log('MESSAGE RECEIVED:', message.type);
    // ... rest of code
});
```

Then rebuild and check if you see `MESSAGE RECEIVED: CALL_LLM` in background console.

---

**Remember:** The extension CANNOT get stuck anymore - every error path now includes `setView('input')` to reset the UI!
