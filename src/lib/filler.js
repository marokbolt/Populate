/**
 * Bulletproof Form Filler
 * Comprehensive validation, retry logic, error handling, and verification
 */

export class FormFiller {
    constructor(detectedFields, drafts) {
        this.detectedFields = detectedFields;
        this.drafts = drafts;
        this.results = [];
        this.retryAttempts = 3;
        this.retryDelay = 500; // ms
    }

    /**
     * Phase 1: Pre-fill validation
     * Check all selectors exist and are interactable before starting
     */
    async validateBeforeFill() {
        const validationResults = [];

        for (const draft of this.drafts) {
            const field = this.detectedFields.find(f => f.id === draft.id);
            if (!field) {
                validationResults.push({
                    draftId: draft.id,
                    label: draft.label,
                    status: 'error',
                    reason: 'Field definition not found',
                    confidence: 0
                });
                continue;
            }

            const validation = await this._validateField(field, draft);
            validationResults.push({
                draftId: draft.id,
                label: draft.label,
                fieldType: field.type,
                confidence: draft.confidence || 80,
                ...validation
            });
        }

        return validationResults;
    }

    async _validateField(field, draft) {
        // Check confidence level
        const confidence = draft.confidence || 80;
        if (confidence < 80) {
            return {
                status: 'warning',
                reason: `Low confidence (${confidence}%). Field may not match correctly.`,
                element: null,
                isInteractable: false
            };
        }

        // Check if element exists
        const element = await this._findElement(field);
        if (!element) {
            return {
                status: 'error',
                reason: 'Element not found in DOM',
                element: null,
                isInteractable: false
            };
        }

        // Check visibility
        const isVisible = this._isVisible(element);
        if (!isVisible) {
            return {
                status: 'warning',
                reason: 'Element exists but not visible',
                element,
                isInteractable: false
            };
        }

        // Check if interactable (not disabled, not readonly)
        const isInteractable = this._isInteractable(element);
        if (!isInteractable) {
            return {
                status: 'warning',
                reason: 'Element is disabled or readonly',
                element,
                isInteractable: false
            };
        }

        return {
            status: 'success',
            reason: 'Field is ready for filling',
            element,
            isInteractable: true
        };
    }

    /**
     * Phase 2: Fill with retry logic and progress callbacks
     */
    async fillAllFields(onProgress) {
        this.results = [];

        for (let i = 0; i < this.drafts.length; i++) {
            const draft = this.drafts[i];
            const field = this.detectedFields.find(f => f.id === draft.id);

            if (onProgress) {
                onProgress({
                    current: i + 1,
                    total: this.drafts.length,
                    label: draft.label,
                    status: 'in_progress'
                });
            }

            if (!field) {
                const result = {
                    draftId: draft.id,
                    label: draft.label,
                    status: 'error',
                    error: 'Field definition not found',
                    attempts: 0
                };
                this.results.push(result);
                if (onProgress) onProgress({ ...result, current: i + 1, total: this.drafts.length });
                continue;
            }

            // Attempt to fill with retries
            const result = await this._fillFieldWithRetry(field, draft);
            this.results.push(result);

            if (onProgress) {
                onProgress({
                    current: i + 1,
                    total: this.drafts.length,
                    label: draft.label,
                    status: result.status
                });
            }

            // Small delay between fields to allow UI updates
            await this._delay(100);
        }

        return this.results;
    }

    async _fillFieldWithRetry(field, draft) {
        let lastError = null;

        for (let attempt = 1; attempt <= this.retryAttempts; attempt++) {
            try {

                // Wait for element with MutationObserver if not immediately available
                const element = await this._waitForElement(field, 2000);
                if (!element) {
                    throw new Error('Element not found after waiting');
                }

                // Scroll element into view
                element.scrollIntoView({ behavior: 'smooth', block: 'center' });
                await this._delay(100);

                // Fill the field based on type
                await this._fillField(element, field, draft);

                // Verify the fill was successful
                const verified = await this._verifyFieldValue(element, field, draft);
                if (!verified) {
                    throw new Error('Field verification failed - value did not set correctly');
                }

                return {
                    draftId: draft.id,
                    label: draft.label,
                    status: 'success',
                    attempts: attempt,
                    value: draft.value
                };
            } catch (error) {
                lastError = error;

                // Wait before retry
                if (attempt < this.retryAttempts) {
                    await this._delay(this.retryDelay * attempt);
                }
            }
        }

        return {
            draftId: draft.id,
            label: draft.label,
            status: 'error',
            error: lastError?.message || 'Unknown error',
            attempts: this.retryAttempts,
            value: draft.value
        };
    }

