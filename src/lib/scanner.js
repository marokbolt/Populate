/**
 * Shadow DOM Scanner
 * Recursively scans the DOM, including Shadow Roots and Iframes,
 * to find form fields.
 */

export const scanFormSchema = (root = document) => {
    if (isGoogleFormsPage()) {
        return extractGoogleFormsSchema(root);
    }
    return scanFormFields(root);
};

export const scanFormFields = (root = document) => {
    const fields = [];
    const processedRoots = new Set();
    const radioGroups = new Map(); // Track radio button groups

    const traverse = (element) => {
        if (!element || processedRoots.has(element)) return;

        // Check if it's an input field we care about
        if (isInputField(element)) {
            const fieldInfo = extractFieldInfo(element);
            if (fieldInfo) {
                // For radio buttons, group them by name
                if (fieldInfo.type === 'radio' && element.name) {
                    if (!radioGroups.has(element.name)) {
                        radioGroups.set(element.name, {
                            ...fieldInfo,
                            name: element.name,
                            options: []
                        });
                        fields.push(radioGroups.get(element.name));
                    }
                    // Add this option to the group with improved label extraction
                    const group = radioGroups.get(element.name);

                    // Try multiple strategies to find the option label
                    let optionLabel = '';

                    // 1. aria-label attribute
                    if (element.getAttribute('aria-label')) {
                        optionLabel = element.getAttribute('aria-label').trim();
                    }

                    // 2. Associated label element
                    if (!optionLabel && element.id) {
                        const labelElement = document.querySelector(`label[for="${CSS.escape(element.id)}"]`);
                        if (labelElement) {
                            optionLabel = labelElement.textContent.trim();
                        }
                    }

                    // 3. Parent label element
                    if (!optionLabel) {
                        const parentLabel = element.closest('label');
                        if (parentLabel) {
                            // Clone and remove the input to get clean label text
                            const clone = parentLabel.cloneNode(true);
                            const inputs = clone.querySelectorAll('input, textarea, select');
                            inputs.forEach(inp => inp.remove());
                            optionLabel = clone.textContent.trim();
                        }
                    }

                    // 4. Next sibling text
                    if (!optionLabel && element.nextSibling) {
                        const nextText = element.nextSibling.textContent || '';
                        if (nextText.trim()) {
                            optionLabel = nextText.trim();
                        }
                    }

                    // 5. Parent element text (filter out other radio buttons' text)
                    if (!optionLabel) {
                        const parent = element.parentElement;
                        if (parent) {
                            const clone = parent.cloneNode(true);
                            // Remove all child inputs except the target
                            const inputs = Array.from(clone.querySelectorAll('input[type="radio"]'));
                            inputs.forEach(inp => {
                                if (inp !== element) {
                                    inp.remove();
                                }
                            });
                            const text = clone.textContent.trim();
                            if (text) {
                                optionLabel = text;
                            }
                        }
                    }

                    // 6. Value attribute as last resort
                    if (!optionLabel) {
                        optionLabel = element.value || '';
                    }

                    group.options.push({
                        value: element.value || optionLabel,
                        label: optionLabel,
                        checked: element.checked,
                        element: element
                    });
                } else {
                    fields.push(fieldInfo);
                }
            }
        }

        // Recurse into children
        let child = element.firstElementChild;
        while (child) {
            traverse(child);
            child = child.nextElementSibling;
        }

        // Recurse into Shadow DOM
        if (element.shadowRoot) {
            processedRoots.add(element.shadowRoot);
            traverse(element.shadowRoot);
        }

        // Recurse into Iframes (if accessible)
        if (element.tagName === 'IFRAME') {
            try {
                const iframeDoc = element.contentDocument || element.contentWindow?.document;
                if (iframeDoc) {
                    traverse(iframeDoc);
                }
            } catch (e) {
                // Cross-origin iframe, cannot access - silently skip
                // This is expected behavior for security reasons
            }
        }
    };

    traverse(root);
    return fields;
};

const isGoogleFormsPage = () => {
    return window.location.hostname.includes('docs.google.com') &&
        window.location.pathname.includes('/forms/');
};

const extractGoogleFormsSchema = (root = document) => {
    const fields = [];
    const questionNodes = Array.from(root.querySelectorAll(
        '.freebirdFormviewerComponentsQuestionBaseRoot, .Qr7Oae, [role="listitem"]'
    ));

    questionNodes.forEach((container) => {
        const question = findGoogleFormsQuestion(container);
        if (!question) return;

        const radioOptions = Array.from(container.querySelectorAll('[role="radio"]'));
        const checkboxOptions = Array.from(container.querySelectorAll('[role="checkbox"]'));
        const textInput = container.querySelector('input[type="text"], input[type="email"], input[type="number"], textarea, [role="textbox"]');

        const containerSelector = buildUniqueSelector(container);

        if (radioOptions.length > 0) {
            fields.push({
                id: `gf-${fields.length}`,
                label: question,
                type: 'radio',
                containerSelector,
                options: radioOptions.map((option, index) => buildGoogleOption(option, container, index))
            });
            return;
        }

        if (checkboxOptions.length > 0) {
            fields.push({
                id: `gf-${fields.length}`,
                label: question,
                type: 'checkbox',
                containerSelector,
                options: checkboxOptions.map((option, index) => buildGoogleOption(option, container, index))
            });
            return;
        }

        if (textInput) {
            const tagName = textInput.tagName.toLowerCase();
            const inputType = tagName === 'textarea' ? 'textarea' : (textInput.getAttribute('type') || 'text');
            fields.push({
                id: `gf-${fields.length}`,
                label: question,
                type: inputType,
                selector: buildUniqueSelector(textInput),
                containerSelector
            });
        }
    });

    return fields;
};

