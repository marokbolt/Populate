import { describe, it, expect, beforeEach, vi } from 'vitest';
import { FormFiller } from '../src/lib/filler.js';

/**
 * Unit Tests for filler.js
 *
 * These are UNIT TESTS - they test the FormFiller class methods in isolation.
 * They test:
 * - Field validation before filling
 * - Text input filling
 * - Select dropdown filling
 * - Radio button filling
 * - Checkbox filling
 * - Error handling and retry logic
 * - Summary generation
 */

describe('FormFiller', () => {
    let filler;
    let mockDetectedFields;
    let mockDrafts;

    beforeEach(() => {
        // Reset DOM
        document.body.innerHTML = '';

        // Setup mock detected fields
        mockDetectedFields = [
            {
                id: 'name-field',
                label: 'Full Name',
                type: 'text',
                selector: '#name',
                tagName: 'input',
                name: 'name'
            },
            {
                id: 'email-field',
                label: 'Email Address',
                type: 'email',
                selector: '#email',
                tagName: 'input',
                name: 'email'
            },
            {
                id: 'country-field',
                label: 'Country',
                type: 'select',
                selector: '#country',
                tagName: 'select',
                name: 'country'
            }
        ];

        // Setup mock drafts
        mockDrafts = [
            { id: 'name-field', label: 'Full Name', value: 'John Doe', confidence: 95 },
            { id: 'email-field', label: 'Email Address', value: 'john@example.com', confidence: 90 },
            { id: 'country-field', label: 'Country', value: 'United States', confidence: 85 }
        ];

        filler = new FormFiller(mockDetectedFields, mockDrafts);
    });

    describe('Constructor', () => {
        it('should initialize with detected fields and drafts', () => {
            expect(filler.detectedFields).toBe(mockDetectedFields);
            expect(filler.drafts).toBe(mockDrafts);
            expect(filler.results).toEqual([]);
        });

        it('should have default retry settings', () => {
            expect(filler.retryAttempts).toBe(3);
            expect(filler.retryDelay).toBe(500);
        });
    });

    describe('validateBeforeFill', () => {
        it('should return error for drafts with no matching field', async () => {
            const orphanDraft = [{ id: 'nonexistent', label: 'Missing Field', value: 'test' }];
            filler = new FormFiller([], orphanDraft);

            const results = await filler.validateBeforeFill();

            expect(results.length).toBe(1);
            expect(results[0].status).toBe('error');
            expect(results[0].reason).toBe('Field definition not found');
        });

        it('should return warning for low confidence drafts', async () => {
            const lowConfidenceDraft = [
                { id: 'name-field', label: 'Full Name', value: 'Test', confidence: 50 }
            ];
            filler = new FormFiller(mockDetectedFields, lowConfidenceDraft);

            const results = await filler.validateBeforeFill();

            expect(results[0].status).toBe('warning');
            expect(results[0].reason).toContain('Low confidence');
        });

        it('should return error when element not found in DOM', async () => {
            // No DOM elements created
            const results = await filler.validateBeforeFill();

            expect(results[0].status).toBe('error');
            expect(results[0].reason).toBe('Element not found in DOM');
        });

        it('should return warning for hidden elements', async () => {
            document.body.innerHTML = `
                <input type="text" id="name" style="display: none;">
            `;

            const results = await filler.validateBeforeFill();

            expect(results[0].status).toBe('warning');
            expect(results[0].reason).toBe('Element exists but not visible');
        });

        it('should return warning for disabled elements', async () => {
            document.body.innerHTML = `
                <input type="text" id="name" disabled>
            `;

            const results = await filler.validateBeforeFill();

            expect(results[0].status).toBe('warning');
            expect(results[0].reason).toBe('Element is disabled or readonly');
        });

        it('should return warning for readonly elements', async () => {
            document.body.innerHTML = `
                <input type="text" id="name" readonly>
            `;

            const results = await filler.validateBeforeFill();

            expect(results[0].status).toBe('warning');
            expect(results[0].reason).toBe('Element is disabled or readonly');
        });

        it('should return success for valid interactable elements', async () => {
            document.body.innerHTML = `
                <input type="text" id="name" style="display: block; width: 100px; height: 30px;">
            `;

            // Use only the first draft that matches #name
            filler = new FormFiller(
                [mockDetectedFields[0]],
                [mockDrafts[0]]
            );

            const results = await filler.validateBeforeFill();

            expect(results[0].status).toBe('success');
            expect(results[0].reason).toBe('Field is ready for filling');
            expect(results[0].isInteractable).toBe(true);
        });
    });

    describe('fillAllFields', () => {
        it('should handle missing field definitions', async () => {
            const orphanDrafts = [{ id: 'missing', label: 'Missing', value: 'test' }];
            filler = new FormFiller([], orphanDrafts);

            const results = await filler.fillAllFields();

            expect(results[0].status).toBe('error');
            expect(results[0].error).toBe('Field definition not found');
        });

        it('should call progress callback during filling', async () => {
            document.body.innerHTML = `
                <input type="text" id="name" style="display: block; width: 100px; height: 30px;">
            `;

            filler = new FormFiller(
                [mockDetectedFields[0]],
                [mockDrafts[0]]
            );

            const progressCalls = [];
            await filler.fillAllFields((progress) => {
                progressCalls.push(progress);
            });

            expect(progressCalls.length).toBeGreaterThan(0);
            expect(progressCalls[0]).toHaveProperty('current');
            expect(progressCalls[0]).toHaveProperty('total');
            expect(progressCalls[0]).toHaveProperty('label');
        });

        it('should fill text input fields', async () => {
            document.body.innerHTML = `
                <input type="text" id="name" style="display: block; width: 100px; height: 30px;">
            `;

            filler = new FormFiller(
                [mockDetectedFields[0]],
                [mockDrafts[0]]
            );

            await filler.fillAllFields();

            const input = document.querySelector('#name');
            expect(input.value).toBe('John Doe');
        });

        it('should fill select dropdowns', async () => {
            document.body.innerHTML = `
                <select id="country" style="display: block; width: 100px; height: 30px;">
                    <option value="">Select</option>
                    <option value="US">United States</option>
                    <option value="CA">Canada</option>
                </select>
            `;

            filler = new FormFiller(
                [mockDetectedFields[2]],
                [mockDrafts[2]]
            );

            await filler.fillAllFields();

            const select = document.querySelector('#country');
            expect(select.value).toBe('US');
        });

        it('should return results with success status', async () => {
            document.body.innerHTML = `
                <input type="text" id="name" style="display: block; width: 100px; height: 30px;">
            `;

            filler = new FormFiller(
                [mockDetectedFields[0]],
                [mockDrafts[0]]
            );

            const results = await filler.fillAllFields();

            expect(results[0].status).toBe('success');
            expect(results[0].value).toBe('John Doe');
        });
    });

    describe('getSummary', () => {
        it('should return correct summary with no fills', () => {
            const summary = filler.getSummary();

            expect(summary.total).toBe(0);
            expect(summary.successful).toBe(0);
            expect(summary.failed).toBe(0);
            expect(summary.successRate).toBe(0);
        });

        it('should calculate success rate correctly', async () => {
            document.body.innerHTML = `
                <input type="text" id="name" style="display: block; width: 100px; height: 30px;">
                <input type="text" id="email" style="display: block; width: 100px; height: 30px;">
            `;

            filler = new FormFiller(
                mockDetectedFields.slice(0, 2),
                mockDrafts.slice(0, 2)
            );

            await filler.fillAllFields();

            const summary = filler.getSummary();

            expect(summary.total).toBe(2);
            expect(summary.successful).toBe(2);
            expect(summary.successRate).toBe('100.0');
        });

        it('should include results array in summary', async () => {
            document.body.innerHTML = `
                <input type="text" id="name" style="display: block; width: 100px; height: 30px;">
            `;

            filler = new FormFiller(
                [mockDetectedFields[0]],
                [mockDrafts[0]]
            );

            await filler.fillAllFields();

            const summary = filler.getSummary();

            expect(summary.results).toBeDefined();
            expect(summary.results.length).toBe(1);
        });
    });

    describe('getFailedFields', () => {
        it('should return empty array when no failures', async () => {
            document.body.innerHTML = `
                <input type="text" id="name" style="display: block; width: 100px; height: 30px;">
            `;

            filler = new FormFiller(
                [mockDetectedFields[0]],
                [mockDrafts[0]]
            );

            await filler.fillAllFields();

            const failed = filler.getFailedFields();

            expect(failed).toEqual([]);
        });

        it('should return failed fields with error info', async () => {
            // No DOM elements, so all fills will fail
            const results = await filler.fillAllFields();
            const failed = filler.getFailedFields();

            expect(failed.length).toBe(mockDrafts.length);
            expect(failed[0]).toHaveProperty('draftId');
            expect(failed[0]).toHaveProperty('label');
            expect(failed[0]).toHaveProperty('error');
        });
    });

    describe('_fuzzyMatch helper', () => {
        it('should match exact strings', () => {
            expect(filler._fuzzyMatch('hello', 'hello')).toBe(true);
        });

        it('should match substrings', () => {
            expect(filler._fuzzyMatch('hello world', 'hello')).toBe(true);
            expect(filler._fuzzyMatch('hello', 'hello world')).toBe(true);
        });

        it('should be case insensitive', () => {
            expect(filler._fuzzyMatch('Hello', 'hello')).toBe(true);
            expect(filler._fuzzyMatch('HELLO', 'hello')).toBe(true);
        });

        it('should handle null/undefined', () => {
            expect(filler._fuzzyMatch(null, 'test')).toBe(false);
            expect(filler._fuzzyMatch('test', null)).toBe(false);
            expect(filler._fuzzyMatch(null, null)).toBe(false);
        });
    });

    describe('_normalizeText helper', () => {
        it('should lowercase text', () => {
            expect(filler._normalizeText('HELLO')).toBe('hello');
        });

        it('should remove special characters', () => {
            expect(filler._normalizeText('hello@world!')).toBe('hello world');
        });

        it('should handle empty string', () => {
            expect(filler._normalizeText('')).toBe('');
        });

        it('should handle null/undefined', () => {
            expect(filler._normalizeText(null)).toBe('');
            expect(filler._normalizeText(undefined)).toBe('');
        });
    });

    describe('_scoreTextMatch helper', () => {
        it('should return 1 for exact match', () => {
            expect(filler._scoreTextMatch('test', 'test')).toBe(1);
        });

        it('should return 0.9 for substring match', () => {
            expect(filler._scoreTextMatch('test', 'testing')).toBe(0.9);
        });

        it('should return 0 for null/empty values', () => {
            expect(filler._scoreTextMatch(null, 'test')).toBe(0);
            expect(filler._scoreTextMatch('test', null)).toBe(0);
            expect(filler._scoreTextMatch('', '')).toBe(0);
        });

        it('should calculate token overlap', () => {
            const score = filler._scoreTextMatch('hello world', 'world hello');
            expect(score).toBeGreaterThan(0);
        });
    });

    describe('_splitMultiAnswer helper', () => {
        it('should split by comma', () => {
            expect(filler._splitMultiAnswer('a, b, c')).toEqual(['a', 'b', 'c']);
        });

        it('should split by semicolon', () => {
            expect(filler._splitMultiAnswer('a; b; c')).toEqual(['a', 'b', 'c']);
        });

        it('should split by "and"', () => {
            expect(filler._splitMultiAnswer('a and b')).toEqual(['a', 'b']);
        });

        it('should return array as-is', () => {
            expect(filler._splitMultiAnswer(['a', 'b'])).toEqual(['a', 'b']);
        });

        it('should handle empty/null values', () => {
            expect(filler._splitMultiAnswer('')).toEqual([]);
            expect(filler._splitMultiAnswer(null)).toEqual([]);
        });
    });

    describe('_matchOption helper', () => {
        const options = [
            { label: 'Option A', selector: '#optA' },
            { label: 'Option B', selector: '#optB' },
            { label: 'Option C', selector: '#optC' }
        ];

        it('should match exact labels', () => {
            const result = filler._matchOption(options, 'Option A');
            expect(result.label).toBe('Option A');
        });

        it('should match with fuzzy matching', () => {
            const result = filler._matchOption(options, 'option a');
            expect(result.label).toBe('Option A');
        });

        it('should return null for no match', () => {
            const result = filler._matchOption(options, 'Option Z');
            expect(result).toBeNull();
        });

        it('should return best match by score', () => {
            const result = filler._matchOption(options, 'B');
            expect(result.label).toBe('Option B');
        });
    });

    describe('_delay helper', () => {
        it('should delay execution', async () => {
            const start = Date.now();
            await filler._delay(100);
            const elapsed = Date.now() - start;

            // Allow some tolerance for timing
            expect(elapsed).toBeGreaterThanOrEqual(90);
        });
    });
});