    async _fillField(element, field, draft) {
        const fieldType = field.type?.toLowerCase() || '';
        const value = draft.value;

        if (fieldType === 'radio' && field.options?.length > 0) {
            await this._fillRadio(field, value);
        } else if (fieldType === 'checkbox' && field.options?.length > 0) {
            await this._fillCheckboxGroup(field, value);
        } else if (fieldType === 'checkbox') {
            await this._fillSingleCheckbox(element, value);
        } else if (field.tagName === 'select') {
            await this._fillSelect(element, value);
        } else {
            await this._fillTextInput(element, value);
        }
    }

    async _fillRadio(field, value) {
        const choice = typeof value === 'string' ? value : '';

        // Try to match with Google Forms option selector
        if (field.options?.length > 0) {
            const matchedOption = this._matchOption(field.options, choice);
            if (matchedOption?.selector) {
                const optionElement = document.querySelector(matchedOption.selector);
                if (optionElement) {
                    await this._clickElement(optionElement);
                    return;
                }
            }
        }

        // Fallback: Find radio by name attribute
        const radioName = field.name;
        if (!radioName) {
            throw new Error('Radio button has no name attribute');
        }

        const radioGroup = document.querySelectorAll(`input[type="radio"][name="${CSS.escape(radioName)}"]`);
        if (radioGroup.length === 0) {
            throw new Error('No radio buttons found with name: ' + radioName);
        }

        let matched = false;
        for (const radio of radioGroup) {
            const possibleLabels = this._getPossibleLabels(radio);
            const isMatch = possibleLabels.some(label =>
                this._fuzzyMatch(label, choice)
            );

            if (isMatch) {
                await this._clickElement(radio);
                radio.checked = true;
                this._dispatchEvents(radio, ['change', 'click']);
                matched = true;
                break;
            }
        }

        if (!matched) {
            throw new Error(`No matching radio option found for: ${choice}`);
        }
    }

    async _fillCheckboxGroup(field, value) {
        const selections = Array.isArray(value) ? value : this._splitMultiAnswer(value);
        const results = [];

        for (const selection of selections) {
            const matchedOption = this._matchOption(field.options, selection);
            if (matchedOption?.selector) {
                const optionElement = document.querySelector(matchedOption.selector);
                if (optionElement) {
                    await this._clickElement(optionElement);
                    results.push(true);
                } else {
                    results.push(false);
                }
            } else {
                // Try "Other" option
                const otherOption = field.options.find(opt =>
                    opt.label?.toLowerCase().includes('other')
                );
                if (otherOption?.selector) {
                    const otherElement = document.querySelector(otherOption.selector);
                    if (otherElement) {
                        await this._clickElement(otherElement);
                        if (otherOption.otherInputSelector) {
                            const otherInput = document.querySelector(otherOption.otherInputSelector);
                            if (otherInput) {
                                await this._fillTextInput(otherInput, selection);
                            }
                        }
                        results.push(true);
                    }
                } else {
                    results.push(false);
                }
            }
        }

        if (results.filter(Boolean).length === 0) {
            throw new Error('No checkbox options could be selected');
        }
    }

    async _fillSingleCheckbox(element, value) {
        const shouldCheck = ['true', 'yes', 'checked', '1', 'on'].includes(
            String(value).toLowerCase()
        );

        if (element.checked !== shouldCheck) {
            await this._clickElement(element);
        }

        element.checked = shouldCheck;
        this._dispatchEvents(element, ['change', 'click']);
    }

