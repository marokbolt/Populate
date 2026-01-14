/**
 * Prism Background Service Worker
 * Acts as a secure proxy for different LLM providers.
 */

chrome.action.onClicked.addListener((tab) => {
    if (tab.url.startsWith('chrome://') || tab.url.startsWith('edge://')) {
        console.warn("Prism AI: Cannot run on internal browser pages.");
        return;
    }

    chrome.scripting.insertCSS({
        target: { tabId: tab.id },
        files: ['design-system.css', 'overlay.css']
    });

    chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ['lib/storage.js', 'lib/gemini.js', 'content.js']
    }).catch(err => console.error("Prism Injection Error:", err));
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    // Validate sender is from our extension to prevent CSRF attacks
    if (sender.id !== chrome.runtime.id) {
        console.warn('Blocked message from unauthorized sender:', sender.id);
        sendResponse({ success: false, error: 'Unauthorized sender' });
        return false;
    }

    if (request.type === 'CAPTURE_SCREEN') {
        chrome.tabs.captureVisibleTab(null, { format: 'jpeg', quality: 50 }, (dataUrl) => {
            sendResponse({ success: true, dataUrl });
        });
        return true;
    }

    if (request.type === 'CALL_LLM') {
        handleLLMCall(request.payload)
            .then(data => sendResponse({ success: true, data }))
            .catch(error => sendResponse({ success: false, error: error.message }));
        return true;
    }

    if (request.type === 'TRANSCRIBE_AUDIO') {
        handleAudioTranscription(request.payload)
            .then(text => sendResponse({ success: true, text }))
            .catch(error => sendResponse({ success: false, error: error.message }));
        return true;
    }

    if (request.type === 'VALIDATE_LICENSE') {
        validateGumroadLicense(request.payload)
            .then(data => sendResponse({ success: true, data }))
            .catch(error => sendResponse({ success: false, error: error.message }));
        return true;
    }

    if (request.type === 'GET_TAB_ID') {
        sendResponse({ tabId: sender.tab?.id });
        return false;
    }
});

async function handleLLMCall(payload) {
    const { provider, apiKey, prompt, systemInstruction, imageData } = payload;

    switch (provider) {
        case 'gemini':
            return callGemini(apiKey, prompt, systemInstruction, imageData);
        case 'anthropic':
            return callAnthropic(apiKey, prompt, systemInstruction, imageData);
        case 'openai':
            return callOpenAI(apiKey, prompt, systemInstruction, imageData);
        default:
            throw new Error(`Unsupported provider: ${provider}`);
    }
}

async function callGemini(apiKey, prompt, systemInstruction, imageData) {
    // Use base URL without API key in query string for security
    const url = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent';

    const contents = [];
    const parts = [];

    if (imageData) {
        parts.push({
            inline_data: {
                mime_type: "image/jpeg",
                data: imageData.split(',')[1]
            }
        });
    }
    parts.push({ text: prompt });
    contents.push({ parts });

    const response = await fetch(url, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey
        },
        body: JSON.stringify({
            system_instruction: { parts: { text: systemInstruction } },
            contents: contents,
            generationConfig: { response_mime_type: "application/json" }
        })
    });
    if (!response.ok) {
        const err = await response.json();
        throw new Error(`Gemini API Error: ${err.error?.message || response.statusText}`);
    }
    const result = await response.json();
    return JSON.parse(result.candidates[0].content.parts[0].text);
}

