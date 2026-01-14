/**
 * Prism Intelligence Engine (Isolated)
 * Dedicated to high-precision form synthesis.
 */

(function () {
    if (window.synthesizeData) return;

    window.synthesizeData = async function (context, fields, imageData = null) {
        let config;
        try {
            config = await window.PrismStorage.getConfig();
        } catch (e) {
            throw new Error("Extension reloaded. Please refresh this page.");
        }

        const { provider, apiKey } = config;
        if (!apiKey || !provider) throw new Error("Please configure your API Key first.");

        const fieldMap = fields.map(f => ({
            id: f.id,
            label: f.label,
            type: f.type
        }));

        const systemInstruction = `
            You are Prism AI, a precision data mapper.
            You have:
            1. DOM Fields list.
            2. User context (text/files).
            3. A screenshot of the form for spatial awareness.

            TASK:
            Map data to fields. Use the screenshot to correlate 'Field X' with its actual visual label if the DOM label is missing or generic.

            RULES:
            1. ACCURACY: Matches must be high-confidence.
            2. TYPE: Validate formats (e.g. Email).
            3. FORMAT: JSON array: [{"id": number, "label": "string", "value": "string", "source": "Brief reason"}]
        `;

        const prompt = `
            DOM FIELDS: ${JSON.stringify(fieldMap)}
            CONTEXT: ${context}
            
            Look at the screenshot and map the context to the fields.
        `;

        return new Promise((resolve, reject) => {
            chrome.runtime.sendMessage({
                type: 'CALL_LLM',
                payload: { provider, apiKey, prompt, systemInstruction, imageData }
            }, (response) => {
                if (chrome.runtime.lastError) return reject(new Error("Context lost. Please refresh."));
                if (response && response.success) {
                    resolve(response.data);
                } else {
                    reject(new Error(response ? response.error : "API Error"));
                }
            });
        });
    };
})();
