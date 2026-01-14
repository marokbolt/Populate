import '@testing-library/jest-dom';

// Storage mock data
const storageData = {};

// Mock Chrome APIs with callback-style API (Chrome extension pattern)
global.chrome = {
    runtime: {
        id: 'test-extension-id',
        sendMessage: (message, callback) => {
            if (callback) callback({ success: true });
        },
        lastError: null
    },
    storage: {
        local: {
            get: (keys, callback) => {
                const result = {};
                const keyArray = Array.isArray(keys) ? keys : [keys];
                keyArray.forEach(key => {
                    if (storageData[key] !== undefined) {
                        result[key] = storageData[key];
                    }
                });
                if (callback) {
                    callback(result);
                }
                return Promise.resolve(result);
            },
            set: (data, callback) => {
                Object.assign(storageData, data);
                if (callback) {
                    callback();
                }
                return Promise.resolve();
            },
            remove: (keys, callback) => {
                const keyArray = Array.isArray(keys) ? keys : [keys];
                keyArray.forEach(key => {
                    delete storageData[key];
                });
                if (callback) {
                    callback();
                }
                return Promise.resolve();
            }
        },
        sync: {
            get: (keys, callback) => {
                if (callback) callback({});
                return Promise.resolve({});
            },
            set: (data, callback) => {
                if (callback) callback();
                return Promise.resolve();
            },
            clear: (callback) => {
                if (callback) callback();
                return Promise.resolve();
            }
        }
    },
    tabs: {
        captureVisibleTab: () => Promise.resolve('data:image/png;base64,test')
    }
};

// Mock crypto.subtle for encryption tests
// In jsdom, crypto.subtle may not be fully available
if (!global.crypto) {
    global.crypto = {};
}

if (!global.crypto.subtle) {
    global.crypto.subtle = {
        importKey: async () => ({}),
        deriveKey: async () => ({}),
        encrypt: async (algorithm, key, data) => data,
        decrypt: async (algorithm, key, data) => data
    };
}

if (!global.crypto.getRandomValues) {
    global.crypto.getRandomValues = (array) => {
        for (let i = 0; i < array.length; i++) {
            array[i] = Math.floor(Math.random() * 256);
        }
        return array;
    };
}

// Mock window.location
delete window.location;
window.location = {
    hostname: 'example.com',
    pathname: '/',
    href: 'https://example.com/'
};

// Mock scrollIntoView (not available in jsdom)
Element.prototype.scrollIntoView = function() {};

// Mock getBoundingClientRect to return reasonable values
const originalGetBoundingClientRect = Element.prototype.getBoundingClientRect;
Element.prototype.getBoundingClientRect = function() {
    // Check computed style for display: none
    const style = window.getComputedStyle(this);
    if (style.display === 'none' || style.visibility === 'hidden') {
        return { top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0, x: 0, y: 0 };
    }

    // Return reasonable dimensions for visible elements
    return {
        top: 100,
        left: 100,
        right: 300,
        bottom: 130,
        width: 200,
        height: 30,
        x: 100,
        y: 100
    };
};

// Mock focus (jsdom has issues with focus)
const originalFocus = HTMLElement.prototype.focus;
HTMLElement.prototype.focus = function() {
    try {
        originalFocus.call(this);
    } catch (e) {
        // Ignore focus errors in jsdom
    }
};

// Mock click for better testing
const originalClick = HTMLElement.prototype.click;
HTMLElement.prototype.click = function() {
    try {
        const event = new MouseEvent('click', { bubbles: true, cancelable: true });
        this.dispatchEvent(event);
    } catch (e) {
        // Fallback
        if (originalClick) originalClick.call(this);
    }
};

// Mock CSS.escape if not available
if (typeof CSS === 'undefined' || !CSS.escape) {
    global.CSS = {
        escape: (str) => str.replace(/([!"#$%&'()*+,.\/:;<=>?@[\\\]^`{|}~])/g, '\\$1')
    };
}

// Mock MutationObserver
class MockMutationObserver {
    constructor(callback) {
        this.callback = callback;
    }
    observe() {}
    disconnect() {}
    takeRecords() { return []; }
}

if (typeof MutationObserver === 'undefined') {
    global.MutationObserver = MockMutationObserver;
}
