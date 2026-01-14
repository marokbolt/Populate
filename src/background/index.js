/**
 * Timeout constants (in milliseconds)
 */
const LLM_TIMEOUT_MS = 60000; // 60 seconds for LLM API calls

/**
 * Wrap a fetch call with a timeout using Promise.race
 * @param {Promise} fetchPromise - The fetch promise to wrap
 * @param {number} timeoutMs - Timeout in milliseconds
 * @param {string} operationName - Name of the operation for error message
 * @returns {Promise} - The fetch result or timeout error
 */
function fetchWithTimeout(fetchPromise, timeoutMs, operationName) {
    const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error(`${operationName} timed out after ${timeoutMs / 1000} seconds. Please try again.`)), timeoutMs)
    );
    return Promise.race([fetchPromise, timeoutPromise]);
}

chrome.runtime.onInstalled.addListener(() => {
    // Extension installed
});

// Inject content script when extension icon is clicked
chrome.action.onClicked.addListener(async (tab) => {
    try {
        await chrome.scripting.executeScript({
            target: { tabId: tab.id },
            files: ['content.js']
        });
        // Also inject CSS if available
        try {
            await chrome.scripting.insertCSS({
                target: { tabId: tab.id },
                files: ['assets/content.css']
            });
        } catch (cssErr) {
            // CSS file might not exist, that's okay
        }
    } catch (err) {
        // Failed to inject content script - may already be injected
    }
});

// Message handler for content script communication
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    // Validate sender is from our extension to prevent CSRF attacks
    if (sender.id !== chrome.runtime.id) {
        sendResponse({ success: false, error: 'Unauthorized sender' });
        return false;
    }

    if (message.type === 'GET_TAB_ID') {
        sendResponse({ tabId: sender.tab?.id });
        return false;
    }

    if (message.type === 'CAPTURE_SCREEN') {
        handleCaptureScreen(sender.tab)
            .then(sendResponse)
            .catch(err => sendResponse({ success: false, error: err.message }));
        return true; // Keep channel open for async response
    }

    if (message.type === 'CALL_LLM') {
        handleLLMCall(message.payload)
            .then(data => sendResponse({ success: true, data }))
            .catch(err => sendResponse({ success: false, error: err.message }));
        return true; // Keep channel open for async response
    }

    if (message.type === 'TRANSCRIBE_AUDIO') {
        handleAudioTranscription(message.payload)
            .then(text => sendResponse({ success: true, text }))
            .catch(err => sendResponse({ success: false, error: err.message }));
        return true; // Keep channel open for async response
    }

});

/**
 * Capture visible tab screenshot
 */
async function handleCaptureScreen(tab) {
    try {
        const dataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, {
            format: 'png'
        });
        return { success: true, dataUrl };
    } catch (err) {
        return { success: false, error: err.message };
    }
}

/**
 * Call LLM API based on provider
 */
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
            throw new Error(`Unknown provider: ${provider}`);
    }
}

/**
 * Handle audio transcription with LLM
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
            throw new Error(`Unknown provider: ${provider}`);
    }
}

/**
 * Call Gemini API
 */
async function callGemini(apiKey, prompt, systemInstruction, imageData) {
    // Use base URL without API key in query string for security
    const url = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent';

    const parts = [];

    // Add text prompt
    parts.push({ text: prompt });

    // Add image if present
    if (imageData) {
        // Extract base64 data from data URL (remove "data:image/png;base64," prefix)
        const base64Data = imageData.split(',')[1];
        const mimeType = imageData.match(/data:([^;]+);/)?.[1] || 'image/png';
        parts.push({
            inline_data: {
                mime_type: mimeType,
                data: base64Data
            }
        });
    }

    const requestBody = {
        contents: [{
            parts
        }],
        systemInstruction: {
            parts: [{ text: systemInstruction }]
        },
        generationConfig: {
            responseMimeType: 'application/json'
        }
    };

    const response = await fetchWithTimeout(
        fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-goog-api-key': apiKey
            },
            body: JSON.stringify(requestBody)
        }),
        LLM_TIMEOUT_MS,
        'Gemini API call'
    );

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error?.message || `Gemini API error: ${response.status}`);
    }

    const data = await response.json();
    const textContent = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!textContent) {
        throw new Error('No response from Gemini');
    }

    return parseJSONResponse(textContent);
}