const findGoogleFormsQuestion = (container) => {
    const titleEl = container.querySelector(
        '[role="heading"], .M7eMe, .M77dve, .freebirdFormviewerComponentsQuestionBaseTitle, label:not([for])'
    );
    const text = cleanLabel(titleEl?.innerText || '');
    if (!text || text.length < 3 || text.length > 200) return '';
    return text;
};

const buildGoogleOption = (option, container, index) => {
    const label = cleanLabel(
        option.getAttribute('aria-label') ||
        option.getAttribute('data-value') ||
        option.textContent ||
        ''
    );
    const selector = buildUniqueSelector(option);
    const otherInput = option.querySelector('input[type="text"], textarea');
    const otherInputSelector = otherInput ? buildUniqueSelector(otherInput) : '';

    return {
        label,
        selector,
        index,
        otherInputSelector
    };
};

const isInputField = (el) => {
    if (!el || !el.tagName) return false;

    const tagName = el.tagName.toLowerCase();
    const type = el.getAttribute('type')?.toLowerCase() || '';

    if (tagName === 'input' && !['hidden', 'submit', 'button', 'image', 'reset'].includes(type)) return true;
    if (tagName === 'textarea' || tagName === 'select') return true;
    if (el.getAttribute('contenteditable') === 'true') return true;

    // Custom components often have roles
    const role = el.getAttribute('role')?.toLowerCase() || '';
    if (['textbox', 'combobox', 'checkbox', 'radio', 'listbox', 'searchbox'].includes(role)) return true;

    // Custom dropdown components (Material-UI, React Select, etc.)
    const ariaHasPopup = el.getAttribute('aria-haspopup')?.toLowerCase() || '';
    if (['listbox', 'true', 'menu'].includes(ariaHasPopup)) return true;

    // Check for common custom component class patterns
    const className = el.className || '';
    if (typeof className === 'string') {
        const customComponentPatterns = [
            'select', 'dropdown', 'combobox', 'autocomplete',
            'MuiSelect', 'ant-select', 'react-select'
        ];
        if (customComponentPatterns.some(pattern => className.includes(pattern))) {
            // But exclude buttons and non-interactive elements
            if (!['button', 'a'].includes(tagName) || role === 'combobox' || ariaHasPopup) {
                return true;
            }
        }
    }

    return false;
};

const extractFieldInfo = (el) => {
    if (!el || !el.tagName) return null;

    const rect = el.getBoundingClientRect();
    const tagName = el.tagName.toLowerCase();
    const label = findLabel(el);
    const role = el.getAttribute('role')?.toLowerCase() || '';
    const ariaHasPopup = el.getAttribute('aria-haspopup')?.toLowerCase() || '';

    // Determine field type
    let fieldType = el.getAttribute('type') || 'text';

    if (tagName === 'textarea') {
        fieldType = 'textarea';
    } else if (tagName === 'select') {
        fieldType = 'select';
    } else if (role === 'combobox' || role === 'listbox' || ['listbox', 'true', 'menu'].includes(ariaHasPopup)) {
        fieldType = 'select';
    } else if (role === 'textbox' || role === 'searchbox') {
        fieldType = 'text';
    } else if (role === 'checkbox') {
        fieldType = 'checkbox';
    } else if (role === 'radio') {
        fieldType = 'radio';
    }

    return {
        id: el.id || Math.random().toString(36).substr(2, 9),
        tagName: tagName,
        type: fieldType,
        label,
        placeholder: el.getAttribute('placeholder') || el.getAttribute('aria-placeholder') || '',
        value: el.value || el.innerText || '',
        name: el.getAttribute('name') || '',
        rect: {
            top: rect.top + window.scrollY,
            left: rect.left + window.scrollX,
            width: rect.width,
            height: rect.height
        },
        selector: getSelector(el)
    };
};

