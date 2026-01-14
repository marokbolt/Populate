/**
 * Shared text utility functions for form filling
 * Used by both App.jsx and filler.js
 */

/**
 * Normalize text for comparison by converting to lowercase and removing special characters
 * @param {string} text - The text to normalize
 * @returns {string} - Normalized text
 */
export function normalizeText(text) {
    return (text || '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, ' ')
        .trim();
}

/**
 * Calculate Levenshtein distance between two strings
 * @param {string} str1 - First string
 * @param {string} str2 - Second string
 * @returns {number} - The edit distance between the strings
 */
export function levenshteinDistance(str1, str2) {
    const len1 = str1.length;
    const len2 = str2.length;
    const matrix = Array(len1 + 1).fill(null).map(() => Array(len2 + 1).fill(0));

    for (let i = 0; i <= len1; i++) matrix[i][0] = i;
    for (let j = 0; j <= len2; j++) matrix[0][j] = j;

    for (let i = 1; i <= len1; i++) {
        for (let j = 1; j <= len2; j++) {
            const cost = str1[i - 1] === str2[j - 1] ? 0 : 1;
            matrix[i][j] = Math.min(
                matrix[i - 1][j] + 1,      // deletion
                matrix[i][j - 1] + 1,      // insertion
                matrix[i - 1][j - 1] + cost // substitution
            );
        }
    }

    return matrix[len1][len2];
}

/**
 * Calculate similarity score (0-1) based on Levenshtein distance
 * @param {string} str1 - First string
 * @param {string} str2 - Second string
 * @returns {number} - Similarity score between 0 and 1
 */
export function calculateSimilarity(str1, str2) {
    const maxLen = Math.max(str1.length, str2.length);
    if (maxLen === 0) return 1;
    const distance = levenshteinDistance(str1, str2);
    return 1 - (distance / maxLen);
}

/**
 * Score the match between two text strings using multiple strategies
 * @param {string} a - First string
 * @param {string} b - Second string
 * @returns {number} - Match score between 0 and 1
 */
export function scoreTextMatch(a, b) {
    if (!a || !b) return 0;

    const normA = a.toLowerCase().trim();
    const normB = b.toLowerCase().trim();

    // Exact match
    if (normA === normB) return 1;

    // One contains the other
    if (normA.includes(normB) || normB.includes(normA)) return 0.95;

    // Token overlap
    const aTokens = a.split(' ').filter(Boolean);
    const bTokens = b.split(' ').filter(Boolean);
    if (aTokens.length === 0 || bTokens.length === 0) return 0;
    const overlap = aTokens.filter(token => bTokens.includes(token)).length;
    const tokenScore = overlap / Math.max(aTokens.length, bTokens.length);

    // Levenshtein similarity
    const levScore = calculateSimilarity(normA, normB);

    // Return the best score
    return Math.max(tokenScore, levScore);
}

/**
 * Split a multi-answer string into an array of individual answers
 * @param {string|Array} answer - The answer to split
 * @returns {Array<string>} - Array of individual answers
 */
export function splitMultiAnswer(answer) {
    if (!answer) return [];
    if (Array.isArray(answer)) return answer;
    return String(answer)
        .split(/,|;| and /i)
        .map(part => part.trim())
        .filter(Boolean);
}

/**
 * Map numeric values to text equivalents
 * @param {*} value - The value to map
 * @returns {string} - Mapped text value
 */
export function mapNumericToText(value) {
    const str = String(value).trim().toLowerCase();

    // Boolean mappings
    const booleanMappings = {
        '1': 'yes', 'true': 'yes', 'y': 'yes', 't': 'yes',
        '0': 'no', 'false': 'no', 'n': 'no', 'f': 'no'
    };

    if (booleanMappings[str]) {
        return booleanMappings[str];
    }

    // Ordinal mappings (1 -> first, 2 -> second, etc.)
    const ordinalMappings = {
        '1': 'first', '2': 'second', '3': 'third', '4': 'fourth',
        '5': 'fifth', '6': 'sixth', '7': 'seventh', '8': 'eighth',
        '9': 'ninth', '10': 'tenth'
    };

    return ordinalMappings[str] || value;
}

/**
 * Common abbreviation mappings
 * @param {string} text - The text to expand
 * @returns {string} - Expanded text
 */
export function expandAbbreviation(text) {
    const str = String(text).trim().toUpperCase();

    // US State abbreviations
    const stateAbbreviations = {
        'AL': 'Alabama', 'AK': 'Alaska', 'AZ': 'Arizona', 'AR': 'Arkansas',
        'CA': 'California', 'CO': 'Colorado', 'CT': 'Connecticut', 'DE': 'Delaware',
        'FL': 'Florida', 'GA': 'Georgia', 'HI': 'Hawaii', 'ID': 'Idaho',
        'IL': 'Illinois', 'IN': 'Indiana', 'IA': 'Iowa', 'KS': 'Kansas',
        'KY': 'Kentucky', 'LA': 'Louisiana', 'ME': 'Maine', 'MD': 'Maryland',
        'MA': 'Massachusetts', 'MI': 'Michigan', 'MN': 'Minnesota', 'MS': 'Mississippi',
        'MO': 'Missouri', 'MT': 'Montana', 'NE': 'Nebraska', 'NV': 'Nevada',
        'NH': 'New Hampshire', 'NJ': 'New Jersey', 'NM': 'New Mexico', 'NY': 'New York',
        'NC': 'North Carolina', 'ND': 'North Dakota', 'OH': 'Ohio', 'OK': 'Oklahoma',
        'OR': 'Oregon', 'PA': 'Pennsylvania', 'RI': 'Rhode Island', 'SC': 'South Carolina',
        'SD': 'South Dakota', 'TN': 'Tennessee', 'TX': 'Texas', 'UT': 'Utah',
        'VT': 'Vermont', 'VA': 'Virginia', 'WA': 'Washington', 'WV': 'West Virginia',
        'WI': 'Wisconsin', 'WY': 'Wyoming', 'DC': 'District of Columbia'
    };

    // Common abbreviations
    const commonAbbreviations = {
        'ST': 'Street', 'AVE': 'Avenue', 'BLVD': 'Boulevard', 'RD': 'Road',
        'DR': 'Drive', 'LN': 'Lane', 'CT': 'Court', 'PL': 'Place',
        'APT': 'Apartment', 'STE': 'Suite', 'DEPT': 'Department',
        'JR': 'Junior', 'SR': 'Senior', 'MR': 'Mister', 'MRS': 'Misses',
        'MS': 'Miss', 'PHD': 'PhD', 'MD': 'MD'
    };

    return stateAbbreviations[str] || commonAbbreviations[str] || text;
}

/**
 * Match an answer to the best matching option from a list
 * @param {Array} options - Array of option objects with label/value properties
 * @param {string} answer - The answer to match
 * @returns {Object|null} - The best matching option or null if no good match
 */
export function matchOption(options, answer) {
    if (!options || options.length === 0 || !answer) return null;

    const answerStr = String(answer).trim();
    if (!answerStr) return null;

    // Try multiple matching strategies
    let best = null;
    let bestScore = 0;

    options.forEach(option => {
        const optionLabel = option.label || option.value || '';
        if (!optionLabel) return;

        let currentScore = 0;

        // Strategy 1: Direct normalized match
        const normalizedAnswer = normalizeText(answerStr);
        const normalizedOption = normalizeText(optionLabel);
        const directScore = scoreTextMatch(normalizedAnswer, normalizedOption);
        currentScore = Math.max(currentScore, directScore);

        // Strategy 2: Try numeric mapping (1 -> Yes, 0 -> No, etc.)
        const numericMapped = mapNumericToText(answerStr);
        if (numericMapped !== answerStr) {
            const numericScore = scoreTextMatch(normalizeText(numericMapped), normalizedOption);
            currentScore = Math.max(currentScore, numericScore);
        }

        // Strategy 3: Try abbreviation expansion (CA -> California)
        const expandedAnswer = expandAbbreviation(answerStr);
        if (expandedAnswer !== answerStr) {
            const expandedScore = scoreTextMatch(normalizeText(expandedAnswer), normalizedOption);
            currentScore = Math.max(currentScore, expandedScore);
        }

        // Strategy 4: Try matching option abbreviation to answer
        const expandedOption = expandAbbreviation(optionLabel);
        if (expandedOption !== optionLabel) {
            const optionExpandedScore = scoreTextMatch(normalizedAnswer, normalizeText(expandedOption));
            currentScore = Math.max(currentScore, optionExpandedScore);
        }

        // Strategy 5: Check if answer is an index (e.g., "1" for first option)
        const answerAsNum = parseInt(answerStr);
        if (!isNaN(answerAsNum) && answerAsNum >= 1 && answerAsNum <= options.length) {
            const targetIndex = answerAsNum - 1;
            if (options[targetIndex] === option) {
                currentScore = Math.max(currentScore, 0.85);
            }

            // Also try ordinal mapping (1 -> first)
            const ordinalText = mapNumericToText(answerStr);
            const ordinalScore = scoreTextMatch(normalizeText(ordinalText), normalizedOption);
            currentScore = Math.max(currentScore, ordinalScore);
        }

        if (currentScore > bestScore) {
            bestScore = currentScore;
            best = option;
        }
    });

    // Lower threshold from 0.4 to 0.3 to catch more fuzzy matches
    return bestScore >= 0.3 ? best : null;
}