async function callAnthropic(apiKey, prompt, systemInstruction, imageData) {
    const url = 'https://api.anthropic.com/v1/messages';

    const content = [];
    if (imageData) {
        content.push({
            type: 'image',
            source: {
                type: 'base64',
                media_type: 'image/jpeg',
                data: imageData.split(',')[1]
            }
        });
    }
    content.push({ type: 'text', text: prompt + "\n\nCRITICAL: Respond ONLY with a valid JSON array. No preamble." });

    const response = await fetch(url, {
        method: 'POST',
        headers: {
            'x-api-key': apiKey,
            'anthropic-version': '2023-06-01',
            'content-type': 'application/json',
            'anthropic-dangerous-direct-browser-access': 'true'
        },
        body: JSON.stringify({
            model: 'claude-3-5-sonnet-20240620',
            max_tokens: 4096,
            system: systemInstruction,
            messages: [{ role: 'user', content }]
        })
    });
    if (!response.ok) {
        const err = await response.json();
        throw new Error(`Claude API Error: ${err.error?.message || response.statusText}`);
    }
    const result = await response.json();
    const textRes = result.content.find(c => c.type === 'text').text;
    const jsonStart = textRes.indexOf('[');
    const jsonEnd = textRes.lastIndexOf(']') + 1;
    if (jsonStart === -1 || jsonEnd === 0) {
        const objStart = textRes.indexOf('{');
        const objEnd = textRes.lastIndexOf('}') + 1;
        if (objStart !== -1 && objEnd !== 0) {
            const obj = JSON.parse(textRes.substring(objStart, objEnd));
            return Array.isArray(obj) ? obj : (obj.drafts || obj.fields || [obj]);
        }
        throw new Error("Claude failed to return a valid JSON list.");
    }
    const parsed = JSON.parse(textRes.substring(jsonStart, jsonEnd));
    return Array.isArray(parsed) ? parsed : (parsed.drafts || parsed.fields || [parsed]);
}

async function callOpenAI(apiKey, prompt, systemInstruction, imageData) {
    const url = 'https://api.openai.com/v1/chat/completions';

    const messages = [{ role: 'system', content: systemInstruction }];
    const userContent = [];
    if (imageData) {
        userContent.push({ type: 'image_url', image_url: { url: imageData } });
    }
    userContent.push({ type: 'text', text: prompt });
    messages.push({ role: 'user', content: userContent });

    const response = await fetch(url, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            model: 'gpt-4o',
            messages,
            response_format: { type: "json_object" }
        })
    });
    if (!response.ok) throw new Error("OpenAI API Error");
    const result = await response.json();
    const parsed = JSON.parse(result.choices[0].message.content);
    // Handle OpenAI auto-wrapping in object
    if (Array.isArray(parsed)) return parsed;
    return parsed.drafts || parsed.fields || parsed.data || Object.values(parsed).find(v => Array.isArray(v)) || [parsed];
}

/**
 * Handle audio transcription using LLM with audio support
 * @param {object} payload - {provider, apiKey, audioData, prompt, systemInstruction}
 * @returns {Promise<string>} - Transcribed text
 */
async function handleAudioTranscription(payload) {
    const { provider, apiKey, audioData, prompt, systemInstruction } = payload;

    switch (provider) {
        case 'gemini':
            return transcribeWithGemini(apiKey, audioData, prompt, systemInstruction);
        case 'anthropic':
            return transcribeWithAnthropic(apiKey, audioData, prompt, systemInstruction);
        case 'openai':
            return transcribeWithOpenAI(apiKey, audioData, prompt, systemInstruction);
        default:
            throw new Error(`Unsupported provider for audio transcription: ${provider}`);
    }
}

/**
 * Transcribe audio using Gemini API with native audio support
 */
async function transcribeWithGemini(apiKey, audioData, prompt, systemInstruction) {
    // Use base URL without API key in query string for security
    const url = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent';

    // Extract base64 data from data URL
    const base64Data = audioData.includes(',') ? audioData.split(',')[1] : audioData;

    const contents = [{
        parts: [
            {
                inline_data: {
                    mime_type: "audio/webm",
                    data: base64Data
                }
            },
            { text: prompt }
        ]
    }];

    const response = await fetch(url, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey
        },
        body: JSON.stringify({
            system_instruction: { parts: { text: systemInstruction } },
            contents: contents
        })
    });

    if (!response.ok) {
        const err = await response.json();
        throw new Error(`Gemini API Error: ${err.error?.message || response.statusText}`);
    }

    const result = await response.json();
    return result.candidates[0].content.parts[0].text.trim();
}

