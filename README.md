# 🤖 AI Question Assistant - Chrome Extension

A Chrome extension that provides an AI-powered Q&A assistant using Google's Gemini API. Features a React-based popup UI and an overlay mode accessible via keyboard shortcut.

---

## 📁 Project Structure

```
chrome-extension/
├── backend/              # Express.js server (AI proxy)
├── extension/            # Production Chrome extension (build output)
└── UI/
    └── popup-react/      # React source code (development)
```

---

## 🏗️ Architecture Overview

### Backend (`/backend`)
Express.js server that proxies requests to Google's Gemini AI API, keeping the API key secure on the server side.

| File | Description |
|------|-------------|
| `server.js` | Main Express server with `/ask` (POST) and `/health` (GET) endpoints |
| `package.json` | Dependencies: express, cors, @google/generative-ai |
| `.env` | Environment variables (API_KEY, PORT) - **Create this file!** |

**API Endpoints:**
- `GET /health` - Health check endpoint
- `POST /ask` - Send a question, receive AI response

---

### Extension (`/extension`)
Production-ready Chrome extension files. **Do not edit directly** - these are generated from the React source.

| File | Description |
|------|-------------|
| `manifest.json` | Chrome MV3 manifest with permissions & keyboard shortcuts |
| `background.js` | Service worker handling keyboard shortcuts & AI requests |
| `content_script.js` | Injects overlay UI into webpages (Shadow DOM) |
| `content_style.css` | Minimal CSS for overlay host element |
| `popup.html` | Extension popup HTML (built from React) |
| `popup.js` | Minified React bundle |
| `popup.css` | Compiled TailwindCSS styles |

---

### UI Source (`/UI/popup-react`)
React source code for the extension popup and overlay.

| File/Folder | Description |
|-------------|-------------|
| `src/App.jsx` | Main popup component with chat, theme toggle |
| `src/main.jsx` | React entry point |
| `src/index.css` | TailwindCSS imports & CSS variables |
| `src/components/` | Reusable UI components |
| `src/hooks/` | Custom React hooks for chat & selection unlock |
| `public/` | Static extension files (manifest, background, content scripts) |
| `scripts/build-extension.js` | Build script that copies output to `/extension` |

**Components:**
- `Header.jsx` - App header with theme toggle
- `ChatMessage.jsx` - Message bubbles with Markdown rendering
- `ChatInput.jsx` - Auto-resizing textarea input
- `Loader.jsx` - Loading indicator
- `ResizeHandle.jsx` - Window resize handle

**Hooks:**
- `useChat.js` - Chat state management, chrome.storage persistence
- `useSelectionUnlock.js` - Bypass text selection restrictions

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- npm or yarn
- Google Gemini API key

### Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Create environment file
# Create a .env file with your API key (see .env.example)

# Start the server
npm start        # Production
npm run dev      # Development with auto-reload
```

### Frontend Setup (React Development)

```bash
cd UI/popup-react

# Install dependencies
npm install

# Start development server
npm run dev

# Build for Chrome extension
npm run build    # Outputs to /extension folder
```

---

## 🔄 Development Workflow

### Making Changes to the Extension UI

1. **Edit React source files** in `UI/popup-react/src/`
2. **Build the extension:**
   ```bash
   cd UI/popup-react
   npm run build
   ```
3. **Reload extension in Chrome:**
   - Go to `chrome://extensions`
   - Click the refresh icon on your extension

### Adding a New Component

1. Create component file: `UI/popup-react/src/components/MyComponent.jsx`
2. Import and use in `App.jsx` or other components
3. Run `npm run build` to compile
4. Test in Chrome

### Modifying Extension Core Files

Edit files in `UI/popup-react/public/`:
- `manifest.json` - Permissions, shortcuts, metadata
- `background.js` - Service worker logic
- `content_script.js` - Page overlay functionality
- `content_style.css` - Overlay styles

Then run `npm run build` to copy to `/extension`.

---

## 📦 Build Process

```
UI/popup-react/src/          npm run build          extension/
├── App.jsx ─────────────────────────────────────> popup.js (minified)
├── index.css ───────────────────────────────────> popup.css (compiled)
├── components/
└── hooks/

UI/popup-react/
├── index.html ──────────────────────────────────> popup.html
└── public/
    ├── manifest.json ───────────────────────────> manifest.json
    ├── background.js ───────────────────────────> background.js
    ├── content_script.js ───────────────────────> content_script.js
    └── content_style.css ───────────────────────> content_style.css
```

---

## 🌐 Git & Deployment Guide

### Repository Structure (Recommended: Monorepo)

Keep both backend and frontend in the same repository for easier management:

```
chrome-extension/
├── backend/           # Deploy to Railway/DigitalOcean
├── extension/         # .gitignore this (build output)
└── UI/popup-react/    # Push to GitHub (source code)
```

### .gitignore Setup

```gitignore
# Build output (can be regenerated)
extension/

# Dependencies
node_modules/

# Environment variables
.env
.env.local

# IDE
.vscode/
.idea/

# OS
.DS_Store
Thumbs.db
```

### Git Commands

```bash
# Initialize repository
git init
git add .
git commit -m "Initial commit"

# Push to GitHub
git remote add origin https://github.com/YOUR_USERNAME/chrome-extension.git
git branch -M main
git push -u origin main
```

### Deployment

**Backend (Railway/DigitalOcean):**
1. Connect your GitHub repo
2. Set root directory to `backend/`
3. Add environment variables (API_KEY)
4. Deploy automatically on push

**Extension:**
1. Run `npm run build` locally
2. Upload `/extension` folder to Chrome Web Store
3. Or load unpacked for development

---

## ⚙️ Environment Variables

### Backend (`.env`)

```env
# Google Gemini API Key
API_KEY=your_gemini_api_key_here

# Server Port (optional, defaults to 3000)
PORT=3000
```

### Frontend

Update the backend URL in `UI/popup-react/public/background.js` and `content_script.js`:

```javascript
// For local development
const BACKEND_URL = 'http://localhost:3000';

// For production (after deploying backend)
const BACKEND_URL = 'https://your-backend.railway.app';
```

---

## ✨ Features

- 🎨 **Dark/Light Theme** - Toggle between themes
- 💬 **Chat Interface** - Clean, modern chat UI
- 📝 **Markdown Rendering** - AI responses with formatting
- 📋 **Copy to Clipboard** - Easy response copying
- ⌨️ **Keyboard Shortcut** - `Ctrl+Shift+Y` for overlay mode
- 🖱️ **Draggable Overlay** - Position anywhere on page
- 📐 **Resizable Window** - Adjust overlay size
- 🔓 **Selection Unlock** - Bypass text selection restrictions
- 💾 **Chat Persistence** - History saved via chrome.storage

---

## 🔑 Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl+Shift+Y` | Open/close overlay on current page |
| Click extension icon | Open popup |

---

## 📜 License

MIT License - Feel free to use and modify!

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/my-feature`
3. Make your changes in `UI/popup-react/src/`
4. Build: `npm run build`
5. Test in Chrome
6. Commit: `git commit -m "Add my feature"`
7. Push: `git push origin feature/my-feature`
8. Open a Pull Request
