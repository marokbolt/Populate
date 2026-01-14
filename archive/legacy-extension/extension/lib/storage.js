/**
 * Populate Storage Utility (Isolated)
 */

(function () {
    if (window.PopulateStorage) return;

    window.PopulateStorage = {
        async setConfig({ provider, apiKey }) {
            const data = { populate_active_provider: provider };
            data[`populate_api_key_${provider}`] = apiKey;
            return chrome.storage.sync.set(data);
        },

        async getConfig() {
            const result = await chrome.storage.sync.get([
                'populate_active_provider',
                'populate_api_key_gemini',
                'populate_api_key_anthropic',
                'populate_api_key_openai'
            ]);

            const provider = result.populate_active_provider;
            const apiKey = result[`populate_api_key_${provider}`];

            return { provider, apiKey };
        },

        async clearConfig() {
            return chrome.storage.sync.clear();
        }
    };
})();