    async _fillSelect(element, value) {
        const options = Array.from(element.options);
        const matchedOption = options.find(opt =>
            this._fuzzyMatch(opt.text, value) ||
            this._fuzzyMatch(opt.value, value)
        );

        if (!matchedOption) {
            throw new Error(`No matching option found for: ${value}`);
        }

        element.value = matchedOption.value;
        this._dispatchEvents(element, ['change', 'input']);
    }

    async _fillTextInput(element, value) {
        const stringValue = String(value);

        // Clear existing value
        if (element.value) {
            element.value = '';
            this._dispatchEvents(element, ['input']);
            await this._delay(50);
        }

        if (element.getAttribute('contenteditable') === 'true') {
            // For contenteditable elements
            element.focus();
            element.textContent = stringValue;
            this._dispatchEvents(element, ['input', 'blur']);
        } else {
            // For regular inputs - try multiple approaches
            element.focus();

            // Approach 1: Direct value assignment
            element.value = stringValue;
            this._dispatchEvents(element, ['input', 'change', 'blur']);

            // Approach 2: If that didn't work, try setting the value via native setter
            await this._delay(50);
            if (element.value !== stringValue) {
                const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
                    window.HTMLInputElement.prototype,
                    'value'
                )?.set;

                if (nativeInputValueSetter) {
                    nativeInputValueSetter.call(element, stringValue);
                    this._dispatchEvents(element, ['input', 'change']);
                }
            }

            // Approach 3: Simulate typing for frameworks that watch key events
            await this._delay(50);
            if (element.value !== stringValue) {
                element.value = stringValue;
                this._dispatchEvents(element, ['keydown', 'keypress', 'keyup', 'input', 'change']);
            }
        }
    }

    /**
     * Phase 3: Post-fill verification
     */
    async _verifyFieldValue(element, field, draft) {
        await this._delay(100); // Wait for value to settle

        const fieldType = field.type?.toLowerCase() || '';
        const expectedValue = draft.value;

        if (fieldType === 'radio') {
            const radioName = field.name;
            if (!radioName) return false;

            const checkedRadio = document.querySelector(
                `input[type="radio"][name="${CSS.escape(radioName)}"]:checked`
            );
            return checkedRadio !== null;
        }

        if (fieldType === 'checkbox' && field.options?.length > 0) {
            // For checkbox groups, verify at least one is checked
            const selections = Array.isArray(expectedValue) ? expectedValue : this._splitMultiAnswer(expectedValue);
            let checkedCount = 0;

            for (const option of field.options) {
                if (option.selector) {
                    const optionEl = document.querySelector(option.selector);
                    if (optionEl && optionEl.getAttribute('aria-checked') === 'true') {
                        checkedCount++;
                    }
                }
            }

            return checkedCount > 0;
        }

        if (fieldType === 'checkbox') {
            const shouldCheck = ['true', 'yes', 'checked', '1', 'on'].includes(
                String(expectedValue).toLowerCase()
            );
            return element.checked === shouldCheck;
        }

        if (field.tagName === 'select') {
            return element.value && element.value.length > 0;
        }

        // For text inputs
        if (element.getAttribute('contenteditable') === 'true') {
            const actualValue = element.textContent || '';
            return actualValue.trim() === String(expectedValue).trim();
        } else {
            const actualValue = element.value || '';
            return actualValue.trim() === String(expectedValue).trim();
        }
    }

    /**
     * Helper: Wait for element with MutationObserver
     */
    _waitForElement(field, timeout = 2000) {
        return new Promise((resolve) => {
            const element = this._findElementSync(field);
            if (element) {
                resolve(element);
                return;
            }

            const startTime = Date.now();
            const observer = new MutationObserver(() => {
                const element = this._findElementSync(field);
                if (element) {
                    observer.disconnect();
                    resolve(element);
                } else if (Date.now() - startTime > timeout) {
                    observer.disconnect();
                    resolve(null);
                }
            });

            observer.observe(document.body, {
                childList: true,
                subtree: true
            });

            // Also set a hard timeout
            setTimeout(() => {
                observer.disconnect();
                resolve(null);
            }, timeout);
        });
    }

    async _findElement(field) {
        return this._findElementSync(field);
    }

    _findElementSync(field) {
        // Try selector first
        if (field.selector) {
            const el = document.querySelector(field.selector);
            if (el) return el;
        }

        // Try containerSelector for Google Forms
        if (field.containerSelector) {
            const container = document.querySelector(field.containerSelector);
            if (container) {
                const input = container.querySelector(
                    'input[type="text"], input[type="email"], input[type="number"], textarea, [role="textbox"]'
                );
                if (input) return input;
            }
        }

        return null;
    }

    _isVisible(element) {
        if (!element) return false;

        const style = window.getComputedStyle(element);
        if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
            return false;
        }

        const rect = element.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0;
    }

    _isInteractable(element) {
        if (!element) return false;
        return !element.disabled && !element.readOnly;
    }

    async _clickElement(element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        await this._delay(50);
        element.click();
        await this._delay(50);
    }

    _dispatchEvents(element, eventTypes) {
        eventTypes.forEach(type => {
            const event = new Event(type, { bubbles: true, cancelable: true });
            element.dispatchEvent(event);
        });
    }

    _matchOption(options, answer) {
        const normalizedAnswer = this._normalizeText(answer);
        let best = null;
        let bestScore = 0;

        options.forEach(option => {
            const score = this._scoreTextMatch(
                normalizedAnswer,
                this._normalizeText(option.label)
            );
            if (score > bestScore) {
                bestScore = score;
                best = option;
            }
        });

        return bestScore >= 0.4 ? best : null;
    }

    _fuzzyMatch(a, b) {
        if (!a || !b) return false;
        const aNorm = String(a).toLowerCase().trim();
        const bNorm = String(b).toLowerCase().trim();
        return aNorm.includes(bNorm) || bNorm.includes(aNorm) || aNorm === bNorm;
    }

    _normalizeText(text) {
        return (text || '')
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, ' ')
            .trim();
    }

    _scoreTextMatch(a, b) {
        if (!a || !b) return 0;
        if (a === b) return 1;
        if (a.includes(b) || b.includes(a)) return 0.9;

        const aTokens = a.split(' ').filter(Boolean);
        const bTokens = b.split(' ').filter(Boolean);
        if (aTokens.length === 0 || bTokens.length === 0) return 0;

        const overlap = aTokens.filter(token => bTokens.includes(token)).length;
        return overlap / Math.max(aTokens.length, bTokens.length);
    }

    _splitMultiAnswer(answer) {
        if (!answer) return [];
        if (Array.isArray(answer)) return answer;
        return String(answer)
            .split(/,|;| and /i)
            .map(part => part.trim())
            .filter(Boolean);
    }

    _getPossibleLabels(element) {
        const labels = [];

        if (element.value) labels.push(element.value);

        const ariaLabel = element.getAttribute('aria-label');
        if (ariaLabel) labels.push(ariaLabel);

        const parentText = element.parentElement?.textContent?.trim();
        if (parentText) labels.push(parentText);

        if (element.id) {
            const labelElement = document.querySelector(`label[for="${CSS.escape(element.id)}"]`);
            if (labelElement) {
                labels.push(labelElement.textContent?.trim());
            }
        }

        return labels.filter(Boolean);
    }

    _delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * Get summary of results
     */
    getSummary() {
        const successful = this.results.filter(r => r.status === 'success').length;
        const failed = this.results.filter(r => r.status === 'error').length;
        const total = this.results.length;

        return {
            total,
            successful,
            failed,
            successRate: total > 0 ? (successful / total * 100).toFixed(1) : 0,
            results: this.results
        };
    }

    /**
     * Get failed fields for retry
     */
    getFailedFields() {
        return this.results
            .filter(r => r.status === 'error')
            .map(r => ({
                draftId: r.draftId,
                label: r.label,
                error: r.error
            }));
    }
}
