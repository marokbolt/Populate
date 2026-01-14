# How Populate Works - Technical Architecture

## 🎯 Overview

Populate is a Chrome extension that uses AI (Gemini/Claude/OpenAI) to automatically fill web forms by analyzing your context (resume, text, voice input) and matching it to form fields.

---

## 🔄 Complete Flow Diagram

```
User Action → DOM Scan → Screenshot → LLM Analysis → Field Mapping → Form Fill
```

### Detailed Step-by-Step:

```
1. User clicks extension icon
   ↓
2. Content script injects React app (App.jsx)
   ↓
3. User adds context (text/file/voice)
   ↓
4. User clicks "Generate Mappings"
   ↓
5. Scanner.js scans DOM for form fields
   ├─ Finds <input>, <textarea>, <select>
   ├─ Extracts labels from <label>, aria-label, nearby text
   └─ Stores: {id, selector, label, type, currentValue}
   ↓
6. Background script captures screenshot
   ├─ Uses chrome.tabs.captureVisibleTab()
   └─ Returns base64 dataURL
   ↓
7. Send to LLM (Gemini/Claude/OpenAI)
   ├─ Payload: {fields[], screenshot, context, systemPrompt}
   └─ Asks: "Map this context to these form fields"
   ↓
8. LLM returns JSON array
   └─ [{id: "field1", label: "Name", value: "John Doe", source: "resume.pdf"}]
   ↓
9. Display in Review screen
   ├─ User can edit values
   └─ Shows source for each mapping
   ↓
10. User clicks "Confirm & Fill All"
    ├─ Finds elements by selector
    ├─ Sets element.value = mappedValue
    └─ Dispatches 'input' and 'change' events
```

---

## 📁 File Structure & Responsibilities

```
src/
├── content/
│   ├── App.jsx                 # Main UI (React component)
│   └── index.jsx               # Shadow DOM mount point
├── background/
│   └── index.js                # Service worker (API calls, screenshot)
├── lib/
│   ├── scanner.js              # DOM form field detection
│   ├── parser.js               # CSV/XLSX/Notion parsing
│   ├── storage.js              # Chrome storage wrapper
│   └── utils.js                # Utilities
├── design-system/
│   └── index.css               # Theme CSS (light/dark)
└── styles/
    └── index.css               # Global styles
```

### Key Responsibilities:

| File | Purpose | Key Functions |
|------|---------|---------------|
| **App.jsx** | UI logic, state management | `handleAnalyze()`, `handleFill()`, theme toggle |
| **background/index.js** | API calls, screenshots | `handleCaptureScreen()`, `handleLLMCall()` |
| **scanner.js** | Find form fields | `scanFormFields()`, recursive DOM walk |
| **parser.js** | Parse uploaded files | CSV/XLSX → JSON, Notion extraction |
| **storage.js** | Save/load data | Config, theme, session persistence |

---

## 🔍 How Field Detection Works

### Scanner Algorithm (scanner.js)

```javascript
function scanFormFields() {
  const fields = [];

  // Recursive function to walk DOM tree
  function walk(element) {
    // Check if element is a form input
    if (element.tagName === 'INPUT' ||
        element.tagName === 'TEXTAREA' ||
        element.tagName === 'SELECT') {

      // Extract label
      const label = findLabel(element);

      // Store field info
      fields.push({
        id: generateUniqueId(),
        selector: getSelector(element),  // CSS selector to find it again
        label: label,
        type: element.type,
        value: element.value,
        required: element.required
      });
    }

    // Also check for role-based inputs (modern web apps)
    if (element.getAttribute('role') === 'textbox' ||
        element.getAttribute('contenteditable') === 'true') {
      // Handle as text field
    }

    // Recurse into children
    for (const child of element.children) {
      walk(child);
    }
  }

  // Start from document root
  walk(document.body);
  return fields;
}
```

### Label Detection Strategy

Tries multiple methods to find field labels:

1. **`<label for="fieldId">`** - Standard HTML labels
2. **`<label><input></label>`** - Nested labels
3. **`aria-label` attribute** - Accessibility labels
4. **`aria-labelledby`** - Reference to label element
5. **`placeholder` attribute** - Fallback
6. **Previous sibling text** - Text before input
7. **Parent text** - Surrounding container text

**Example:**
```html
<!-- Method 1: for/id association -->
<label for="email">Email Address</label>
<input id="email" type="email">
<!-- Detected as: {label: "Email Address"} -->

<!-- Method 2: Nested -->
<label>
  Phone Number
  <input type="tel">
</label>
<!-- Detected as: {label: "Phone Number"} -->

<!-- Method 3: ARIA -->
<input type="text" aria-label="Full Name">
<!-- Detected as: {label: "Full Name"} -->
```