/**
 * Transcribe audio using Claude API with audio support
 */
async function transcribeWithAnthropic(apiKey, audioData, prompt, systemInstruction) {
    const url = 'https://api.anthropic.com/v1/messages';

    // Extract base64 data from data URL
    const base64Data = audioData.includes(',') ? audioData.split(',')[1] : audioData;

    const content = [
        {
            type: 'document',
            source: {
                type: 'base64',
                media_type: 'audio/webm',
                data: base64Data
            }
        },
        { type: 'text', text: prompt }
    ];

    const response = await fetch(url, {
        method: 'POST',
        headers: {
            'x-api-key': apiKey,
            'anthropic-version': '2023-06-01',
            'content-type': 'application/json',
            'anthropic-dangerous-direct-browser-access': 'true'
        },
        body: JSON.stringify({
            model: 'claude-3-5-sonnet-20240620',
            max_tokens: 2048,
            system: systemInstruction,
            messages: [{ role: 'user', content }]
        })
    });

    if (!response.ok) {
        const err = await response.json();
        throw new Error(`Claude API Error: ${err.error?.message || response.statusText}`);
    }

    const result = await response.json();
    const textContent = result.content.find(c => c.type === 'text');
    return textContent ? textContent.text.trim() : '';
}

/**
 * Transcribe audio using OpenAI Whisper API
 */
async function transcribeWithOpenAI(apiKey, audioData, prompt, systemInstruction) {
    // OpenAI uses Whisper API for audio transcription
    // Convert base64 to blob
    const base64Data = audioData.includes(',') ? audioData.split(',')[1] : audioData;
    const binaryData = atob(base64Data);
    const arrayBuffer = new Uint8Array(binaryData.length);
    for (let i = 0; i < binaryData.length; i++) {
        arrayBuffer[i] = binaryData.charCodeAt(i);
    }
    const blob = new Blob([arrayBuffer], { type: 'audio/webm' });

    // Create form data for Whisper API
    const formData = new FormData();
    formData.append('file', blob, 'audio.webm');
    formData.append('model', 'whisper-1');
    formData.append('response_format', 'text');
    if (prompt) {
        formData.append('prompt', prompt);
    }

    const response = await fetch('https://api.openai.com/v1/audio/transcriptions', {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${apiKey}`
        },
        body: formData
    });

    if (!response.ok) {
        const err = await response.json();
        throw new Error(`OpenAI Whisper API Error: ${err.error?.message || response.statusText}`);
    }

    const transcription = await response.text();

    // Post-process with GPT-4o to clean up if needed
    if (systemInstruction && systemInstruction.includes('remove filler words')) {
        const cleanupUrl = 'https://api.openai.com/v1/chat/completions';
        const cleanupResponse = await fetch(cleanupUrl, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: 'gpt-4o-mini',
                messages: [
                    { role: 'system', content: systemInstruction },
                    { role: 'user', content: `Clean this transcription: ${transcription}` }
                ],
                temperature: 0.3
            })
        });

        if (cleanupResponse.ok) {
            const cleanupResult = await cleanupResponse.json();
            return cleanupResult.choices[0].message.content.trim();
        }
    }

    return transcription.trim();
}

/**
 * Validate Gumroad license key
 * @param {object} payload - {productId, licenseKey}
 * @returns {Promise<object>} - Gumroad API response
 */
async function validateGumroadLicense(payload) {
    const { productId, licenseKey } = payload;

    if (!productId || !licenseKey) {
        throw new Error('Product ID and license key are required');
    }

    // Create form data for Gumroad API
    const formData = new URLSearchParams();
    formData.append('product_id', productId);
    formData.append('license_key', licenseKey);

    const response = await fetch('https://api.gumroad.com/v2/licenses/verify', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: formData.toString()
    });

    if (!response.ok) {
        throw new Error(`Gumroad API Error: ${response.status} ${response.statusText}`);
    }

    const result = await response.json();

    if (!result.success) {
        throw new Error(result.message || 'Invalid license key');
    }

    return result;
}