describe('FormFiller - Checkbox Handling', () => {
    let filler;

    beforeEach(() => {
        document.body.innerHTML = '';
    });

    describe('Single Checkbox', () => {
        it('should check checkbox for truthy values', async () => {
            document.body.innerHTML = `
                <input type="checkbox" id="terms" style="display: block; width: 20px; height: 20px;">
            `;

            const fields = [{
                id: 'terms-field',
                label: 'Accept Terms',
                type: 'checkbox',
                selector: '#terms',
                tagName: 'input'
            }];

            const drafts = [
                { id: 'terms-field', label: 'Accept Terms', value: 'yes', confidence: 95 }
            ];

            filler = new FormFiller(fields, drafts);
            await filler.fillAllFields();

            const checkbox = document.querySelector('#terms');
            expect(checkbox.checked).toBe(true);
        });

        it('should uncheck checkbox for falsy values', async () => {
            document.body.innerHTML = `
                <input type="checkbox" id="terms" checked style="display: block; width: 20px; height: 20px;">
            `;

            const fields = [{
                id: 'terms-field',
                label: 'Accept Terms',
                type: 'checkbox',
                selector: '#terms',
                tagName: 'input'
            }];

            const drafts = [
                { id: 'terms-field', label: 'Accept Terms', value: 'no', confidence: 95 }
            ];

            filler = new FormFiller(fields, drafts);
            await filler.fillAllFields();

            const checkbox = document.querySelector('#terms');
            expect(checkbox.checked).toBe(false);
        });

        it('should recognize various truthy values', async () => {
            const truthyValues = ['true', 'yes', 'checked', '1', 'on'];

            for (const value of truthyValues) {
                document.body.innerHTML = `
                    <input type="checkbox" id="test" style="display: block; width: 20px; height: 20px;">
                `;

                const fields = [{
                    id: 'test-field',
                    label: 'Test',
                    type: 'checkbox',
                    selector: '#test',
                    tagName: 'input'
                }];

                const drafts = [
                    { id: 'test-field', label: 'Test', value, confidence: 95 }
                ];

                filler = new FormFiller(fields, drafts);
                await filler.fillAllFields();

                const checkbox = document.querySelector('#test');
                expect(checkbox.checked).toBe(true);
            }
        });
    });
});