/**
 * Call Anthropic Claude API
 */
async function callAnthropic(apiKey, prompt, systemInstruction, imageData) {
    const url = 'https://api.anthropic.com/v1/messages';

    const content = [];

    // Add image if present (must come before text for Claude)
    if (imageData) {
        const base64Data = imageData.split(',')[1];
        const mimeType = imageData.match(/data:([^;]+);/)?.[1] || 'image/png';
        content.push({
            type: 'image',
            source: {
                type: 'base64',
                media_type: mimeType,
                data: base64Data
            }
        });
    }

    // Add text prompt
    content.push({
        type: 'text',
        text: prompt
    });

    const requestBody = {
        model: 'claude-3-5-sonnet-20241022',
        max_tokens: 4096,
        system: systemInstruction,
        messages: [{
            role: 'user',
            content
        }]
    };

    const response = await fetchWithTimeout(
        fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-api-key': apiKey,
                'anthropic-version': '2023-06-01',
                'anthropic-dangerous-direct-browser-access': 'true'
            },
            body: JSON.stringify(requestBody)
        }),
        LLM_TIMEOUT_MS,
        'Claude API call'
    );

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error?.message || `Anthropic API error: ${response.status}`);
    }

    const data = await response.json();
    const textContent = data.content?.find(c => c.type === 'text')?.text;

    if (!textContent) {
        throw new Error('No response from Claude');
    }

    return parseJSONResponse(textContent);
}

/**
 * Call OpenAI API
 */
async function callOpenAI(apiKey, prompt, systemInstruction, imageData) {
    const url = 'https://api.openai.com/v1/chat/completions';

    const userContent = [];

    // Add text prompt
    userContent.push({
        type: 'text',
        text: prompt
    });

    // Add image if present
    if (imageData) {
        userContent.push({
            type: 'image_url',
            image_url: {
                url: imageData,
                detail: 'auto'
            }
        });
    }

    const requestBody = {
        model: 'gpt-4o',
        messages: [
            {
                role: 'system',
                content: systemInstruction
            },
            {
                role: 'user',
                content: userContent
            }
        ],
        response_format: { type: 'json_object' }
    };

    const response = await fetchWithTimeout(
        fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify(requestBody)
        }),
        LLM_TIMEOUT_MS,
        'OpenAI API call'
    );

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error?.message || `OpenAI API error: ${response.status}`);
    }

    const data = await response.json();
    const textContent = data.choices?.[0]?.message?.content;
    const refusal = data.choices?.[0]?.message?.refusal;
    const finishReason = data.choices?.[0]?.finish_reason;

    if (!textContent) {
        const extra = refusal ? ` Refusal: ${refusal}` : '';
        const reason = finishReason ? ` Finish reason: ${finishReason}.` : '';
        throw new Error(`No response from OpenAI.${reason}${extra}`);
    }

    return parseJSONResponse(textContent);
}

/**
 * Parse JSON from LLM response
 * Handles responses that might have markdown code blocks or extra text
 */
function parseJSONResponse(text) {
    // First, try direct parse
    try {
        const parsed = JSON.parse(text);
        // If parsed result is an object with an array property, extract it
        if (parsed && !Array.isArray(parsed)) {
            const arrayKey = Object.keys(parsed).find(k => Array.isArray(parsed[k]));
            if (arrayKey) {
                return parsed[arrayKey];
            }
        }
        return parsed;
    } catch (e) {
        // Try to extract JSON from markdown code blocks
        const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/);
        if (jsonMatch) {
            const parsed = JSON.parse(jsonMatch[1].trim());
            if (parsed && !Array.isArray(parsed)) {
                const arrayKey = Object.keys(parsed).find(k => Array.isArray(parsed[k]));
                if (arrayKey) {
                    return parsed[arrayKey];
                }
            }
            return parsed;
        }

        // Try to find array brackets in the text
        const arrayMatch = text.match(/\[[\s\S]*\]/);
        if (arrayMatch) {
            return JSON.parse(arrayMatch[0]);
        }

        throw new Error('Failed to parse JSON from LLM response');
    }
}