const findLabel = (el) => {
    const groupLabel = findGroupLabel(el);

    // 1. Check for <label for="...">
    if (el.id) {
        const label = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
        if (label) {
            const cleaned = cleanLabel(label.innerText);
            if (!isGenericLabel(cleaned)) return cleaned;
        }
    }

    // 2. Check for parent <label>
    const parentLabel = el.closest('label');
    if (parentLabel) {
        // Remove the input's own text from the label
        const clone = parentLabel.cloneNode(true);
        const input = clone.querySelector('input, textarea, select');
        if (input) input.remove();
        const cleaned = cleanLabel(clone.innerText);
        if (!isGenericLabel(cleaned)) return cleaned;
    }

    // 3. Check for aria-label or aria-labelledby
    const ariaLabel = el.getAttribute('aria-label');
    if (ariaLabel) {
        const cleaned = cleanLabel(ariaLabel);
        if (!isGenericLabel(cleaned)) return cleaned;
    }

    const labelledBy = el.getAttribute('aria-labelledby');
    if (labelledBy) {
        const labelEl = document.getElementById(labelledBy);
        if (labelEl) {
            const cleaned = cleanLabel(labelEl.innerText);
            if (!isGenericLabel(cleaned)) return cleaned;
        }
    }

    // 4. For radio buttons, try to find the group label
    if (el.type === 'radio' && el.name) {
        if (groupLabel) return groupLabel;

        // Look for fieldset/legend
        const fieldset = el.closest('fieldset');
        if (fieldset) {
            const legend = fieldset.querySelector('legend');
            if (legend) return cleanLabel(legend.innerText);
        }

        // Look for a common parent with heading/label
        const radioGroup = el.closest('[role="radiogroup"]');
        if (radioGroup) {
            const groupLabel = radioGroup.getAttribute('aria-label');
            if (groupLabel) return cleanLabel(groupLabel);

            // Look for heading before the radiogroup
            const heading = radioGroup.previousElementSibling;
            if (heading && /^H[1-6]$/.test(heading.tagName)) {
                return cleanLabel(heading.innerText);
            }
        }

        // Look for a common container and find its label
        let container = el.parentElement;
        while (container && container !== document.body) {
            // Check if this container has siblings that look like labels
            const prevSibling = container.previousElementSibling;
            if (prevSibling) {
                const text = prevSibling.innerText?.trim();
                if (text && text.length > 2 && text.length < 200) {
                    return cleanLabel(text);
                }
            }

            // Check for heading inside or before container
            const heading = container.querySelector('h1, h2, h3, h4, h5, h6, legend, [role="heading"]');
            if (heading) {
                return cleanLabel(heading.innerText);
            }

            container = container.parentElement;
        }
    }

    // 4b. Use group/question label when available for complex forms
    if (groupLabel) return groupLabel;

    // 5. Check for nearby text (previous siblings)
    let prev = el.previousElementSibling;
    let attempts = 0;
    while (prev && attempts < 3) {
        const text = prev.innerText?.trim();
        if (text && text.length > 0) {
            // Avoid very long text blocks or very short single chars
            if (text.length > 2 && text.length < 200) {
                return cleanLabel(text);
            }
        }
        prev = prev.previousElementSibling;
        attempts++;
    }

    // 6. Look at parent's previous siblings
    const parent = el.parentElement;
    if (parent) {
        let parentPrev = parent.previousElementSibling;
        if (parentPrev) {
            const text = parentPrev.innerText?.trim();
            if (text && text.length > 2 && text.length < 200) {
                return cleanLabel(text);
            }
        }
    }

    return '';
};

const findGroupLabel = (el) => {
    const entryRoot = el.closest(
        '[role="listitem"], .Qr7Oae, .freebirdFormviewerComponentsQuestionBaseRoot, .field, .form-group'
    );
    if (!entryRoot) return '';

    const titleEl = entryRoot.querySelector(
        '[role="heading"], .M77dve, legend, label:not([for])'
    );
    if (!titleEl) return '';

    const text = cleanLabel(titleEl.innerText);
    if (!text || text.length < 3 || text.length > 200) return '';
    return text;
};

const isGenericLabel = (label) => {
    if (!label) return true;
    const normalized = label.toLowerCase();
    return [
        'your answer',
        'short answer',
        'long answer',
        'answer',
        'response',
        'text',
        'email',
        'name'
    ].includes(normalized);
};

const cleanLabel = (text) => {
    if (!text) return '';
    return text
        .trim()
        .replace(/\s+/g, ' ') // Normalize whitespace
        .replace(/\*$/, '') // Remove trailing asterisks (required field markers)
        .replace(/:\s*$/, '') // Remove trailing colons
        .trim();
};

const getSelector = (el) => {
    if (el.id) return `#${CSS.escape(el.id)}`;
    let selector = el.tagName.toLowerCase();
    if (el.className && typeof el.className === 'string') {
        selector += '.' + el.className.trim().split(/\s+/).join('.');
    }
    return selector;
};

const buildUniqueSelector = (el) => {
    if (!el || el.nodeType !== 1) return '';
    if (el.id) return `#${CSS.escape(el.id)}`;

    const parts = [];
    let current = el;
    while (current && current.nodeType === 1 && current !== document.body) {
        let selector = current.tagName.toLowerCase();
        if (current.className && typeof current.className === 'string') {
            const classList = current.className.trim().split(/\s+/).slice(0, 2);
            if (classList.length > 0) {
                selector += `.${classList.join('.')}`;
            }
        }

        const parent = current.parentElement;
        if (parent) {
            const siblings = Array.from(parent.children).filter(child => child.tagName === current.tagName);
            const index = siblings.indexOf(current) + 1;
            selector += `:nth-of-type(${index})`;
        }

        parts.unshift(selector);
        current = current.parentElement;
    }

    return parts.join(' > ');
};
