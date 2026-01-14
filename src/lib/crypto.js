/**
 * API Key Encryption Utilities
 * Uses Web Crypto API for AES-GCM encryption of sensitive data
 */

// Generate a device-specific encryption key from extension ID and random salt
const ENCRYPTION_ALGORITHM = 'AES-GCM';
const KEY_LENGTH = 256;

/**
 * Get or create a persistent salt for key derivation
 */
async function getOrCreateSalt() {
    return new Promise((resolve) => {
        chrome.storage.local.get(['populate_encryption_salt'], async (result) => {
            if (result.populate_encryption_salt) {
                resolve(new Uint8Array(result.populate_encryption_salt));
            } else {
                const salt = crypto.getRandomValues(new Uint8Array(16));
                const saltArray = Array.from(salt);
                chrome.storage.local.set({ populate_encryption_salt: saltArray }, () => {
                    resolve(salt);
                });
            }
        });
    });
}

/**
 * Derive an encryption key from the extension ID and salt
 */
async function deriveKey(salt) {
    // Use extension ID as part of the key material
    const extensionId = chrome.runtime.id || 'populate-form-filler';
    const encoder = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
        'raw',
        encoder.encode(extensionId),
        'PBKDF2',
        false,
        ['deriveBits', 'deriveKey']
    );

    return crypto.subtle.deriveKey(
        {
            name: 'PBKDF2',
            salt: salt,
            iterations: 100000,
            hash: 'SHA-256'
        },
        keyMaterial,
        { name: ENCRYPTION_ALGORITHM, length: KEY_LENGTH },
        false,
        ['encrypt', 'decrypt']
    );
}

/**
 * Encrypt a string value
 * @param {string} plaintext - The text to encrypt
 * @returns {Promise<string>} - Base64 encoded encrypted data with IV
 */
export async function encryptValue(plaintext) {
    if (!plaintext) return '';

    try {
        const salt = await getOrCreateSalt();
        const key = await deriveKey(salt);

        // Generate a random IV for each encryption
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const encoder = new TextEncoder();
        const data = encoder.encode(plaintext);

        const encrypted = await crypto.subtle.encrypt(
            { name: ENCRYPTION_ALGORITHM, iv },
            key,
            data
        );

        // Combine IV and encrypted data
        const combined = new Uint8Array(iv.length + encrypted.byteLength);
        combined.set(iv);
        combined.set(new Uint8Array(encrypted), iv.length);

        // Return as base64
        return btoa(String.fromCharCode(...combined));
    } catch (error) {
        // Fallback: return plaintext if encryption fails (e.g., in test environment)
        return plaintext;
    }
}

/**
 * Decrypt a string value
 * @param {string} encryptedBase64 - Base64 encoded encrypted data with IV
 * @returns {Promise<string>} - The decrypted plaintext
 */
export async function decryptValue(encryptedBase64) {
    if (!encryptedBase64) return '';

    try {
        const salt = await getOrCreateSalt();
        const key = await deriveKey(salt);

        // Decode from base64
        const combined = new Uint8Array(
            atob(encryptedBase64).split('').map(c => c.charCodeAt(0))
        );

        // Extract IV and encrypted data
        const iv = combined.slice(0, 12);
        const encrypted = combined.slice(12);

        const decrypted = await crypto.subtle.decrypt(
            { name: ENCRYPTION_ALGORITHM, iv },
            key,
            encrypted
        );

        const decoder = new TextDecoder();
        return decoder.decode(decrypted);
    } catch (error) {
        // If decryption fails, assume it's unencrypted (migration case)
        // Return the original value
        return encryptedBase64;
    }
}

/**
 * Check if a value appears to be encrypted (base64 with expected length)
 */
export function isEncrypted(value) {
    if (!value || typeof value !== 'string') return false;

    // Encrypted values are base64 and have at minimum 12 bytes IV + some data
    try {
        const decoded = atob(value);
        // Minimum length: 12 (IV) + 16 (minimum encrypted block) = 28 bytes
        return decoded.length >= 28;
    } catch {
        return false;
    }
}
