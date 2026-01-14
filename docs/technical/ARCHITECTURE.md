# LLM Voice Transcription Architecture

## Data Flow Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                          USER INTERACTION                        │
└─────────────────────────────────────────────────────────────────┘
                                 │
                                 ▼
┌─────────────────────────────────────────────────────────────────┐
│  1. Click Microphone Button (App.jsx UI)                        │
│     └─> toggleVoiceRecording()                                  │
└─────────────────────────────────────────────────────────────────┘
                                 │
                                 ▼
┌─────────────────────────────────────────────────────────────────┐
│  2. Start Recording (startVoiceRecording)                        │
│     • Request microphone permission                             │
│     • Create MediaRecorder instance                             │
│     • Set mimeType: 'audio/webm;codecs=opus'                   │
│     • Start capturing audio chunks                              │
│     • Show red pulsing indicator                                │
└─────────────────────────────────────────────────────────────────┘
                                 │
                                 ▼
┌─────────────────────────────────────────────────────────────────┐
│  3. User Speaks into Microphone                                 │
│     • Audio chunks stored in audioChunksRef                     │
│     • UI shows "Listening... speak now"                         │
└─────────────────────────────────────────────────────────────────┘
                                 │
                                 ▼
┌─────────────────────────────────────────────────────────────────┐
│  4. Stop Recording (stopVoiceRecording)                          │
│     • mediaRecorder.stop()                                      │
│     • Release microphone tracks                                 │
│     • Trigger processRecordedAudio()                            │
└─────────────────────────────────────────────────────────────────┘
                                 │
                                 ▼
┌─────────────────────────────────────────────────────────────────┐
│  5. Process Audio (processRecordedAudio)                         │
│     • Combine audio chunks into Blob                            │
│     • Convert Blob to base64 (audioBlobToBase64)               │
│     • Show blue spinner "Processing with LLM..."               │
│     • Call transcribeWithLLM()                                  │
└─────────────────────────────────────────────────────────────────┘
                                 │
                                 ▼
┌─────────────────────────────────────────────────────────────────┐
│  6. Send to Background Script (transcribeWithLLM)                │
│     chrome.runtime.sendMessage({                                │
│       type: 'TRANSCRIBE_AUDIO',                                 │
│       payload: {                                                │
│         provider, apiKey, audioData,                            │
│         prompt, systemInstruction                               │
│       }                                                         │
│     })                                                          │
└─────────────────────────────────────────────────────────────────┘
                                 │
                                 ▼
┌─────────────────────────────────────────────────────────────────┐
│  7. Background Handler (background/index.js)                     │
│     • Receive TRANSCRIBE_AUDIO message                          │
│     • Call handleAudioTranscription()                           │
│     • Route to provider-specific function                       │
└─────────────────────────────────────────────────────────────────┘
                                 │
                    ┌────────────┼────────────┐
                    ▼            ▼            ▼
         ┌─────────────┐  ┌─────────────┐  ┌─────────────┐
         │   Gemini    │  │   Claude    │  │   OpenAI    │
         │  Flash 1.5  │  │ Sonnet 3.5  │  │  Whisper-1  │
         └─────────────┘  └─────────────┘  └─────────────┘
                    │            │            │
                    └────────────┼────────────┘
                                 ▼
┌─────────────────────────────────────────────────────────────────┐
│  8. LLM API Call                                                 │
│     • Send audio as base64 or multipart                         │
│     • Include transcription prompt                              │
│     • Process with LLM model                                    │
│     • Return cleaned transcription text                         │
└─────────────────────────────────────────────────────────────────┘
                                 │
                                 ▼
┌─────────────────────────────────────────────────────────────────┐
│  9. Response Handling                                            │
│     • Receive transcription text                                │
│     • sendResponse({ success: true, text })                     │
│     • Pass back to content script                               │
└─────────────────────────────────────────────────────────────────┘
                                 │
                                 ▼
┌─────────────────────────────────────────────────────────────────┐
│  10. Update UI (App.jsx)                                         │
│      • Hide blue spinner                                        │
│      • Append transcription to first text block                 │
│      • Clean up audio chunks                                    │
│      • Reset state                                              │
└─────────────────────────────────────────────────────────────────┘
                                 │
                                 ▼
