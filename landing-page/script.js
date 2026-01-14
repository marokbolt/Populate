document.addEventListener('DOMContentLoaded', () => {
    initScrollReveal();
    startHeroSimulation();

    // Restart on click
    const container = document.getElementById('hero-visual-container');
    if (container) {
        container.style.cursor = 'pointer';
        container.title = "Click to restart animation";
        container.addEventListener('click', () => {
            resetAnimation();
            startHeroSimulation();
        });
    }
});

// --- Scroll Reveal ---
function initScrollReveal() {
    const reveals = document.querySelectorAll('.reveal, .reveal-nav, .reveal-hero');
    const observerOptions = {
        threshold: 0.1,
        rootMargin: "0px 0px -50px 0px"
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('active');
                observer.unobserve(entry.target);
            }
        });
    }, observerOptions);

    reveals.forEach(el => observer.observe(el));
}

// --- Hero Simulation Logic ---
let animationTimeouts = [];

function resetAnimation() {
    // Clear all scheduled timers
    animationTimeouts.forEach(t => clearTimeout(t));
    animationTimeouts = [];

    // Reset DOM elements
    document.querySelector('.form-slide-content')?.classList.remove('scroll-active');

    document.querySelectorAll('.input-field').forEach(el => {
        el.textContent = '';
        el.classList.remove('active');
    });

    const aiStatus = document.querySelector('.ai-status');
    if (aiStatus) {
        aiStatus.classList.remove('visible');
        const span = document.getElementById('ai-status-text');
        if (span) span.textContent = 'Extracting data...';

        const spinner = document.querySelector('.spinner');
        if (spinner) {
            spinner.style.borderColor = "";
            spinner.style.animation = "";
        }
    }

    const contextName = document.getElementById('context-name');
    if (contextName) contextName.textContent = 'invoice_rajeev';
}

function startHeroSimulation() {
    const aiStatus = document.querySelector('.ai-status');
    const statusText = document.getElementById('ai-status-text');

    // Map data-target to elements
    const fields = {};
    document.querySelectorAll('.input-field').forEach(el => {
        if (el.dataset.target) fields[el.dataset.target] = el;
    });

    // --- Timeline ---

    // 1.0s: Show "Extracting..."
    animationTimeouts.push(setTimeout(() => {
        if (aiStatus) aiStatus.classList.add('visible');
    }, 1000));

    // 2.0s: Start Filling Invoice Data
    animationTimeouts.push(setTimeout(() => {
        if (fields.name) typeField(fields.name, "Rajeev Kumar", 800);
    }, 2000));

    animationTimeouts.push(setTimeout(() => {
        if (fields.address) typeField(fields.address, "123 Market St, SF, CA", 1000);
    }, 3000));

    animationTimeouts.push(setTimeout(() => {
        if (fields.date) typeField(fields.date, "14 Jan 2026", 600);
        if (fields.amount) typeField(fields.amount, "$450.00", 600);
    }, 4200));

    // 6.5s: Switch Context
    animationTimeouts.push(setTimeout(() => {
        // Trigger Scroll
        const slideContent = document.querySelector('.form-slide-content');
        if (slideContent) slideContent.classList.add('scroll-active');

        // Update Context Label
        const ctx = document.getElementById('context-name');
        if (ctx) {
            ctx.style.opacity = '0';
            setTimeout(() => {
                ctx.textContent = 'prescription_details_rajeev';
                ctx.style.opacity = '1';
            }, 300);
        }

        if (statusText) statusText.textContent = 'Switching context...';

    }, 6500));

    // 8.0s: Fill Prescription Data
    animationTimeouts.push(setTimeout(() => {
        if (statusText) statusText.textContent = 'Extracting data...';
        if (fields.patient_id) typeField(fields.patient_id, "PT-89921", 800);
    }, 8000));

    animationTimeouts.push(setTimeout(() => {
        if (fields.medication) typeField(fields.medication, "Amoxicillin 500mg", 1000);
    }, 9000));

    animationTimeouts.push(setTimeout(() => {
        if (fields.dosage) typeField(fields.dosage, "1 Tablet", 600);
        if (fields.frequency) typeField(fields.frequency, "BID x 7 Days", 800);
    }, 10500));

    // 12.0s: Finish
    animationTimeouts.push(setTimeout(() => {
        if (statusText) statusText.textContent = "Form Filled";
        const spinner = document.querySelector('.spinner');
        if (spinner) {
            spinner.style.borderColor = "#10b981"; // Green
            spinner.style.animation = "none";
        }
    }, 12000));
}

// --- Typewriter Helper ---
function typeField(element, text, duration) {
    if (!element) return;
    element.classList.add('active'); // blinking cursor
    let start = null;

    function step(timestamp) {
        if (!start) start = timestamp;
        const progress = Math.min((timestamp - start) / duration, 1);
        const charIndex = Math.floor(progress * text.length);
        element.textContent = text.substring(0, charIndex);

        if (progress < 1) {
            window.requestAnimationFrame(step);
        } else {
            element.classList.remove('active'); // stop blinking
        }
    }

    window.requestAnimationFrame(step);
}

