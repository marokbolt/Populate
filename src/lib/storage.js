import { encryptValue, decryptValue, isEncrypted } from './crypto.js';

export const PopulateStorage = {
    getConfig: async () => {
        return new Promise((resolve) => {
            chrome.storage.local.get(['populate_provider', 'populate_apiKey'], async (result) => {
                let apiKey = result.populate_apiKey || '';

                // Decrypt API key if it's encrypted
                if (apiKey && isEncrypted(apiKey)) {
                    apiKey = await decryptValue(apiKey);
                }

                resolve({
                    provider: result.populate_provider || 'gemini',
                    apiKey
                });
            });
        });
    },
    setConfig: async (config) => {
        // Encrypt API key before storing
        const encryptedKey = config.apiKey ? await encryptValue(config.apiKey) : '';

        return new Promise((resolve) => {
            chrome.storage.local.set({
                populate_provider: config.provider,
                populate_apiKey: encryptedKey
            }, () => {
                resolve();
            });
        });
    },
    getHistory: async () => {
        return new Promise((resolve) => {
            chrome.storage.local.get(['populate_history'], (result) => {
                resolve(result.populate_history || []);
            });
        });
    },
    saveHistory: async (entry) => {
        const history = await PopulateStorage.getHistory();
        history.unshift({ ...entry, timestamp: Date.now() });
        return new Promise((resolve) => {
            chrome.storage.local.set({ populate_history: history.slice(0, 50) }, () => {
                resolve();
            });
        });
    },
    getTheme: async () => {
        return new Promise((resolve) => {
            chrome.storage.local.get(['populate_theme'], (result) => {
                resolve(result.populate_theme || 'light');
            });
        });
    },
    setTheme: async (theme) => {
        return new Promise((resolve) => {
            chrome.storage.local.set({ populate_theme: theme }, () => {
                resolve();
            });
        });
    },
    getSession: async (tabId, domain) => {
        const key = `populate_session_${tabId}_${domain}`;
        return new Promise((resolve) => {
            chrome.storage.local.get([key], (result) => {
                resolve(result[key] || null);
            });
        });
    },
    saveSession: async (tabId, domain, state) => {
        const key = `populate_session_${tabId}_${domain}`;
        return new Promise((resolve) => {
            chrome.storage.local.set({ [key]: state }, () => {
                resolve();
            });
        });
    },
    clearSession: async (tabId, domain) => {
        const key = `populate_session_${tabId}_${domain}`;
        return new Promise((resolve) => {
            chrome.storage.local.remove(key, () => {
                resolve();
            });
        });
    },
    // Screenshot consent storage functions
    getScreenshotConsent: async () => {
        return new Promise((resolve) => {
            chrome.storage.local.get(['populate_screenshot_consent'], (result) => {
                resolve(result.populate_screenshot_consent || false);
            });
        });
    },
    setScreenshotConsent: async (consent) => {
        return new Promise((resolve) => {
            chrome.storage.local.set({ populate_screenshot_consent: consent }, () => {
                resolve();
            });
        });
    },
    clearScreenshotConsent: async () => {
        return new Promise((resolve) => {
            chrome.storage.local.remove(['populate_screenshot_consent'], () => {
                resolve();
            });
        });
    },
    // Migrate unencrypted API keys to encrypted format
    migrateToEncrypted: async () => {
        return new Promise((resolve) => {
            chrome.storage.local.get(['populate_apiKey'], async (result) => {
                const updates = {};

                // Migrate API key if not encrypted
                if (result.populate_apiKey && !isEncrypted(result.populate_apiKey)) {
                    updates.populate_apiKey = await encryptValue(result.populate_apiKey);
                }

                if (Object.keys(updates).length > 0) {
                    chrome.storage.local.set(updates, () => {
                        resolve(true);
                    });
                } else {
                    resolve(false);
                }
            });
        });
    }
};