┌─────────────────────────────────────────────────────────────────┐
│                    TRANSCRIPTION COMPLETE                        │
│     User sees clean, punctuated text in context area            │
└─────────────────────────────────────────────────────────────────┘
```

## Component Architecture

```
App.jsx (Content Script)
├─ State Management
│  ├─ isRecording (boolean)
│  ├─ isProcessingAudio (boolean)
│  ├─ mediaRecorderRef (ref)
│  └─ audioChunksRef (ref)
│
├─ Audio Recording Functions
│  ├─ audioBlobToBase64()
│  ├─ startVoiceRecording()
│  ├─ stopVoiceRecording()
│  ├─ toggleVoiceRecording()
│  ├─ processRecordedAudio()
│  └─ transcribeWithLLM()
│
└─ UI Components
   ├─ Microphone Button
   ├─ Recording Indicator (red dot)
   └─ Processing Indicator (blue spinner)

background/index.js (Service Worker)
├─ Message Handlers
│  └─ TRANSCRIBE_AUDIO
│
├─ Router Function
│  └─ handleAudioTranscription()
│
└─ Provider Functions
   ├─ transcribeWithGemini()
   ├─ transcribeWithAnthropic()
   └─ transcribeWithOpenAI()
```

## State Transitions

```
IDLE
  │
  ├─ User clicks mic
  ▼
REQUESTING_PERMISSION
  │
  ├─ Permission granted
  ▼
RECORDING (isRecording = true)
  │
  ├─ User clicks mic again
  ▼
PROCESSING (isProcessingAudio = true)
  │
  ├─ LLM responds
  ▼
APPENDING_TEXT
  │
  ▼
IDLE
```

## Error Flow

```
ANY STATE
  │
  ├─ Error occurs
  ▼
ERROR_STATE
  │
  ├─ Show error message
  ├─ Log to console
  ├─ Clean up resources
  └─ Reset to IDLE
```

## API Integration Points

### Gemini API
```javascript
POST /v1beta/models/gemini-1.5-flash:generateContent
{
  contents: [{
    parts: [
      { inline_data: { mime_type, data: base64 } },
      { text: prompt }
    ]
  }],
  systemInstruction: { parts: [{ text }] }
}
```

### Anthropic API
```javascript
POST /v1/messages
{
  model: 'claude-3-5-sonnet-20241022',
  messages: [{
    role: 'user',
    content: [
      { type: 'document', source: { type: 'base64', data } },
      { type: 'text', text: prompt }
    ]
  }]
}
```

### OpenAI API
```javascript
POST /v1/audio/transcriptions
FormData {
  file: Blob,
  model: 'whisper-1',
  prompt: text,
  response_format: 'text'
}
```

## Security Considerations

1. **Microphone Access**
   - User must grant permission
   - Revocable at any time
   - Tracks released after recording

2. **Data Transmission**
   - Audio converted to base64
   - Sent via secure Chrome messaging
   - Never stored permanently

3. **API Keys**
   - Stored in Chrome storage
   - Accessed only by background script
   - Never exposed to web pages

4. **Audio Processing**
   - Chunks cleared after processing
   - No audio data persists
   - Memory efficient

## Performance Optimization

1. **Chunked Recording**
   - Audio collected in chunks
   - Efficient memory usage
   - No large buffer buildup

2. **Base64 Encoding**
   - One-time conversion
   - Happens after recording stops
   - No real-time overhead

3. **LLM Processing**
   - Async operation
   - Non-blocking UI
   - Progress indicator shown

4. **Cleanup**
   - Audio chunks cleared immediately
   - Refs reset after use
   - No memory leaks

## Browser Compatibility Matrix

| Feature          | Chrome | Firefox | Edge | Safari |
|------------------|--------|---------|------|--------|
| MediaRecorder    | ✅     | ✅      | ✅   | ⚠️     |
| audio/webm       | ✅     | ✅      | ✅   | ❌     |
| Base64 encoding  | ✅     | ✅      | ✅   | ✅     |
| Chrome messaging | ✅     | ✅      | ✅   | ❌     |

Legend: ✅ Full support | ⚠️ Partial support | ❌ No support