// --- Interactive Deep Dive ---
document.addEventListener('DOMContentLoaded', () => {
    const overlay = document.getElementById('interaction-overlay');
    const closeBtn = document.querySelector('.close-overlay');
    const stage = document.getElementById('animation-stage');
    const titleEl = document.getElementById('anim-title');
    const descEl = document.getElementById('anim-desc');
    const cards = document.querySelectorAll('.info-card');

    const sequences = [
        {
            title: "Universal Ingestion",
            desc: "Drag & drop complex logistics invoices.",
            run: () => {
                stage.innerHTML = `
                    <div class="ingest-stage">
                        <div class="central-hub">
                            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#00e08f" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                        </div>
                        <div class="flying-file file-1" style="--tx: 80px; --ty: 50px">📄</div>
                        <div class="flying-file file-2" style="--tx: -80px; --ty: 40px">📊</div>
                        <div class="flying-file file-3" style="--tx: 0px; --ty: -60px">🖼️</div>
                    </div>
                `;
            }
        },
        {
            title: "Deep Analysis",
            desc: "Identifying dense data tables in a freight bill.",
            run: () => {
                stage.innerHTML = `
                    <div class="doc-scan-container">
                        <div class="scan-bar"></div>
                        
                        <div class="doc-header">FREIGHT BILL</div>
                        
                        <div class="doc-section">
                            <div class="doc-row"><strong>BOL #:</strong> 99281-X</div>
                            <div class="doc-row"><strong>Date:</strong> 15 JAN 2026</div>
                        </div>

                        <div class="doc-divider"></div>

                        <div class="doc-section">
                            <div class="doc-row small">SHIPPER: ACME GLOBAL</div>
                            <div class="doc-row small">CONSIGNEE: RAJEEV K.</div>
                        </div>

                        <div class="doc-section">
                            <div class="doc-table-head">
                                <span>ITEM</span><span>WGT</span><span>CLS</span>
                            </div>
                            <div class="doc-table-row">
                                <span>Elec. Motors</span><span>1,250</span><span>85</span>
                            </div>
                            <div class="doc-table-row">
                                <span>Spare Parts</span><span>450</span><span>70</span>
                            </div>
                        </div>

                        <!-- Highlights -->
                        <div class="highlight-box" style="top:45px; right:20px; width:100px; height:20px; animation-delay:0.5s"></div>
                        <div class="highlight-box" style="top:175px; left:90px; width:50px; height:20px; animation-delay:1.5s"></div>
                    </div>
                `;
            }
        },
        {
            title: "Smart Mapping",
            desc: "Connecting source fields to your destination schema.",
            run: () => {
                stage.innerHTML = `
                    <div class="map-container">
                        <div class="map-col">
                            <div class="map-item source">Bill Of Lading<div class="map-connector" style="animation-delay:0.2s"></div></div>
                            <div class="map-item source">Weight (kg)<div class="map-connector" style="animation-delay:0.6s"></div></div>
                            <div class="map-item source">Port: Hamburg<div class="map-connector" style="animation-delay:1.0s"></div></div>
                        </div>
                        <div class="map-col">
                            <div class="map-item">Ref Number</div>
                            <div class="map-item">Total Weight</div>
                            <div class="map-item">Port Entry</div>
                        </div>
                    </div>
                `;
            }
        },
        {
            title: "Auto-Fill",
            desc: "Typing data into your ERP at superhuman speed.",
            run: () => {
                stage.innerHTML = `
                    <div class="fill-form type-mode">
                        <div class="fill-group">
                            <div class="fill-label">BOL NUMBER</div>
                            <div class="fill-input target-1"></div>
                        </div>
                        <div class="fill-group">
                            <div class="fill-label">TOTAL WEIGHT</div>
                            <div class="fill-input target-2"></div>
                        </div>
                        <div class="fill-group">
                            <div class="fill-label">PORT OF ENTRY</div>
                            <div class="fill-input target-3"></div>
                        </div>
                    </div>`;

                const f1 = stage.querySelector('.target-1');
                const f2 = stage.querySelector('.target-2');
                const f3 = stage.querySelector('.target-3');

                // Fast typing sequence
                setTimeout(() => typeField(f1, "BOL-99281", 300), 200);
                setTimeout(() => typeField(f2, "1,250 kg", 300), 700);
                setTimeout(() => typeField(f3, "Hamburg Port", 300), 1200);
            }
        }
    ];

    if (cards.length > 0 && overlay) {
        cards.forEach((card, index) => {
            card.addEventListener('click', () => {
                overlay.classList.add('active');
                if (sequences[index]) {
                    const seq = sequences[index];
                    titleEl.textContent = seq.title;
                    descEl.textContent = seq.desc;
                    seq.run();
                }
            });
        });

        closeBtn.addEventListener('click', () => {
            overlay.classList.remove('active');
            stage.innerHTML = '';
        });

        document.querySelector('.overlay-backdrop').addEventListener('click', () => {
            overlay.classList.remove('active');
            stage.innerHTML = '';
        });
    }
});
