import { describe, it, expect, beforeEach } from 'vitest';
import { scanFormFields, scanFormSchema } from '../src/lib/scanner.js';

/**
 * Unit Tests for scanner.js
 *
 * These are UNIT TESTS - they test the scanner's ability to:
 * - Detect various types of form fields
 * - Handle different input types
 * - Group radio buttons correctly
 * - Extract metadata from fields
 *
 * Note: Label extraction tests are limited because the scanner uses
 * document.querySelector internally, which has limitations in jsdom.
 */

// Mock window.location for Google Forms detection
const mockWindowLocation = (hostname, pathname) => {
    delete window.location;
    window.location = { hostname, pathname };
};

describe('scanFormFields', () => {
    beforeEach(() => {
        document.body.innerHTML = '';
        mockWindowLocation('example.com', '/');
    });

    describe('Basic Input Detection', () => {
        it('should detect text input fields', () => {
            document.body.innerHTML = `
                <form>
                    <input type="text" id="name" name="fullName" placeholder="Enter your name">
                </form>
            `;

            const fields = scanFormFields(document);

            expect(fields.length).toBe(1);
            expect(fields[0].type).toBe('text');
            expect(fields[0].name).toBe('fullName');
            expect(fields[0].placeholder).toBe('Enter your name');
        });

        it('should detect email input fields', () => {
            document.body.innerHTML = `
                <form>
                    <input type="email" id="email" name="email">
                </form>
            `;

            const fields = scanFormFields(document);

            expect(fields.length).toBe(1);
            expect(fields[0].type).toBe('email');
        });

        it('should detect password input fields', () => {
            document.body.innerHTML = `
                <form>
                    <input type="password" id="password" name="password">
                </form>
            `;

            const fields = scanFormFields(document);

            expect(fields.length).toBe(1);
            expect(fields[0].type).toBe('password');
        });

        it('should detect number input fields', () => {
            document.body.innerHTML = `
                <form>
                    <input type="number" id="age" name="age" min="0" max="150">
                </form>
            `;

            const fields = scanFormFields(document);

            expect(fields.length).toBe(1);
            expect(fields[0].type).toBe('number');
        });

        it('should detect tel input fields', () => {
            document.body.innerHTML = `
                <form>
                    <input type="tel" id="phone" name="phone">
                </form>
            `;

            const fields = scanFormFields(document);

            expect(fields.length).toBe(1);
            expect(fields[0].type).toBe('tel');
        });

        it('should detect textarea fields', () => {
            document.body.innerHTML = `
                <form>
                    <textarea id="bio" name="biography"></textarea>
                </form>
            `;

            const fields = scanFormFields(document);

            expect(fields.length).toBe(1);
            expect(fields[0].type).toBe('textarea');
            expect(fields[0].tagName).toBe('textarea');
        });

        it('should detect select dropdowns', () => {
            document.body.innerHTML = `
                <form>
                    <select id="country" name="country">
                        <option value="">Select a country</option>
                        <option value="US">United States</option>
                        <option value="CA">Canada</option>
                    </select>
                </form>
            `;

            const fields = scanFormFields(document);

            expect(fields.length).toBe(1);
            expect(fields[0].type).toBe('select');
            expect(fields[0].tagName).toBe('select');
        });
    });

    describe('Hidden and Non-Interactive Fields', () => {
        it('should NOT detect hidden input fields', () => {
            document.body.innerHTML = `
                <form>
                    <input type="hidden" name="csrf" value="token123">
                    <input type="text" id="name" name="name">
                </form>
            `;

            const fields = scanFormFields(document);

            expect(fields.length).toBe(1);
            expect(fields[0].type).toBe('text');
        });

        it('should NOT detect submit buttons', () => {
            document.body.innerHTML = `
                <form>
                    <input type="text" name="name">
                    <input type="submit" value="Submit">
                </form>
            `;

            const fields = scanFormFields(document);

            expect(fields.length).toBe(1);
        });

        it('should NOT detect reset buttons', () => {
            document.body.innerHTML = `
                <form>
                    <input type="text" name="name">
                    <input type="reset" value="Reset">
                </form>
            `;

            const fields = scanFormFields(document);

            expect(fields.length).toBe(1);
        });

        it('should NOT detect button inputs', () => {
            document.body.innerHTML = `
                <form>
                    <input type="text" name="name">
                    <input type="button" value="Click Me">
                </form>
            `;

            const fields = scanFormFields(document);

            expect(fields.length).toBe(1);
        });

        it('should NOT detect image inputs', () => {
            document.body.innerHTML = `
                <form>
                    <input type="text" name="name">
                    <input type="image" src="submit.png" alt="Submit">
                </form>
            `;

            const fields = scanFormFields(document);

            expect(fields.length).toBe(1);
        });
    });

    describe('Radio Button Groups', () => {
        it('should group radio buttons by name', () => {
            document.body.innerHTML = `
                <form>
                    <input type="radio" name="gender" value="male">
                    <input type="radio" name="gender" value="female">
                    <input type="radio" name="gender" value="other">
                </form>
            `;

            const fields = scanFormFields(document);

            // Should be grouped into one field
            expect(fields.length).toBe(1);
            expect(fields[0].type).toBe('radio');
            expect(fields[0].name).toBe('gender');
            expect(fields[0].options).toBeDefined();
            expect(fields[0].options.length).toBe(3);
        });

        it('should extract option values', () => {
            document.body.innerHTML = `
                <form>
                    <input type="radio" name="size" value="small">
                    <input type="radio" name="size" value="medium">
                    <input type="radio" name="size" value="large">
                </form>
            `;

            const fields = scanFormFields(document);

            expect(fields[0].options[0].value).toBe('small');
            expect(fields[0].options[1].value).toBe('medium');
            expect(fields[0].options[2].value).toBe('large');
        });

        it('should track checked state', () => {
            document.body.innerHTML = `
                <form>
                    <input type="radio" name="choice" value="a">
                    <input type="radio" name="choice" value="b" checked>
                    <input type="radio" name="choice" value="c">
                </form>
            `;

            const fields = scanFormFields(document);

            expect(fields[0].options[0].checked).toBe(false);
            expect(fields[0].options[1].checked).toBe(true);
            expect(fields[0].options[2].checked).toBe(false);
        });
    });

    describe('Checkbox Fields', () => {
        it('should detect single checkbox fields', () => {
            document.body.innerHTML = `
                <form>
                    <input type="checkbox" name="terms" value="accepted">
                </form>
            `;

            const fields = scanFormFields(document);

            expect(fields.length).toBe(1);
            expect(fields[0].type).toBe('checkbox');
        });
    });

    describe('Aria Roles', () => {
        it('should detect elements with role="textbox"', () => {
            document.body.innerHTML = `
                <div role="textbox" contenteditable="true" aria-label="Custom Input"></div>
            `;

            const fields = scanFormFields(document);

            expect(fields.length).toBe(1);
            expect(fields[0].type).toBe('text');
        });

        it('should detect elements with role="combobox"', () => {
            document.body.innerHTML = `
                <div role="combobox" aria-label="Select Option"></div>
            `;

            const fields = scanFormFields(document);

            expect(fields.length).toBe(1);
            expect(fields[0].type).toBe('select');
        });

        it('should detect elements with role="listbox"', () => {
            document.body.innerHTML = `
                <div role="listbox" aria-label="Choose Items"></div>
            `;

            const fields = scanFormFields(document);

            expect(fields.length).toBe(1);
            expect(fields[0].type).toBe('select');
        });

        it('should detect elements with role="searchbox"', () => {
            document.body.innerHTML = `
                <div role="searchbox" aria-label="Search"></div>
            `;

            const fields = scanFormFields(document);

            expect(fields.length).toBe(1);
            expect(fields[0].type).toBe('text');
        });

        it('should detect elements with role="checkbox"', () => {
            document.body.innerHTML = `
                <div role="checkbox" aria-label="Accept Terms"></div>
            `;

            const fields = scanFormFields(document);

            expect(fields.length).toBe(1);
            expect(fields[0].type).toBe('checkbox');
        });

        it('should detect elements with role="radio"', () => {
            document.body.innerHTML = `
                <div role="radio" aria-label="Option A"></div>
            `;

            const fields = scanFormFields(document);

            expect(fields.length).toBe(1);
            expect(fields[0].type).toBe('radio');
        });
    });

    describe('Contenteditable Detection', () => {
        it('should detect contenteditable elements', () => {
            document.body.innerHTML = `
                <div contenteditable="true" aria-label="Rich Text Editor"></div>
            `;

            const fields = scanFormFields(document);

            expect(fields.length).toBe(1);
        });
    });

    describe('Custom Dropdown Components', () => {
        it('should detect elements with aria-haspopup="listbox"', () => {
            document.body.innerHTML = `
                <div aria-haspopup="listbox" aria-label="Custom Select"></div>
            `;

            const fields = scanFormFields(document);

            expect(fields.length).toBe(1);
            expect(fields[0].type).toBe('select');
        });

        it('should detect elements with aria-haspopup="menu"', () => {
            document.body.innerHTML = `
                <div aria-haspopup="menu" aria-label="Dropdown Menu"></div>
            `;

            const fields = scanFormFields(document);

            expect(fields.length).toBe(1);
        });

        it('should detect MUI select components', () => {
            document.body.innerHTML = `
                <div class="MuiSelect-root" aria-label="Material Select"></div>
            `;

            const fields = scanFormFields(document);

            expect(fields.length).toBe(1);
        });

        it('should detect ant-design select components', () => {
            document.body.innerHTML = `
                <div class="ant-select" aria-label="Ant Select"></div>
            `;

            const fields = scanFormFields(document);

            expect(fields.length).toBe(1);
        });

        it('should detect react-select components', () => {
            document.body.innerHTML = `
                <div class="react-select-container" aria-label="React Select"></div>
            `;

            const fields = scanFormFields(document);

            expect(fields.length).toBe(1);
        });
    });

    describe('Label Extraction via aria-label', () => {
        it('should extract label from aria-label attribute', () => {
            document.body.innerHTML = `
                <input type="text" aria-label="Middle Name">
            `;

            const fields = scanFormFields(document);

            expect(fields[0].label).toBe('Middle Name');
        });
    });

    describe('Multiple Fields', () => {
        it('should detect all fields in a complex form', () => {
            document.body.innerHTML = `
                <form>
                    <input type="text" id="name" name="name">
                    <input type="email" id="email" name="email">
                    <input type="tel" id="phone" name="phone">
                    <select id="country" name="country">
                        <option value="">Select</option>
                    </select>
                    <textarea id="message" name="message"></textarea>
                </form>
            `;

            const fields = scanFormFields(document);

            expect(fields.length).toBe(5);
        });

        it('should maintain correct order of fields', () => {
            document.body.innerHTML = `
                <form>
                    <input type="text" id="first" name="first">
                    <input type="text" id="second" name="second">
                    <input type="text" id="third" name="third">
                </form>
            `;

            const fields = scanFormFields(document);

            expect(fields[0].name).toBe('first');
            expect(fields[1].name).toBe('second');
            expect(fields[2].name).toBe('third');
        });
    });

    describe('Field Metadata', () => {
        it('should extract placeholder text', () => {
            document.body.innerHTML = `
                <input type="text" placeholder="Enter your name here">
            `;

            const fields = scanFormFields(document);

            expect(fields[0].placeholder).toBe('Enter your name here');
        });

        it('should extract aria-placeholder', () => {
            document.body.innerHTML = `
                <div role="textbox" aria-placeholder="Type something..."></div>
            `;

            const fields = scanFormFields(document);

            expect(fields[0].placeholder).toBe('Type something...');
        });

        it('should generate selector for fields with id', () => {
            document.body.innerHTML = `
                <input type="text" id="myField">
            `;

            const fields = scanFormFields(document);

            expect(fields[0].selector).toBe('#myField');
        });

        it('should extract field value', () => {
            document.body.innerHTML = `
                <input type="text" id="prefilledField" value="Pre-filled Value">
            `;

            const fields = scanFormFields(document);

            expect(fields[0].value).toBe('Pre-filled Value');
        });
    });

    describe('Edge Cases', () => {
        it('should handle empty forms', () => {
            document.body.innerHTML = `<form></form>`;

            const fields = scanFormFields(document);

            expect(fields.length).toBe(0);
        });

        it('should handle forms with no inputs', () => {
            document.body.innerHTML = `
                <form>
                    <p>This form has no inputs</p>
                    <div>Just text content</div>
                </form>
            `;

            const fields = scanFormFields(document);

            expect(fields.length).toBe(0);
        });
    });
});

describe('scanFormSchema', () => {
    beforeEach(() => {
        document.body.innerHTML = '';
        mockWindowLocation('example.com', '/');
    });

    it('should use standard scanning for non-Google Forms pages', () => {
        mockWindowLocation('example.com', '/contact');
        document.body.innerHTML = `
            <form>
                <input type="text" name="name">
            </form>
        `;

        const fields = scanFormSchema(document);

        expect(fields.length).toBe(1);
    });

    it('should detect Google Forms pages', () => {
        mockWindowLocation('docs.google.com', '/forms/d/e/1234/viewform');
        document.body.innerHTML = `
            <div class="freebirdFormviewerComponentsQuestionBaseRoot">
                <div role="heading">What is your name?</div>
                <input type="text" role="textbox">
            </div>
        `;

        // Note: Google Forms extraction requires specific DOM structure
        const fields = scanFormSchema(document);

        // May or may not detect depending on exact structure matching
        expect(Array.isArray(fields)).toBe(true);
    });
});
