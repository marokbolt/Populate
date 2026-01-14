/**
 * Populate - Ultimate Context Mapper
 * High-precision field detection and robust filling logic.
 */

(function () {
    if (document.getElementById('populate-root')) return;

    // XSS Sanitization utility - escapes HTML entities to prevent injection
    const sanitizeText = (str) => {
        if (str === null || str === undefined) return '';
        const text = String(str);
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    };

    const root = document.createElement('div');
    root.id = 'populate-root';
    document.body.appendChild(root);
    const shadow = root.attachShadow({ mode: 'open' });

    // Inject Styles
    const styleLinks = ['design-system.css', 'overlay.css'].map(file => {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = chrome.runtime.getURL(file);
        return link;
    });
    styleLinks.forEach(l => shadow.appendChild(l));

    const tray = document.createElement('div');
    tray.className = 'populate-tray';
    tray.innerHTML = `
        <div class="populate-header">
            <span style="font-size:11px; font-weight:700; letter-spacing:0.1em; color:var(--p-accent);">POPULATE</span>
            <div style="display:flex; gap:12px; align-items:center;">
                <button class="p-btn-secondary" id="p-settings-toggle" style="padding:4px 8px; font-size:14px;">⚙️</button>
                <button class="p-btn-secondary" id="p-close" style="padding:4px 8px;">✕</button>
            </div>
        </div>

        <div class="populate-content" id="p-main-container">
            <!-- SETUP -->
            <div id="p-view-setup" style="display:none;">
                <h4 style="margin:0 0 16px 0; font-size:14px;">Provider Settings</h4>
                <select id="p-input-provider" style="width:100%; padding:10px; margin-bottom:12px; border:1px solid var(--p-border); border-radius:6px;">
                    <option value="anthropic">Claude 3.5 Sonnet</option>
                    <option value="openai">GPT-4o</option>
                    <option value="gemini">Gemini 1.5 Flash</option>
                </select>
                <input type="password" id="p-input-key" placeholder="Paste API Key" style="width:100%; padding:10px; margin-bottom:16px; border:1px solid var(--p-border); border-radius:6px;">
                <button id="p-btn-save-config" class="p-btn" style="width:100%;">Save & Continue</button>
            </div>

            <!-- INPUT -->
            <div id="p-view-input">
                <div class="p-dropzone" id="p-dropzone">
                    <div style="font-size:20px; margin-bottom:8px;">📄</div>
                    <span id="p-drop-text">Drag files here or click to add context</span>
                </div>
                <div style="display:flex; gap:12px; align-items:flex-start;">
                    <button class="p-mic-btn" id="p-btn-mic" title="Voice Input">🎤</button>
                    <textarea class="p-textarea" id="p-input-chat" placeholder="Paste information or type instructions..." style="height:80px;"></textarea>
                </div>
                <div style="display:flex; justify-content:space-between; align-items:center; margin-top:24px;">
                    <div id="p-context-tally" style="font-family:var(--p-font-mono); font-size:10px; color:var(--p-text-muted);">0 PIECES OF CONTEXT</div>
                    <button class="p-btn" id="p-btn-analyze">Create Drafts</button>
                </div>
            </div>

            <!-- LOADING -->
            <div id="p-view-loading" style="display:none; text-align:center; padding:60px 0;">
                <div class="p-spinner" style="margin: 0 auto;"></div>
                <div style="margin-top:20px; font-size:13px; color:var(--p-text-muted);">Synthesizing knowledge...</div>
            </div>

            <!-- REVIEW -->
            <div id="p-view-review" style="display:none;">
                <div id="p-draft-list"></div>
                <div style="margin-top:32px;">
                    <button class="p-btn" id="p-btn-fill" style="width:100%;">Confirm & Fill Form</button>
                    <button id="p-btn-reset" class="p-btn-secondary" style="width:100%; margin-top:12px; border:none; text-decoration:underline; font-size:11px;">START OVER</button>
                </div>
            </div>
        </div>
    `;

    shadow.appendChild(tray);

    // --- State ---
    let accumulator = "";
    let fileCount = 0;
    let detectedFields = [];

    // --- DOM ---
    const views = {
        setup: shadow.getElementById('p-view-setup'),
        input: shadow.getElementById('p-view-input'),
        loading: shadow.getElementById('p-view-loading'),
        review: shadow.getElementById('p-view-review')
    };

    const ui = {
        chat: shadow.getElementById('p-input-chat'),
        dropzone: shadow.getElementById('p-dropzone'),
        dropText: shadow.getElementById('p-drop-text'),
        tally: shadow.getElementById('p-context-tally'),
        analyze: shadow.getElementById('p-btn-analyze'),
        drafts: shadow.getElementById('p-draft-list'),
        fill: shadow.getElementById('p-btn-fill'),
        reset: shadow.getElementById('p-btn-reset'),
        mic: shadow.getElementById('p-btn-mic'),
        settings: shadow.getElementById('p-settings-toggle'),
        close: shadow.getElementById('p-close'),
        save: shadow.getElementById('p-btn-save-config'),
        provider: shadow.getElementById('p-input-provider'),
        key: shadow.getElementById('p-input-key')
    };

    function showView(v) {
        Object.values(views).forEach(el => el.style.display = 'none');
        views[v].style.display = 'block';
    }

    function updateTally() {
        const textCount = ui.chat.value.trim().length > 0 ? 1 : 0;
        const total = fileCount + textCount;
        ui.tally.innerText = `${total} PIECE${total === 1 ? '' : 'S'} OF CONTEXT`;
    }

    // --- Logic ---
    async function init() {
        const config = await window.PopulateStorage.getConfig();
        if (!config.apiKey) showView('setup');
        updateTally();
    }
    init();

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

            // Intelligent Fusion: If we have a group label (Question) and a local label (Option), combine them.
            // e.g. Group: "Project Priority", Option: "High" -> "Project Priority [High]"
            // This helps the LLM distinguish "High" (Priority) from "High" (Altitude)
            let finalLabel = label;
            if (groupLabel && label && groupLabel !== label) {
                // Don't duplicate if they are very similar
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
                element: el,
                label: finalLabel,
                type: el.getAttribute('role') || el.type || el.tagName.toLowerCase()
            });
        }

        // Start scanning from the main document
        traverse(document);

        detectedFields = fields;
        return fields;
    }

    ui.analyze.onclick = async () => {
        const config = await window.PopulateStorage.getConfig();
        if (!config.apiKey) return showView('setup');

        showView('loading');
        const fields = deepScan();
        const ctx = (accumulator + "\n" + ui.chat.value).trim();

        try {
            // Get visual context
            const shot = await new Promise(res => chrome.runtime.sendMessage({ type: 'CAPTURE_SCREEN' }, res));
            const imgData = shot?.success ? shot.dataUrl : null;

            const raw = await window.synthesizeData(ctx, fields, imgData);
            const drafts = Array.isArray(raw) ? raw : (raw.drafts || raw.fields || Object.values(raw).find(v => Array.isArray(v)) || []);

            ui.drafts.innerHTML = '';
            if (drafts.length === 0) {
                ui.drafts.innerHTML = '<div style="font-size:12px; color:var(--p-text-muted); text-align:center; padding:20px;">No fields mapped. Try adding more context.</div>';
            }

            drafts.forEach(d => {
                const card = document.createElement('div');
                card.className = 'p-review-card';

                // Create elements safely using DOM methods to prevent XSS
                const labelDiv = document.createElement('div');
                labelDiv.className = 'p-review-label';
                labelDiv.textContent = d.label || '';

                const input = document.createElement('input');
                input.type = 'text';
                input.className = 'p-review-input';
                input.value = d.value || '';
                input.setAttribute('data-id', String(d.id));

                const sourceDiv = document.createElement('div');
                sourceDiv.className = 'p-review-source';
                sourceDiv.style.fontSize = '9px';
                sourceDiv.textContent = d.source || 'Matched via Vision';

                card.appendChild(labelDiv);
                card.appendChild(input);
                card.appendChild(sourceDiv);
                ui.drafts.appendChild(card);
            });
            showView('review');
        } catch (e) {
            alert("Error: " + e.message);
            showView('input');
        }
    };

    ui.fill.onclick = () => {
        const inputs = shadow.querySelectorAll('.p-review-input');
        inputs.forEach(inp => {
            const fid = parseInt(inp.getAttribute('data-id'));
            const field = detectedFields[fid];
            if (field && inp.value) {
                const el = field.element;
                const val = inp.value.trim();

                // Advanced Fill for Custom/ARIA Controls
                const role = el.getAttribute('role');

                if (role === 'radio' || role === 'checkbox' || el.type === 'radio' || el.type === 'checkbox') {
                    // Search for specific option within the question block (Google Forms style)
                    const container = el.closest('[role="listitem"], .Qr7Oae, .freebirdFormviewerComponentsQuestionBaseRoot');
                    if (container) {
                        const options = container.querySelectorAll('[role="radio"], [role="checkbox"], label');
                        let clicked = false;
                        options.forEach(opt => {
                            if (opt.innerText.toLowerCase().includes(val.toLowerCase()) && !clicked) {
                                opt.click(); clicked = true;
                            }
                        });
                    } else if (val.toLowerCase() === 'yes' || val.toLowerCase() === 'true' || val.includes(field.label.toLowerCase())) {
                        el.checked = true; el.click();
                    }
                } else if (el.tagName === 'SELECT') {
                    for (let o of el.options) {
                        if (o.text.toLowerCase().includes(val.toLowerCase()) || o.value.toLowerCase().includes(val.toLowerCase())) {
                            el.value = o.value; break;
                        }
                    }
                } else {
                    el.value = val;
                }

                ['input', 'change', 'blur', 'keydown', 'keyup'].forEach(n => {
                    el.dispatchEvent(new Event(n, { bubbles: true }));
                });

                if (el.getAttribute('contenteditable') === 'true') {
                    el.innerText = val;
                }
            }
        });
        ui.fill.innerText = 'Success ✓';
        ui.fill.style.background = '#10B981';
        setTimeout(() => root.remove(), 1500);
    };

    ui.dropzone.ondrop = async (e) => {
        e.preventDefault();
        ui.dropzone.classList.remove('active');
        const files = Array.from(e.dataTransfer.files);
        for (const f of files) {
            const t = await f.text();
            accumulator += `\n--- SOURCE: ${f.name} ---\n${t}\n`;
            fileCount++;
        }
        ui.dropText.innerText = `${fileCount} file${fileCount === 1 ? '' : 's'} loaded`;
        updateTally();
    };
    ui.dropzone.ondragover = (e) => { e.preventDefault(); ui.dropzone.classList.add('active'); };
    ui.dropzone.ondragleave = () => ui.dropzone.classList.remove('active');

    ui.chat.oninput = updateTally;
    ui.reset.onclick = () => { accumulator = ""; fileCount = 0; ui.chat.value = ""; ui.dropText.innerText = "Drag files here or click to add context"; updateTally(); showView('input'); };
    ui.close.onclick = () => root.remove();
    ui.settings.onclick = () => showView('setup');
    ui.save.onclick = async () => {
        await window.PopulateStorage.setConfig({ provider: ui.provider.value, apiKey: ui.key.value });
        showView('input');
    };

    ui.mic.onclick = () => {
        if (!('webkitSpeechRecognition' in window)) return;
        const rec = new webkitSpeechRecognition();
        rec.onstart = () => ui.mic.classList.add('active');
        rec.onend = () => ui.mic.classList.remove('active');
        rec.onresult = (e) => { ui.chat.value += (ui.chat.value ? ' ' : '') + e.results[0][0].transcript; updateTally(); };
        rec.start();
    };

})();