/**
 * Transcribe audio with Gemini API
 */
async function transcribeWithGemini(apiKey, audioData, prompt, systemInstruction) {
    // Use base URL without API key in query string for security
    const url = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent';

    // Extract base64 data from data URL
    const base64Data = audioData.split(',')[1];
    const mimeType = audioData.match(/data:([^;]+);/)?.[1] || 'audio/webm';

    const requestBody = {
        contents: [{
            parts: [
                {
                    inline_data: {
                        mime_type: mimeType,
                        data: base64Data
                    }
                },
                { text: prompt }
            ]
        }],
        systemInstruction: {
            parts: [{ text: systemInstruction }]
        }
    };

    const response = await fetchWithTimeout(
        fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-goog-api-key': apiKey
            },
            body: JSON.stringify(requestBody)
        }),
        LLM_TIMEOUT_MS,
        'Gemini transcription'
    );

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error?.message || `Gemini API error: ${response.status}`);
    }

    const data = await response.json();
    const textContent = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!textContent) {
        throw new Error('No transcription from Gemini');
    }

    return textContent.trim();
}

/**
 * Transcribe audio with Anthropic Claude API
 */
async function transcribeWithAnthropic(apiKey, audioData, prompt, systemInstruction) {
    const url = 'https://api.anthropic.com/v1/messages';

    // Extract base64 data from data URL
    const base64Data = audioData.split(',')[1];
    const mimeType = audioData.match(/data:([^;]+);/)?.[1] || 'audio/webm';

    const requestBody = {
        model: 'claude-3-5-sonnet-20241022',
        max_tokens: 4096,
        system: systemInstruction,
        messages: [{
            role: 'user',
            content: [
                {
                    type: 'document',
                    source: {
                        type: 'base64',
                        media_type: mimeType,
                        data: base64Data
                    }
                },
                {
                    type: 'text',
                    text: prompt
                }
            ]
        }]
    };

    const response = await fetchWithTimeout(
        fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-api-key': apiKey,
                'anthropic-version': '2023-06-01',
                'anthropic-dangerous-direct-browser-access': 'true'
            },
            body: JSON.stringify(requestBody)
        }),
        LLM_TIMEOUT_MS,
        'Claude transcription'
    );

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error?.message || `Anthropic API error: ${response.status}`);
    }

    const data = await response.json();
    const textContent = data.content?.find(c => c.type === 'text')?.text;

    if (!textContent) {
        throw new Error('No transcription from Claude');
    }

    return textContent.trim();
}

/**
 * Transcribe audio with OpenAI Whisper API
 */
async function transcribeWithOpenAI(apiKey, audioData, prompt, systemInstruction) {
    // OpenAI Whisper API requires a file upload, not base64
    // Convert base64 to blob then to File
    const base64Data = audioData.split(',')[1];
    const mimeType = audioData.match(/data:([^;]+);/)?.[1] || 'audio/webm';

    // Decode base64 to binary
    const binaryString = atob(base64Data);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }
    const audioBlob = new Blob([bytes], { type: mimeType });

    // Create FormData with audio file
    const formData = new FormData();
    formData.append('file', audioBlob, 'audio.webm');
    formData.append('model', 'whisper-1');
    formData.append('prompt', `${systemInstruction} ${prompt}`);
    formData.append('response_format', 'text');

    const response = await fetchWithTimeout(
        fetch('https://api.openai.com/v1/audio/transcriptions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`
            },
            body: formData
        }),
        LLM_TIMEOUT_MS,
        'OpenAI transcription'
    );

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error?.message || `OpenAI API error: ${response.status}`);
    }

    const transcription = await response.text();

    if (!transcription) {
        throw new Error('No transcription from OpenAI');
    }

    return transcription.trim();
}

