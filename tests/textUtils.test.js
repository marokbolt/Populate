import { describe, it, expect } from 'vitest';
import {
    normalizeText,
    levenshteinDistance,
    calculateSimilarity,
    scoreTextMatch,
    splitMultiAnswer,
    mapNumericToText,
    expandAbbreviation,
    matchOption
} from '../src/lib/textUtils.js';

describe('normalizeText', () => {
    it('should lowercase and remove special characters', () => {
        expect(normalizeText('Hello World!')).toBe('hello world');
        expect(normalizeText('Test@#$%String')).toBe('test string');
    });

    it('should handle empty and null values', () => {
        expect(normalizeText('')).toBe('');
        expect(normalizeText(null)).toBe('');
        expect(normalizeText(undefined)).toBe('');
    });

    it('should trim whitespace', () => {
        expect(normalizeText('  test  ')).toBe('test');
    });
});

describe('levenshteinDistance', () => {
    it('should return 0 for identical strings', () => {
        expect(levenshteinDistance('hello', 'hello')).toBe(0);
    });

    it('should calculate correct distance for different strings', () => {
        expect(levenshteinDistance('kitten', 'sitting')).toBe(3);
        expect(levenshteinDistance('hello', 'hallo')).toBe(1);
    });

    it('should handle empty strings', () => {
        expect(levenshteinDistance('', 'test')).toBe(4);
        expect(levenshteinDistance('test', '')).toBe(4);
    });
});

describe('calculateSimilarity', () => {
    it('should return 1 for identical strings', () => {
        expect(calculateSimilarity('test', 'test')).toBe(1);
    });

    it('should return 0 for completely different strings', () => {
        expect(calculateSimilarity('abc', 'xyz')).toBe(0);
    });

    it('should handle empty strings', () => {
        expect(calculateSimilarity('', '')).toBe(1);
    });
});

describe('scoreTextMatch', () => {
    it('should return 1 for exact match', () => {
        expect(scoreTextMatch('test', 'test')).toBe(1);
    });

    it('should return 0.95 for substring match', () => {
        expect(scoreTextMatch('test', 'testing')).toBe(0.95);
    });

    it('should return 0 for null or empty values', () => {
        expect(scoreTextMatch(null, 'test')).toBe(0);
        expect(scoreTextMatch('test', null)).toBe(0);
    });
});

describe('splitMultiAnswer', () => {
    it('should split by comma', () => {
        expect(splitMultiAnswer('a, b, c')).toEqual(['a', 'b', 'c']);
    });

    it('should split by semicolon', () => {
        expect(splitMultiAnswer('a; b; c')).toEqual(['a', 'b', 'c']);
    });

    it('should split by "and"', () => {
        expect(splitMultiAnswer('a and b')).toEqual(['a', 'b']);
    });

    it('should return array as-is', () => {
        expect(splitMultiAnswer(['a', 'b'])).toEqual(['a', 'b']);
    });

    it('should handle empty values', () => {
        expect(splitMultiAnswer('')).toEqual([]);
        expect(splitMultiAnswer(null)).toEqual([]);
    });
});

describe('mapNumericToText', () => {
    it('should map 1 to yes', () => {
        expect(mapNumericToText('1')).toBe('yes');
    });

    it('should map 0 to no', () => {
        expect(mapNumericToText('0')).toBe('no');
    });

    it('should map true to yes', () => {
        expect(mapNumericToText('true')).toBe('yes');
    });

    it('should return original for unmapped values', () => {
        expect(mapNumericToText('hello')).toBe('hello');
    });
});

describe('expandAbbreviation', () => {
    it('should expand state abbreviations', () => {
        expect(expandAbbreviation('CA')).toBe('California');
        expect(expandAbbreviation('NY')).toBe('New York');
    });

    it('should expand common abbreviations', () => {
        expect(expandAbbreviation('ST')).toBe('Street');
        expect(expandAbbreviation('AVE')).toBe('Avenue');
    });

    it('should return original for unknown abbreviations', () => {
        expect(expandAbbreviation('XYZ')).toBe('XYZ');
    });
});

describe('matchOption', () => {
    const options = [
        { label: 'California', value: 'CA' },
        { label: 'New York', value: 'NY' },
        { label: 'Texas', value: 'TX' }
    ];

    it('should match exact label', () => {
        const result = matchOption(options, 'California');
        expect(result.label).toBe('California');
    });

    it('should match abbreviation to full name', () => {
        const result = matchOption(options, 'CA');
        expect(result.label).toBe('California');
    });

    it('should return null for no match', () => {
        const result = matchOption(options, 'Zimbabwe');
        expect(result).toBeNull();
    });

    it('should handle empty options', () => {
        expect(matchOption([], 'test')).toBeNull();
        expect(matchOption(null, 'test')).toBeNull();
    });

    it('should handle empty answer', () => {
        expect(matchOption(options, '')).toBeNull();
        expect(matchOption(options, null)).toBeNull();
    });
});