describe('FormFiller - Radio Button Handling', () => {
    let filler;

    beforeEach(() => {
        document.body.innerHTML = '';
    });

    it('should select radio button by matching option label', async () => {
        document.body.innerHTML = `
            <div>
                <input type="radio" name="gender" id="male" value="male" style="display: block;">
                <label for="male">Male</label>
                <input type="radio" name="gender" id="female" value="female" style="display: block;">
                <label for="female">Female</label>
            </div>
        `;

        const fields = [{
            id: 'gender-field',
            label: 'Gender',
            type: 'radio',
            name: 'gender',
            selector: '#male',
            tagName: 'input',
            options: [
                { label: 'Male', value: 'male', element: document.querySelector('#male') },
                { label: 'Female', value: 'female', element: document.querySelector('#female') }
            ]
        }];

        const drafts = [
            { id: 'gender-field', label: 'Gender', value: 'Female', confidence: 95 }
        ];

        filler = new FormFiller(fields, drafts);
        await filler.fillAllFields();

        const female = document.querySelector('#female');
        expect(female.checked).toBe(true);
    });
});

describe('FormFiller - Contenteditable Handling', () => {
    let filler;

    beforeEach(() => {
        document.body.innerHTML = '';
    });

    it('should fill contenteditable elements', async () => {
        document.body.innerHTML = `
            <div id="editor" contenteditable="true" style="display: block; width: 100px; height: 100px;"></div>
        `;

        const fields = [{
            id: 'editor-field',
            label: 'Rich Editor',
            type: 'text',
            selector: '#editor',
            tagName: 'div'
        }];

        const drafts = [
            { id: 'editor-field', label: 'Rich Editor', value: 'Hello World', confidence: 95 }
        ];

        filler = new FormFiller(fields, drafts);
        await filler.fillAllFields();

        const editor = document.querySelector('#editor');
        expect(editor.textContent).toBe('Hello World');
    });
});