### Limitations

**Does NOT detect:**
- Fields inside **closed Shadow DOM** (browser restriction)
- Fields in **cross-origin iframes** (security restriction)
- Fields loaded **after scan** (dynamic forms)
- Fields with **no label** (detects as "unlabeled")

**Solution:** Reopen extension after dynamic content loads

---

## 📸 Screenshot Capture

### Background Script (background/index.js)

```javascript
async function handleCaptureScreen(tab) {
  try {
    // Capture visible area of active tab
    const dataUrl = await chrome.tabs.captureVisibleTab(
      tab.windowId,
      { format: 'png' }
    );

    return { success: true, dataUrl };
  } catch (error) {
    return { success: false, error: error.message };
  }
}
```

**Why screenshot?**
- Gives LLM **visual context** about form layout
- Helps identify field relationships (e.g., "Street Address" vs "City")
- Improves accuracy for complex multi-page forms
- Allows LLM to see field positions and groupings

**Format:** Base64-encoded PNG image

---

## 🤖 LLM Integration

### Three Provider Support

| Provider | Model | Speed | Cost | Best For |
|----------|-------|-------|------|----------|
| **Gemini 1.5 Flash** | gemini-1.5-flash | Very Fast | Free tier | General use |
| **Claude 3.5 Sonnet** | claude-3-5-sonnet | Fast | Pay-per-use | Accuracy |
| **GPT-4o** | gpt-4o | Medium | Pay-per-use | Complex forms |

### API Call Flow (background/index.js)

```javascript
async function handleLLMCall(payload) {
  const { provider, apiKey, prompt, systemInstruction, imageData } = payload;

  // Route to appropriate provider
  switch (provider) {
    case 'gemini':
      return callGemini(apiKey, prompt, systemInstruction, imageData);
    case 'anthropic':
      return callClaude(apiKey, prompt, systemInstruction, imageData);
    case 'openai':
      return callOpenAI(apiKey, prompt, systemInstruction, imageData);
  }
}
```

### Prompt Structure

**System Instruction:**
```
You are a form filling assistant. Map the provided context to form fields precisely.
Return a JSON array with objects containing:
- id (matching field id)
- label (field label)
- value (the value to fill)
- source (where you got the info)

Only include fields you have data for.
```

**User Prompt:**
```
DOM FIELDS: [
  {id: "f1", label: "Full Name", type: "text"},
  {id: "f2", label: "Email", type: "email"},
  {id: "f3", label: "Phone", type: "tel"}
]

CONTEXT:
John Doe
Email: john@example.com
Phone: (555) 123-4567
```

**LLM Response:**
```json
[
  {
    "id": "f1",
    "label": "Full Name",
    "value": "John Doe",
    "source": "context text"
  },
  {
    "id": "f2",
    "label": "Email",
    "value": "john@example.com",
    "source": "context text"
  },
  {
    "id": "f3",
    "label": "Phone",
    "value": "(555) 123-4567",
    "source": "context text"
  }
]
```

### Error Handling

```javascript
try {
  const response = await fetch(apiUrl, {
    method: 'POST',
    headers: {...},
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Invalid API key');
    } else if (response.status === 429) {
      throw new Error('Rate limit exceeded');
    } else {
      throw new Error(`API error: ${response.status}`);
    }
  }

  const data = await response.json();

  // Parse JSON from response (handles markdown code blocks)
  return parseJSONFromResponse(data);

} catch (error) {
  console.error('LLM call failed:', error);
  throw error;
}
```

---

## 🎨 Theme System

### CSS Variable Architecture

**Design System (design-system/index.css):**

```css
/* Light theme */
:root[data-theme="light"] {
  --color-bg-primary: #f4f4f5;      /* Soft grey background */
  --color-text-primary: #18181b;     /* Near-black text */
  --color-button-primary: #18181b;   /* Black buttons */
  /* ... more variables */
}

/* Dark theme */
:root[data-theme="dark"] {
  --color-bg-primary: #18181b;       /* Zinc-900 background */
  --color-text-primary: #fafafa;     /* White text */
  --color-button-primary: #fafafa;   /* White buttons */
  /* ... more variables */
}

/* Components use variables */
.btn-primary {
  background-color: var(--color-button-primary);
  color: var(--color-bg-primary);
}
```

### Theme Switching (App.jsx)

