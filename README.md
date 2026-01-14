# Populate - AI Form Filler

![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)
![License](https://img.shields.io/badge/license-Proprietary-red.svg)
![Chrome](https://img.shields.io/badge/chrome-extension-green.svg)

**The first AI assistant that *sees* your forms.** Chat, upload files, or just talk. Populate handles the rest.

---

## ✨ Features

- **🎤 Voice Input** - Speak naturally, AI transcribes and fills
- **📁 File Upload** - PDFs, CSVs, images, Excel files
- **👁️ Visual Context** - AI "sees" your form for accurate mapping  
- **🤖 Model Agnostic** - Works with Gemini, Claude, or OpenAI
- **⚡ Smart Mapping** - Automatically matches your data to form fields
- **🌐 Universal** - Works on Salesforce, Google Forms, NetSuite, and more

---

## 🚀 Quick Start

### For Users

#### 1. Install the Extension

**Option A: Chrome Web Store** (Coming Soon)
- Visit Chrome Web Store
- Click "Add to Chrome"
- Done!

**Option B: Manual Installation** (Current)
1. Download the [latest release](https://github.com/yourname/populate/releases)
2. Extract the ZIP file
3. Open Chrome → `chrome://extensions/`
4. Enable **Developer mode** (top right)
5. Click **Load unpacked**
6. Select the `dist/` folder

📖 **Detailed instructions**: [Installation Guide](docs/guides/INSTALLATION_GUIDE.md)

#### 2. Get Your (Free) API Key

Populate uses AI providers. Start with **Gemini** (100% FREE):

1. Visit [Google AI Studio](https://aistudio.google.com/app/apikey)
2. Create API key (takes 30 seconds)
3. Paste into Populate settings

📖 **API setup guide**: [API Keys Guide](docs/guides/API_KEYS.md)

#### 3. Start Filling Forms!

Open any form → Click Populate icon → Speak, upload, or paste → Fill!

📖 **Full usage guide**: [User Guide](docs/guides/USER_GUIDE.md)

---

### For Developers

#### Build from Source

```bash
# Clone repository
git clone https://github.com/yourname/populate.git
cd populate

# Install dependencies
npm install

# Build extension
npm run build

# Load dist/ folder in Chrome as unpacked extension
```

📖 **Build instructions**: [Build Guide](docs/deployment/BUILD.md)

#### Run Tests

```bash
npm test              # Run all tests
npm run test:coverage # Coverage report
```

---

## 📚 Documentation

### User Documentation
- **[Installation Guide](docs/guides/INSTALLATION_GUIDE.md)** - How to install the extension
- **[User Guide](docs/guides/USER_GUIDE.md)** - How to use all features
- **[API Keys Guide](docs/guides/API_KEYS.md)** - Setting up Gemini/Claude/OpenAI

### Developer Documentation  
- **[Architecture](docs/technical/ARCHITECTURE.md)** - System design and data flow
- **[How It Works](docs/technical/HOW_IT_WORKS.md)** - Technical deep dive
- **[Testing Guide](docs/technical/TESTING_GUIDE.md)** - Testing procedures
- **[Debugging](docs/technical/DEBUGGING.md)** - Troubleshooting guide

### Deployment
- **[Build Guide](docs/deployment/BUILD.md)** - Building and packaging
- **[Deployment Checklist](docs/deployment/DEPLOYMENT_CHECKLIST.md)** - Pre-launch checklist

📖 **[Full documentation index](docs/README.md)**

---

## 🛠️ Tech Stack

- **Frontend**: React 19, Tailwind CSS 4
- **Build**: Vite 7
- **AI Models**: Gemini 1.5, Claude 3.5, GPT-4
- **Architecture**: Chrome Extension Manifest V3
- **Testing**: Vitest

---

## 🌐 Browser Support

| Browser | Support | Notes |
|---------|---------|-------|
| Chrome  | ✅ Full | Primary target |
| Edge    | ✅ Full | Chromium-based |
| Brave   | ✅ Full | Chromium-based |
| Firefox | ⚠️ Partial | Limited testing |
| Safari  | ❌ No  | Different extension API |

---

## 📦 Project Structure

```
populate/
├── src/                    # Source code
│   ├── App.jsx            # Main React component
│   ├── background/        # Service worker
│   ├── content/           # Content scripts
│   └── lib/               # Utilities & AI integration
├── dist/                   # Built extension (gitignored)
├── docs/                   # Documentation
├── landing-page/          # Marketing website
├── tests/                 # Test files
└── manifest.json          # Extension manifest
```

---

## 🤝 Contributing

Contributions welcome! Please read our contributing guidelines first.

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📝 License

Proprietary - See LICENSE file for details.

For commercial licensing inquiries: [contact@populate.ai](mailto:contact@populate.ai)

---

## 🔗 Links

- **Website**: [populate.ai](https://populate.ai)
- **Documentation**: [docs/](docs/)
- **Issues**: [GitHub Issues](https://github.com/yourname/populate/issues)
- **Changelog**: [CHANGELOG.md](CHANGELOG.md)

---

## 📧 Support

- **Questions**: See [User Guide](docs/guides/USER_GUIDE.md)
- **Bugs**: [Open an issue](https://github.com/yourname/populate/issues)
- **Email**: [support@populate.ai](mailto:support@populate.ai)

---

**Made with ❤️ for people who hate data entry**
