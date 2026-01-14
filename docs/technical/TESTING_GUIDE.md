# LLM Voice Transcription - Testing Guide

## Quick Test Instructions

### 1. Build and Load Extension
```bash
cd "/Users/atulrokkam/Form Filler"
npm run build
```

Then load the `dist/` folder as an unpacked extension in Chrome.

### 2. Test on a Form

1. Navigate to any web form (e.g., Google Forms)
2. Click the extension icon to open Populate
3. Click the microphone button (bottom right of text area)
4. **Expected:** Red pulsing dot appears with "Listening... speak now"
5. Speak clearly: "My name is John Doe, I live at 123 Main Street, California, and my email is john@example.com"
6. Click microphone button again to stop
7. **Expected:** Blue spinner appears with "Processing with LLM..."
8. **Expected:** After a few seconds, transcription appears in text block with:
   - Proper capitalization
   - Correct punctuation
   - No filler words
   - Clean formatting

### 3. Verify Transcription Quality

The LLM should return something like:
```
My name is John Doe. I live at 123 Main Street, California, and my email is john@example.com.
```

NOT like Web Speech API would return:
```
my name is john doe i live at 123 main street california and my email is john example com
```

### 4. Test Error Handling

**Microphone Permission Denied:**
- Deny microphone access
- Should show: "Microphone access denied or not available"

**Invalid API Key:**
- Remove API key in settings
- Try recording
- Should show: "Voice processing failed: [error message]"

**Network Error:**
- Turn off internet
- Try recording
- Should show appropriate error message

### 5. Test with Different Providers

Configure each provider in settings and test:

**Gemini (Recommended)**
- Model: gemini-1.5-flash
- Native audio support
- Fast and accurate

**Claude**
- Model: claude-3.5-sonnet-20241022
- Document-based audio handling
- High quality transcription

**OpenAI**
- Model: whisper-1
- Dedicated Whisper API
- Excellent accuracy

### 6. Console Debugging

Open DevTools Console and look for:
```
[Voice] Started recording with MediaRecorder
[Voice] Audio blob size: XXXX bytes
[Voice] Converted to base64, length: XXXXX
[Voice] Sending audio to LLM for transcription...
[Voice] LLM transcription successful: [text]
[Voice] Transcription added to text block: [text]
```

## Expected Behavior Checklist

- [ ] Microphone button works (toggles recording)
- [ ] Red pulsing indicator during recording
- [ ] Blue spinner during LLM processing
- [ ] Transcription appears in first text block
- [ ] Text has proper punctuation and capitalization
- [ ] Filler words are removed
- [ ] Microphone is released after stop
- [ ] Multiple recordings work in succession
- [ ] Errors display clearly to user
- [ ] Works with all 3 LLM providers

## Known Limitations

1. **Audio Format:** Currently uses audio/webm with opus codec (browser default)
2. **File Size:** Large recordings may take longer to process
3. **Latency:** LLM processing adds 2-5 seconds vs real-time Web Speech API
4. **API Costs:** Each recording costs API tokens (minimal for short recordings)

## Troubleshooting

**"Microphone access denied"**
- Check browser permissions (chrome://settings/content/microphone)
- Make sure no other app is using microphone

**"Recording error"**
- MediaRecorder might not be supported (check browser version)
- Try a different browser (Chrome, Edge recommended)

**"Voice processing failed"**
- Check API key is valid
- Check internet connection
- Check API quota/billing
- Review console for specific error

**No transcription appears**
- Check that audio was actually recorded (blob size > 0)
- Verify LLM API is responding (check network tab)
- Look for errors in background service worker console

**Poor transcription quality**
- Speak clearly and at moderate pace
- Reduce background noise
- Try a different LLM provider
- Check microphone quality

## Comparison: LLM vs Web Speech API

| Feature | Web Speech API (Old) | LLM Transcription (New) |
|---------|---------------------|------------------------|
| Accuracy | Basic | High |
| Punctuation | None | Full |
| Capitalization | Inconsistent | Proper |
| Filler Words | Included | Removed |
| Structured Data | Raw | Extracted/Formatted |
| Speed | Real-time | 2-5 sec delay |
| Offline | Works | Requires internet |
| Cost | Free | API tokens |
| Browser Support | Limited | Universal |

## Next Steps

After successful testing:
1. Consider adding audio duration limit (e.g., max 60 seconds)
2. Add language selection option
3. Add audio quality/bitrate settings
4. Consider caching/retry logic for failed transcriptions
5. Add token usage tracking