```javascript
const toggleTheme = async () => {
  const newTheme = theme === 'light' ? 'dark' : 'light';

  // Update state
  setTheme(newTheme);

  // Update DOM attribute (triggers CSS change)
  shadowRoot.host.setAttribute('data-theme', newTheme);

  // Save to storage (persists across sessions)
  await PopulateStorage.setTheme(newTheme);
};
```

**How it works:**
1. User clicks theme toggle button
2. `data-theme` attribute changes on shadow host
3. CSS automatically applies new theme colors
4. Theme saved to `chrome.storage.local`
5. On reload, theme is restored from storage

---

## 💾 Session Persistence

### Storage Strategy

**Keys in chrome.storage.local:**
```javascript
{
  "populate_provider": "gemini",
  "populate_apiKey": "AIza...",
  "populate_theme": "light",
  "populate_session_123_example.com": {
    detectedFields: [...],
    drafts: [...],
    context: "...",
    sources: [...],
    view: "review"
  }
}
```

**Key Pattern:** `populate_session_{tabId}_{domain}`
- Unique per tab + domain combination
- Different tabs = different sessions
- Same domain, different tab = new session

### Auto-Save (App.jsx)

```javascript
useEffect(() => {
  if (!tabId) return;

  const saveSession = async () => {
    const domain = window.location.hostname;
    await PopulateStorage.saveSession(tabId, domain, {
      detectedFields,
      drafts,
      context,
      sources,
      view: view === 'loading' ? 'input' : view
    });
  };

  // Debounce saves (500ms)
  const timeout = setTimeout(saveSession, 500);
  return () => clearTimeout(timeout);

}, [tabId, detectedFields, drafts, context, sources, view]);
```

**Triggers:** Any change to state → saves after 500ms

### Session Restore (App.jsx)

```javascript
useEffect(() => {
  // Get tab ID from background script
  chrome.runtime.sendMessage({ type: 'GET_TAB_ID' }, (response) => {
    if (response?.tabId) {
      setTabId(response.tabId);

      // Load session for this tab
      const domain = window.location.hostname;
      PopulateStorage.getSession(response.tabId, domain).then(session => {
        if (session) {
          // Restore everything
          setDetectedFields(session.detectedFields || []);
          setDrafts(session.drafts || []);
          setContext(session.context || '');
          setSources(session.sources || []);
          setView(session.view || 'input');
        }
      });
    }
  });
}, []);
```

**On Extension Open:**
1. Get current tab ID
2. Build storage key: `populate_session_{tabId}_{domain}`
3. Load saved session
4. Restore all state

---

## 🎤 Voice Input (Web Speech API)

### Implementation (App.jsx)

```javascript
const startVoiceRecording = () => {
  const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

  const recognition = new SpeechRecognition();
  recognition.continuous = true;      // Keep listening
  recognition.interimResults = true;  // Show partial results
  recognition.lang = 'en-US';

  let finalTranscript = '';

  recognition.onresult = (event) => {
    let interimTranscript = '';

    for (let i = event.resultIndex; i < event.results.length; i++) {
      const transcript = event.results[i][0].transcript;

      if (event.results[i].isFinal) {
        finalTranscript += transcript + ' ';
      } else {
        interimTranscript += transcript;
      }
    }

    // Update textarea in real-time
    setContext(finalTranscript + interimTranscript);
  };

  recognition.start();
};
```

**Features:**
- Real-time transcription
- Shows interim results (text appears as you speak)
- Continuous listening mode
- Browser-native (no API calls)

**Limitations:**
- Basic accuracy (no punctuation, filler removal)
- Requires internet (Chrome sends audio to Google servers)
- Not as good as Whispr Flow or ParaSpeech

---

## 🔐 Security & Privacy

### Content Script Isolation (Shadow DOM)

```javascript
// index.jsx
const mountPoint = document.createElement('div');
mountPoint.id = `populate-root-${Date.now()}`;
document.body.appendChild(mountPoint);

const shadowRoot = mountPoint.attachShadow({ mode: 'open' });

// React app renders inside shadow DOM
createRoot(shadowRoot.getElementById('root')).render(<App shadowRoot={shadowRoot} />);
```

**Why Shadow DOM?**
- Prevents page CSS from breaking extension UI
- Prevents extension CSS from affecting page
- Isolates extension from page JavaScript
- Better security boundary

### API Key Storage

- Stored in `chrome.storage.local` (encrypted by Chrome)
- Never sent to our servers (only to LLM provider)
- Only accessible to extension (not page JavaScript)
- User can clear at any time

### Data Flow

```
User's Computer → LLM Provider API → Back to User
```

**No intermediate server!**
- Extension communicates directly with Gemini/Claude/OpenAI
- We never see your data or API keys
- 100% client-side processing (except LLM call)

