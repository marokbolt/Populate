import { describe, it, expect, beforeEach, vi } from 'vitest';
import { scanFormFields } from '../src/lib/scanner.js';
import { FormFiller } from '../src/lib/filler.js';

/**
 * Integration Tests for Form Filling Flow
 *
 * These are INTEGRATION TESTS - they test multiple components working together.
 * They simulate the complete workflow:
 * 1. Scanner detects form fields
 * 2. LLM responses are simulated (drafts)
 * 3. Filler populates the form
 * 4. Results are verified
 *
 * Unlike unit tests, these test the actual interaction between scanner and filler.
 */

// Mock window.location
const mockWindowLocation = (hostname, pathname) => {
    delete window.location;
    window.location = { hostname, pathname };
};

describe('Form Filling Integration', () => {
    beforeEach(() => {
        document.body.innerHTML = '';
        mockWindowLocation('example.com', '/');
    });

    describe('Simple Contact Form', () => {
        beforeEach(() => {
            document.body.innerHTML = `
                <form id="contact-form">
                    <div>
                        <label for="name">Full Name</label>
                        <input type="text" id="name" name="name" style="display: block; width: 200px; height: 30px;">
                    </div>
                    <div>
                        <label for="email">Email Address</label>
                        <input type="email" id="email" name="email" style="display: block; width: 200px; height: 30px;">
                    </div>
                    <div>
                        <label for="phone">Phone Number</label>
                        <input type="tel" id="phone" name="phone" style="display: block; width: 200px; height: 30px;">
                    </div>
                    <div>
                        <label for="message">Message</label>
                        <textarea id="message" name="message" style="display: block; width: 200px; height: 100px;"></textarea>
                    </div>
                </form>
            `;
        });

        it('should scan all fields in contact form', () => {
            const fields = scanFormFields(document);

            expect(fields.length).toBe(4);
            expect(fields.map(f => f.type)).toEqual(['text', 'email', 'tel', 'textarea']);
        });

        it('should fill all fields successfully', async () => {
            const fields = scanFormFields(document);

            // Simulate LLM drafts
            const drafts = fields.map(field => ({
                id: field.id,
                label: field.label,
                value: getMockValue(field.type),
                confidence: 95
            }));

            const filler = new FormFiller(fields, drafts);
            const results = await filler.fillAllFields();

            expect(results.every(r => r.status === 'success')).toBe(true);
            expect(document.querySelector('#name').value).toBe('John Doe');
            expect(document.querySelector('#email').value).toBe('john@example.com');
            expect(document.querySelector('#phone').value).toBe('555-123-4567');
            expect(document.querySelector('#message').value).toBe('Hello, this is a test message.');
        });

        it('should report correct success rate', async () => {
            const fields = scanFormFields(document);
            const drafts = fields.map(field => ({
                id: field.id,
                label: field.label,
                value: getMockValue(field.type),
                confidence: 95
            }));

            const filler = new FormFiller(fields, drafts);
            await filler.fillAllFields();

            const summary = filler.getSummary();
            expect(summary.successRate).toBe('100.0');
            expect(summary.total).toBe(4);
            expect(summary.failed).toBe(0);
        });
    });

    describe('Form with Select Dropdown', () => {
        beforeEach(() => {
            document.body.innerHTML = `
                <form id="registration">
                    <label for="name">Name</label>
                    <input type="text" id="name" style="display: block; width: 200px; height: 30px;">

                    <label for="country">Country</label>
                    <select id="country" style="display: block; width: 200px; height: 30px;">
                        <option value="">Select a country</option>
                        <option value="US">United States</option>
                        <option value="CA">Canada</option>
                        <option value="UK">United Kingdom</option>
                        <option value="AU">Australia</option>
                    </select>

                    <label for="state">State/Province</label>
                    <select id="state" style="display: block; width: 200px; height: 30px;">
                        <option value="">Select a state</option>
                        <option value="CA">California</option>
                        <option value="NY">New York</option>
                        <option value="TX">Texas</option>
                    </select>
                </form>
            `;
        });

        it('should fill select dropdowns by matching option text', async () => {
            const fields = scanFormFields(document);

            const drafts = [
                { id: fields[0].id, label: 'Name', value: 'Jane Doe', confidence: 95 },
                { id: fields[1].id, label: 'Country', value: 'United States', confidence: 90 },
                { id: fields[2].id, label: 'State', value: 'California', confidence: 90 }
            ];

            const filler = new FormFiller(fields, drafts);
            await filler.fillAllFields();

            expect(document.querySelector('#country').value).toBe('US');
            expect(document.querySelector('#state').value).toBe('CA');
        });

        it('should match select options with fuzzy matching', async () => {
            const fields = scanFormFields(document);

            const drafts = [
                { id: fields[0].id, label: 'Name', value: 'Test', confidence: 95 },
                { id: fields[1].id, label: 'Country', value: 'united states', confidence: 90 }, // lowercase
                { id: fields[2].id, label: 'State', value: 'New York', confidence: 90 }
            ];

            const filler = new FormFiller(fields, drafts);
            await filler.fillAllFields();

            expect(document.querySelector('#country').value).toBe('US');
            expect(document.querySelector('#state').value).toBe('NY');
        });
    });

    describe('Form with Checkboxes', () => {
        beforeEach(() => {
            document.body.innerHTML = `
                <form id="preferences">
                    <label for="newsletter">
                        <input type="checkbox" id="newsletter" name="newsletter" style="display: block; width: 20px; height: 20px;">
                        Subscribe to newsletter
                    </label>

                    <label for="terms">
                        <input type="checkbox" id="terms" name="terms" style="display: block; width: 20px; height: 20px;">
                        I agree to terms and conditions
                    </label>

                    <label for="marketing">
                        <input type="checkbox" id="marketing" name="marketing" checked style="display: block; width: 20px; height: 20px;">
                        Receive marketing emails
                    </label>
                </form>
            `;
        });

        it('should check checkboxes for truthy values', async () => {
            const fields = scanFormFields(document);

            const drafts = fields.map(field => ({
                id: field.id,
                label: field.label,
                value: 'yes',
                confidence: 95
            }));

            const filler = new FormFiller(fields, drafts);
            await filler.fillAllFields();

            expect(document.querySelector('#newsletter').checked).toBe(true);
            expect(document.querySelector('#terms').checked).toBe(true);
            expect(document.querySelector('#marketing').checked).toBe(true);
        });

        it('should uncheck checkboxes for falsy values', async () => {
            const fields = scanFormFields(document);

            const drafts = fields.map(field => ({
                id: field.id,
                label: field.label,
                value: 'no',
                confidence: 95
            }));

            const filler = new FormFiller(fields, drafts);
            await filler.fillAllFields();

            expect(document.querySelector('#newsletter').checked).toBe(false);
            expect(document.querySelector('#terms').checked).toBe(false);
            expect(document.querySelector('#marketing').checked).toBe(false);
        });
    });

    describe('Form with Radio Buttons', () => {
        beforeEach(() => {
            document.body.innerHTML = `
                <form id="survey">
                    <fieldset>
                        <legend>Gender</legend>
                        <label>
                            <input type="radio" name="gender" value="male" id="gender-male" style="display: inline-block;">
                            Male
                        </label>
                        <label>
                            <input type="radio" name="gender" value="female" id="gender-female" style="display: inline-block;">
                            Female
                        </label>
                        <label>
                            <input type="radio" name="gender" value="other" id="gender-other" style="display: inline-block;">
                            Other
                        </label>
                    </fieldset>

                    <fieldset>
                        <legend>Experience Level</legend>
                        <label>
                            <input type="radio" name="experience" value="beginner" id="exp-beginner" style="display: inline-block;">
                            Beginner
                        </label>
                        <label>
                            <input type="radio" name="experience" value="intermediate" id="exp-intermediate" style="display: inline-block;">
                            Intermediate
                        </label>
                        <label>
                            <input type="radio" name="experience" value="expert" id="exp-expert" style="display: inline-block;">
                            Expert
                        </label>
                    </fieldset>
                </form>
            `;
        });

        it('should scan radio buttons as grouped fields', () => {
            const fields = scanFormFields(document);

            // Should have 2 radio groups, not 6 individual radios
            const radioFields = fields.filter(f => f.type === 'radio');
            expect(radioFields.length).toBe(2);
            expect(radioFields[0].options.length).toBe(3);
            expect(radioFields[1].options.length).toBe(3);
        });

        it('should select correct radio option by label match', async () => {
            const fields = scanFormFields(document);

            const drafts = fields.map(field => {
                if (field.name === 'gender') {
                    return { id: field.id, label: 'Gender', value: 'Female', confidence: 95 };
                }
                return { id: field.id, label: 'Experience Level', value: 'Expert', confidence: 95 };
            });

            const filler = new FormFiller(fields, drafts);
            await filler.fillAllFields();

            // Check that correct radio buttons are selected
            expect(document.querySelector('#gender-female').checked).toBe(true);
            expect(document.querySelector('#exp-expert').checked).toBe(true);
        });
    });

    describe('Form with Mixed Field Types', () => {
        beforeEach(() => {
            document.body.innerHTML = `
                <form id="application">
                    <label for="fullname">Full Name</label>
                    <input type="text" id="fullname" style="display: block; width: 200px; height: 30px;">

                    <label for="email">Email</label>
                    <input type="email" id="email" style="display: block; width: 200px; height: 30px;">

                    <label for="role">Desired Role</label>
                    <select id="role" style="display: block; width: 200px; height: 30px;">
                        <option value="">Select</option>
                        <option value="dev">Developer</option>
                        <option value="design">Designer</option>
                        <option value="pm">Product Manager</option>
                    </select>

                    <fieldset>
                        <legend>Work Authorization</legend>
                        <label><input type="radio" name="auth" value="yes" id="auth-yes" style="display: inline-block;"> Yes</label>
                        <label><input type="radio" name="auth" value="no" id="auth-no" style="display: inline-block;"> No</label>
                    </fieldset>

                    <label for="relocate">
                        <input type="checkbox" id="relocate" style="display: block; width: 20px; height: 20px;">
                        Willing to relocate
                    </label>

                    <label for="bio">Tell us about yourself</label>
                    <textarea id="bio" style="display: block; width: 200px; height: 100px;"></textarea>
                </form>
            `;
        });

        it('should fill all different field types', async () => {
            const fields = scanFormFields(document);

            const drafts = [
                { id: fields.find(f => f.type === 'text')?.id, label: 'Full Name', value: 'John Applicant', confidence: 95 },
                { id: fields.find(f => f.type === 'email')?.id, label: 'Email', value: 'john@apply.com', confidence: 95 },
                { id: fields.find(f => f.type === 'select')?.id, label: 'Role', value: 'Developer', confidence: 90 },
                { id: fields.find(f => f.type === 'radio')?.id, label: 'Work Auth', value: 'Yes', confidence: 95 },
                { id: fields.find(f => f.type === 'checkbox')?.id, label: 'Relocate', value: 'yes', confidence: 85 },
                { id: fields.find(f => f.type === 'textarea')?.id, label: 'Bio', value: 'I am a passionate developer.', confidence: 90 }
            ].filter(d => d.id);

            const filler = new FormFiller(fields, drafts);
            await filler.fillAllFields();

            expect(document.querySelector('#fullname').value).toBe('John Applicant');
            expect(document.querySelector('#email').value).toBe('john@apply.com');
            expect(document.querySelector('#role').value).toBe('dev');
            expect(document.querySelector('#relocate').checked).toBe(true);
            expect(document.querySelector('#bio').value).toBe('I am a passionate developer.');
        });

        it('should handle partial drafts gracefully', async () => {
            const fields = scanFormFields(document);

            // Only provide drafts for some fields
            const partialDrafts = [
                { id: fields.find(f => f.type === 'text')?.id, label: 'Full Name', value: 'Partial User', confidence: 95 },
                { id: fields.find(f => f.type === 'email')?.id, label: 'Email', value: 'partial@test.com', confidence: 95 }
            ].filter(d => d.id);

            const filler = new FormFiller(fields, partialDrafts);
            const results = await filler.fillAllFields();

            // Should fill provided fields
            expect(document.querySelector('#fullname').value).toBe('Partial User');
            expect(document.querySelector('#email').value).toBe('partial@test.com');

            // Other fields should remain empty
            expect(document.querySelector('#bio').value).toBe('');

            // Summary should reflect only filled fields
            const summary = filler.getSummary();
            expect(summary.total).toBe(2);
        });
    });

    describe('Progress Tracking', () => {
        it('should report progress during form filling', async () => {
            document.body.innerHTML = `
                <form>
                    <input type="text" id="field1" style="display: block; width: 100px; height: 30px;">
                    <input type="text" id="field2" style="display: block; width: 100px; height: 30px;">
                    <input type="text" id="field3" style="display: block; width: 100px; height: 30px;">
                </form>
            `;

            const fields = scanFormFields(document);
            const drafts = fields.map((f, i) => ({
                id: f.id,
                label: `Field ${i + 1}`,
                value: `Value ${i + 1}`,
                confidence: 95
            }));

            const progressHistory = [];
            const filler = new FormFiller(fields, drafts);

            await filler.fillAllFields((progress) => {
                progressHistory.push({ ...progress });
            });

            // Should have progress updates
            expect(progressHistory.length).toBeGreaterThan(0);

            // Should track current/total
            expect(progressHistory.some(p => p.current === 1)).toBe(true);
            expect(progressHistory.some(p => p.current === 2)).toBe(true);
            expect(progressHistory.some(p => p.current === 3)).toBe(true);
        });
    });

    describe('Error Handling', () => {
        it('should handle non-existent selectors gracefully', async () => {
            const fields = [{
                id: 'missing',
                label: 'Missing Field',
                type: 'text',
                selector: '#non-existent',
                tagName: 'input'
            }];

            const drafts = [{
                id: 'missing',
                label: 'Missing Field',
                value: 'test',
                confidence: 95
            }];

            const filler = new FormFiller(fields, drafts);
            const results = await filler.fillAllFields();

            expect(results[0].status).toBe('error');
            expect(filler.getFailedFields().length).toBe(1);
        });

        it('should retry failed fills before giving up', async () => {
            document.body.innerHTML = `
                <input type="text" id="flaky" style="display: none; width: 100px; height: 30px;">
            `;

            const fields = [{
                id: 'flaky',
                label: 'Flaky Field',
                type: 'text',
                selector: '#flaky',
                tagName: 'input'
            }];

            const drafts = [{
                id: 'flaky',
                label: 'Flaky Field',
                value: 'test',
                confidence: 95
            }];

            const filler = new FormFiller(fields, drafts);
            const results = await filler.fillAllFields();

            // Should have attempted retries
            expect(results[0].attempts).toBeGreaterThanOrEqual(1);
        });
    });
});

/**
 * Helper function to generate mock values for different field types
 */
function getMockValue(fieldType) {
    const mockValues = {
        text: 'John Doe',
        email: 'john@example.com',
        tel: '555-123-4567',
        textarea: 'Hello, this is a test message.',
        number: '42',
        url: 'https://example.com',
        date: '2024-01-15',
        password: 'SecurePass123!',
        checkbox: 'yes',
        radio: 'option1',
        select: 'option1'
    };

    return mockValues[fieldType] || 'Default Value';
}