describe('FormFiller - Event Dispatching', () => {
    let filler;

    beforeEach(() => {
        document.body.innerHTML = '';
    });

    it('should dispatch input and change events on text input', async () => {
        document.body.innerHTML = `
            <input type="text" id="name" style="display: block; width: 100px; height: 30px;">
        `;

        const input = document.querySelector('#name');
        const eventsFired = [];

        input.addEventListener('input', () => eventsFired.push('input'));
        input.addEventListener('change', () => eventsFired.push('change'));

        const fields = [{
            id: 'name-field',
            label: 'Name',
            type: 'text',
            selector: '#name',
            tagName: 'input'
        }];

        const drafts = [
            { id: 'name-field', label: 'Name', value: 'Test', confidence: 95 }
        ];

        filler = new FormFiller(fields, drafts);
        await filler.fillAllFields();

        expect(eventsFired).toContain('input');
        expect(eventsFired).toContain('change');
    });

    it('should dispatch change event on select change', async () => {
        document.body.innerHTML = `
            <select id="country" style="display: block; width: 100px; height: 30px;">
                <option value="">Select</option>
                <option value="US">United States</option>
            </select>
        `;

        const select = document.querySelector('#country');
        let changeFired = false;

        select.addEventListener('change', () => { changeFired = true; });

        const fields = [{
            id: 'country-field',
            label: 'Country',
            type: 'select',
            selector: '#country',
            tagName: 'select'
        }];

        const drafts = [
            { id: 'country-field', label: 'Country', value: 'United States', confidence: 95 }
        ];

        filler = new FormFiller(fields, drafts);
        await filler.fillAllFields();

        expect(changeFired).toBe(true);
    });
});
