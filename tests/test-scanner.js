function deepScan() {
    const fields = [];
    const seen = new Set();

    // Recursive function to traverse Shadow DOMs
    function traverse(root) {
        // Broad query for native inputs AND custom ARIA controls
        const query = [
            'input:not([type="hidden"])',
            'textarea',
            'select',
            '[role="radio"]',
            '[role="checkbox"]',
            '[role="listbox"]',
            '[contenteditable="true"]'
        ].join(', ');

        // 1. Capture fields in the current root
        const elements = root.querySelectorAll(query);

        elements.forEach(el => processElement(el, root));

        // 2. Recursively check for Shadow Roots in ALL elements within this root
        const allElements = root.querySelectorAll('*');
        allElements.forEach(el => {
            if (el.shadowRoot) {
                traverse(el.shadowRoot);
            }
        });
    }

    function processElement(el, scope) {
        // Filter invisible or irrelevant elements (basic check)
        // Note: In Shadow DOM, offsetParent might be null, but getBoundingClientRect works
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;

        if (seen.has(el)) return;
        seen.add(el);

        let label = "";
        let groupLabel = "";

        // --- STRATEGY 1: Explicit Links (ARIA / For) ---

        // 1. aria-labelledby
        const ariaId = el.getAttribute('aria-labelledby');
        if (ariaId) {
            // Try to find ID in current scope first, then document
            const ariaEl = scope.getElementById ? scope.getElementById(ariaId) : document.getElementById(ariaId);
            if (ariaEl) groupLabel = ariaEl.innerText; // Often the main question
        }

        // 2. Standard Label 'for'
        if (!label && el.id && scope !== document) {
            // In Shadow DOM, label[for] must be in the same shadow root
            const l = scope.querySelector(`label[for="${el.id}"]`);
            if (l) label = l.innerText;
        } else if (!label && el.id) {
            const l = document.querySelector(`label[for="${el.id}"]`);
            if (l) label = l.innerText;
        }

        // --- STRATEGY 2: Structural / Contextual ---

        // 3. Closest wrapping label (Native)
        if (!label) {
            const l = el.closest('label');
            if (l) label = l.innerText;
        }

        // 4. Google Forms / Complex Structures (Question Title)
        // We look for a container that looks like a "Question Block"
        const entryRoot = el.closest('[role="listitem"], .Qr7Oae, .freebirdFormviewerComponentsQuestionBaseRoot, .field, .form-group');
        if (entryRoot) {
            const titleEl = entryRoot.querySelector('[role="heading"], .M77dve, label:not([for])');
            // If the found title is NOT the wrapper label we found earlier, it's likely the Group/Question Label
            if (titleEl && titleEl.innerText !== label) {
                groupLabel = titleEl.innerText;
            }
        }

        // 5. Fallback: Previous Sibling Text (often used loosely)
        if (!label && !groupLabel) {
            let parent = el.parentElement;
            let limit = 3; // Don't go too far
            while (parent && limit > 0) {
                // Look for immediate text containers above the field
                const siblings = Array.from(parent.children);
                const idx = siblings.indexOf(el);
                if (idx > 0) {
                    const prev = siblings[idx - 1];
                    if (['LABEL', 'SPAN', 'DIV', 'P', 'H6', 'H5'].includes(prev.tagName) && prev.innerText.length < 100) {
                        label = prev.innerText;
                        break;
                    }
                }
                parent = parent.parentElement;
                limit--;
            }
        }

        // Final Metadata Construction
        if (!label) label = el.placeholder || el.name || el.getAttribute('aria-label') || "";

        // Clean strings
        label = label.replace(/\s+/g, ' ').replace(/\*$/, '').trim();
        groupLabel = groupLabel.replace(/\s+/g, ' ').replace(/\*$/, '').trim();

        // Intelligent Fusion
        let finalLabel = label;
        if (groupLabel && label && groupLabel !== label) {
            if (!groupLabel.includes(label)) {
                finalLabel = `${groupLabel} [Option: ${label}]`;
            } else {
                finalLabel = groupLabel;
            }
        } else if (groupLabel) {
            finalLabel = groupLabel;
        }

        if (!finalLabel) finalLabel = `Field ${fields.length + 1}`;

        fields.push({
            id: fields.length,
            label: finalLabel,
            type: el.getAttribute('role') || el.type || el.tagName.toLowerCase()
        });
    }

    // Start scanning from the main document
    traverse(document);

    return fields;
}

console.log(JSON.stringify(deepScan(), null, 2));