---

## 🚀 Performance Optimizations

### Debounced Session Saves
- Saves session 500ms after last state change
- Prevents excessive chrome.storage writes
- Improves performance during rapid typing

### Efficient DOM Scanning
- Only scans once per "Generate Mappings" click
- Caches selectors (doesn't re-query DOM)
- Skips hidden/disabled fields

### Smart Screenshot Timing
- Only captures when needed (not on every open)
- Compressed PNG format
- Sent as base64 (no file system access needed)

### Component Optimization
- Framer Motion for smooth animations
- React.memo for expensive components
- Virtual scrolling for long field lists (via CSS max-height + overflow)

---

## 🐛 Error Recovery

### Every Error Path Resets View

```javascript
try {
  // ... do work ...
  setView('review');
} catch (err) {
  console.error('Error:', err);
  setError(err.message);
  setView('input');  // ← GUARANTEED reset
}
```

**Result:** Extension CANNOT get stuck in loading state

### Timeout Protection

```javascript
const timeoutPromise = new Promise((_, reject) =>
  setTimeout(() => reject(new Error('Timeout')), 60000)
);

const response = await Promise.race([
  actualAPICall(),
  timeoutPromise  // ← Fails after 60s
]);
```

### User-Friendly Error Messages

| Technical Error | User Sees |
|----------------|-----------|
| `TypeError: fetch failed` | "Check your internet connection" |
| `401 Unauthorized` | "Invalid API key or quota exceeded" |
| `Timeout` | "Request timed out. Try simpler context." |
| `No fields found` | "No form fields detected on this page" |

---

## 📊 Data Structures

### Field Object
```typescript
interface Field {
  id: string;              // Unique ID (generated)
  selector: string;        // CSS selector (e.g., "input#email")
  label: string;           // Human-readable label
  type: string;            // "text", "email", "tel", etc.
  value: string;           // Current value (if any)
  required: boolean;       // Is field required?
  element: HTMLElement;    // Reference to DOM element
}
```

### Draft Object (LLM Response)
```typescript
interface Draft {
  id: string;         // Matches Field.id
  label: string;      // Field label
  value: string;      // Value to fill
  source: string;     // "resume.pdf", "voice input", "context text"
}
```

### Session Object
```typescript
interface Session {
  detectedFields: Field[];
  drafts: Draft[];
  context: string;
  sources: ParsedFile[];
  view: 'input' | 'review';
}
```

---

## 🎓 Key Concepts

### 1. Content Script vs Background Script

**Content Script (App.jsx):**
- Runs in page context
- Can access DOM
- Cannot make CORS requests
- Cannot access Chrome APIs directly

**Background Script (background/index.js):**
- Runs in extension context
- Cannot access DOM
- Can make CORS requests
- Has full Chrome API access

**Communication:** `chrome.runtime.sendMessage()`

### 2. Shadow DOM

Isolates extension UI from page:
```
Page DOM
└── <div id="populate-root">
    └── #shadow-root
        └── <App /> ← Extension UI here
```

Page CSS and JS cannot affect extension inside shadow root.

### 3. Message Passing

```javascript
// Content script sends:
chrome.runtime.sendMessage(
  { type: 'CALL_LLM', payload: {...} },
  (response) => console.log(response)
);

// Background script receives:
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'CALL_LLM') {
    handleLLMCall(message.payload)
      .then(data => sendResponse({ success: true, data }))
      .catch(err => sendResponse({ success: false, error: err.message }));
    return true;  // Keep channel open for async response
  }
});
```

---

## 🔮 Future Enhancements

### Voice Input Improvements
- Replace Web Speech API with local Whisper
- Auto-punctuation and filler removal
- Real-time transcription with <300ms latency
- Based on ParaSpeech/Whispr Flow research (see agent output)

### Field Detection
- Shadow DOM piercing (where allowed)
- iframe support (where allowed)
- Dynamic form monitoring
- Field type inference from context

### Smart Mapping
- Multi-page form support
- Conditional field logic
- Validation before filling
- Confidence scores per mapping

---

## 📚 Resources

- [Chrome Extensions Documentation](https://developer.chrome.com/docs/extensions/)
- [Manifest V3 Migration](https://developer.chrome.com/docs/extensions/migrating/to-service-workers/)
- [Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API)
- [Shadow DOM](https://developer.mozilla.org/en-US/docs/Web/Web_Components/Using_shadow_DOM)
- [Chrome Storage API](https://developer.chrome.com/docs/extensions/reference/storage/)

---

**That's how Populate works! 🎉**
