import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import '../styles/index.css';

const ID = 'prism-ai-root';

const init = () => {
    const existing = document.getElementById(ID);
    if (existing) {
        // Toggle visibility
        const inner = existing.shadowRoot?.getElementById('prism-root-inner');
        if (inner) {
            inner.classList.toggle('prism-hidden');
        }
        return;
    }

    const container = document.createElement('div');
    container.id = ID;
    const shadowRoot = container.attachShadow({ mode: 'open' });

    const reactRoot = document.createElement('div');
    reactRoot.id = 'prism-root-inner';
    shadowRoot.appendChild(reactRoot);

    // Inject CSS into Shadow DOM
    const styleLink = document.createElement('link');
    styleLink.rel = 'stylesheet';
    styleLink.href = chrome.runtime.getURL('assets/content.css');
    shadowRoot.appendChild(styleLink);

    document.body.appendChild(container);

    // Listen for close events
    window.addEventListener('PRISM_CLOSE', () => {
        reactRoot.classList.add('prism-hidden');
    });

    window.addEventListener('PRISM_TOGGLE', () => {
        reactRoot.classList.toggle('prism-hidden');
    });

    const root = ReactDOM.createRoot(reactRoot);
    root.render(
        <React.StrictMode>
            <App shadowRoot={shadowRoot} />
        </React.StrictMode>
    );
};

init();
