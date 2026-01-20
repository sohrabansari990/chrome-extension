// Content script - manages overlay UI on webpages

(function() {
  if (window.__aiAssistantInjected) return;
  window.__aiAssistantInjected = true;

  let overlay = null;
  let shadowRoot = null;
  let isVisible = false;
  let isDragging = false;
  let isResizing = false;
  let dragOffset = { x: 0, y: 0 };
  let resizeStart = { x: 0, y: 0, width: 0, height: 0 };
  let overlayPosition = { x: null, y: null };
  let overlaySize = { width: 400, height: 520 };
  let selectionUnlocked = false;
  let messages = [];
  let isLoading = false;
  let isDarkMode = false;

  const MIN_WIDTH = 320;
  const MIN_HEIGHT = 400;
  const MAX_WIDTH = 800;
  const MAX_HEIGHT = 800;

  function createOverlay() {
    overlay = document.createElement('div');
    overlay.id = 'ai-assistant-overlay-host';
    overlay.style.cssText = 'all: initial; position: fixed; z-index: 2147483647; display: none;';
    
    shadowRoot = overlay.attachShadow({ mode: 'closed' });
    
    const style = document.createElement('style');
    style.textContent = getStyles();
    shadowRoot.appendChild(style);
    
    const container = document.createElement('div');
    container.className = 'overlay-container';
    container.innerHTML = getHTML();
    shadowRoot.appendChild(container);
    
    document.body.appendChild(overlay);
    setupEvents();
    loadTheme();
    loadChatHistory();
  }

  function getStyles() {
    return `
      @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
      
      * { box-sizing: border-box; margin: 0; padding: 0; }
      
      .overlay-container {
        --bg-primary: #ffffff;
        --bg-secondary: #f8fafc;
        --bg-tertiary: #f1f5f9;
        --text-primary: #1e293b;
        --text-secondary: #475569;
        --text-muted: #94a3b8;
        --border-subtle: #e2e8f0;
        --border-strong: #cbd5e1;
        --accent-gradient: linear-gradient(135deg, #6366f1 0%, #8b5cf6 50%, #a855f7 100%);
        --accent-solid: #7c3aed;
        --message-bg: #ffffff;
        --input-bg: #ffffff;
        --shadow-sm: 0 1px 3px rgba(0, 0, 0, 0.08);
        --shadow-md: 0 4px 12px rgba(0, 0, 0, 0.1);
        --shadow-lg: 0 20px 40px rgba(0, 0, 0, 0.15);
        --success: #10b981;
        --code-bg: #1e293b;
        --code-text: #e2e8f0;
      }
      
      .overlay-container.dark {
        --bg-primary: #0f172a;
        --bg-secondary: #1e293b;
        --bg-tertiary: #334155;
        --text-primary: #f1f5f9;
        --text-secondary: #cbd5e1;
        --text-muted: #64748b;
        --border-subtle: #334155;
        --border-strong: #475569;
        --accent-gradient: linear-gradient(135deg, #818cf8 0%, #a78bfa 50%, #c084fc 100%);
        --accent-solid: #a78bfa;
        --message-bg: #1e293b;
        --input-bg: #1e293b;
        --shadow-sm: 0 1px 3px rgba(0, 0, 0, 0.3);
        --shadow-md: 0 4px 12px rgba(0, 0, 0, 0.4);
        --shadow-lg: 0 20px 40px rgba(0, 0, 0, 0.5);
        --success: #34d399;
        --code-bg: #0f172a;
        --code-text: #e2e8f0;
      }
      
      .overlay-container {
        position: fixed;
        top: 20px;
        right: 20px;
        width: ${overlaySize.width}px;
        height: ${overlaySize.height}px;
        background: var(--bg-primary);
        border-radius: 20px;
        box-shadow: var(--shadow-lg);
        font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        border: 1px solid var(--border-subtle);
      }
      
      .header {
        padding: 14px 16px;
        background: var(--accent-gradient);
        color: white;
        font-weight: 600;
        font-size: 14px;
        display: flex;
        justify-content: space-between;
        align-items: center;
        cursor: grab;
        user-select: none;
      }
      
      .header:active { cursor: grabbing; }
      
      .header-left {
        display: flex;
        align-items: center;
        gap: 10px;
      }
      
      .header-icon {
        width: 28px;
        height: 28px;
        background: rgba(255,255,255,0.2);
        border-radius: 8px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 14px;
      }
      
      .header-title {
        font-weight: 600;
        font-size: 14px;
        letter-spacing: 0.3px;
      }
      
      .grip-icon {
        opacity: 0.6;
        font-size: 12px;
      }
      
      .header-buttons {
        display: flex;
        gap: 6px;
      }
      
      .header-btn {
        background: rgba(255,255,255,0.15);
        border: none;
        color: white;
        width: 30px;
        height: 30px;
        border-radius: 10px;
        cursor: pointer;
        font-size: 14px;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.2s ease;
      }
      
      .header-btn:hover { 
        background: rgba(255,255,255,0.25); 
        transform: scale(1.05);
      }
      .header-btn.active { background: rgba(255,255,255,0.35); }
      
      .chat-area {
        flex: 1;
        overflow-y: auto;
        padding: 16px;
        background: var(--bg-secondary);
      }
      
      .chat-area::-webkit-scrollbar { width: 6px; }
      .chat-area::-webkit-scrollbar-track { background: transparent; }
      .chat-area::-webkit-scrollbar-thumb { 
        background: var(--border-strong); 
        border-radius: 3px; 
      }
      
      .empty-state {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        height: 100%;
        color: var(--text-muted);
        text-align: center;
      }
      
      .empty-icon {
        font-size: 56px;
        margin-bottom: 16px;
        opacity: 0.4;
      }
      
      .empty-text {
        font-size: 14px;
        font-weight: 500;
      }
      
      .empty-hint {
        font-size: 12px;
        margin-top: 6px;
        opacity: 0.7;
      }
      
      .message {
        margin-bottom: 16px;
        max-width: 85%;
        position: relative;
      }
      
      .message.user {
        margin-left: auto;
      }
      
      .message-content {
        padding: 14px 18px;
        border-radius: 20px;
        font-size: 13px;
        line-height: 1.7;
        word-wrap: break-word;
        box-shadow: var(--shadow-sm);
      }
      
      .message.user .message-content {
        background: var(--accent-gradient);
        color: white;
        border-bottom-right-radius: 6px;
      }
      
      .message.ai .message-content {
        background: var(--message-bg);
        color: var(--text-primary);
        border: 1px solid var(--border-subtle);
        border-bottom-left-radius: 6px;
      }
      
      .copy-btn {
        position: absolute;
        bottom: -10px;
        right: -10px;
        background: var(--bg-primary);
        border: 2px solid var(--border-subtle);
        width: 32px;
        height: 32px;
        border-radius: 50%;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 13px;
        box-shadow: var(--shadow-md);
        transition: all 0.2s ease;
      }
      
      .copy-btn:hover { 
        transform: scale(1.15); 
        border-color: var(--accent-solid);
      }
      .copy-btn.copied { 
        background: var(--success); 
        color: white; 
        border-color: var(--success); 
      }
      
      .loader-container {
        display: flex;
        justify-content: flex-start;
        margin-bottom: 16px;
      }
      
      .loader-bubble {
        background: var(--message-bg);
        border: 1px solid var(--border-subtle);
        padding: 18px 24px;
        border-radius: 20px;
        border-bottom-left-radius: 6px;
        box-shadow: var(--shadow-sm);
      }
      
      .loader {
        width: 50px;
        aspect-ratio: 2;
        --_g: no-repeat radial-gradient(circle closest-side, var(--accent-solid) 90%, transparent);
        background: var(--_g) 0% 50%, var(--_g) 50% 50%, var(--_g) 100% 50%;
        background-size: calc(100%/3) 50%;
        animation: loader-anim 1s infinite linear;
      }
      
      @keyframes loader-anim {
        20% { background-position: 0% 0%, 50% 50%, 100% 50%; }
        40% { background-position: 0% 100%, 50% 0%, 100% 50%; }
        60% { background-position: 0% 50%, 50% 100%, 100% 0%; }
        80% { background-position: 0% 50%, 50% 50%, 100% 100%; }
      }
      
      .markdown-content p { margin-bottom: 10px; }
      .markdown-content p:last-child { margin-bottom: 0; }
      .markdown-content code {
        background: var(--code-bg);
        color: var(--code-text);
        padding: 3px 8px;
        border-radius: 6px;
        font-size: 12px;
        font-family: Consolas, monospace;
      }
      .markdown-content pre {
        background: var(--code-bg);
        color: var(--code-text);
        padding: 14px;
        border-radius: 12px;
        overflow-x: auto;
        margin: 10px 0;
      }
      .markdown-content pre code {
        background: none;
        padding: 0;
      }
      .markdown-content ul, .markdown-content ol {
        margin: 10px 0;
        padding-left: 22px;
      }
      .markdown-content li { margin-bottom: 6px; }
      .markdown-content strong { font-weight: 600; }
      .markdown-content h1, .markdown-content h2, .markdown-content h3 {
        font-weight: 700;
        margin: 14px 0 10px;
        color: var(--text-primary);
      }
      .markdown-content blockquote {
        border-left: 4px solid var(--accent-solid);
        padding-left: 14px;
        margin: 10px 0;
        color: var(--text-secondary);
        font-style: italic;
      }
      
      .input-area {
        padding: 16px;
        background: var(--bg-primary);
        border-top: 1px solid var(--border-subtle);
      }
      
      .input-wrapper {
        position: relative;
      }
      
      textarea {
        width: 100%;
        min-height: 60px;
        max-height: 120px;
        padding: 14px 100px 14px 16px;
        border: 2px solid var(--border-subtle);
        border-radius: 16px;
        resize: none;
        font-size: 13px;
        font-family: inherit;
        outline: none;
        transition: all 0.2s ease;
        background: var(--input-bg);
        color: var(--text-primary);
        box-shadow: var(--shadow-sm);
      }
      
      textarea:focus { 
        border-color: var(--accent-solid);
        box-shadow: 0 0 0 3px rgba(139, 92, 246, 0.15);
      }
      textarea::placeholder { color: var(--text-muted); }
      
      .input-buttons {
        position: absolute;
        right: 10px;
        bottom: 10px;
        display: flex;
        gap: 6px;
      }
      
      .input-btn {
        width: 38px;
        height: 38px;
        border: none;
        border-radius: 12px;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 16px;
        transition: all 0.2s ease;
      }
      
      .send-btn {
        background: var(--accent-gradient);
        color: white;
        box-shadow: var(--shadow-sm);
      }
      .send-btn:hover { transform: scale(1.08); }
      .send-btn:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }
      
      .reset-btn {
        background: var(--bg-tertiary);
        color: var(--text-muted);
      }
      .reset-btn:hover { 
        background: var(--border-subtle);
        color: var(--text-secondary);
      }
      
      .hint {
        text-align: center;
        font-size: 11px;
        color: var(--text-muted);
        margin-top: 10px;
      }
      
      .resize-handle {
        position: absolute;
        width: 24px;
        height: 24px;
        bottom: 0;
        right: 0;
        cursor: se-resize;
        background: linear-gradient(135deg, transparent 50%, var(--border-strong) 50%);
        border-radius: 0 0 20px 0;
        opacity: 0.6;
        transition: opacity 0.2s;
      }
      
      .resize-handle:hover {
        opacity: 1;
      }
    `;
  }
  function getHTML() {
    return `
      <div class="header">
        <div class="header-left">
          <span class="grip-icon">⋮⋮</span>
          <div class="header-icon">✨</div>
          <span class="header-title">AI Assistant</span>
        </div>
        <div class="header-buttons">
          <button class="header-btn theme-btn" title="Toggle theme">🌙</button>
          <button class="header-btn unlock-btn" title="Enable text selection">🔓</button>
          <button class="header-btn close-btn" title="Close">✕</button>
        </div>
      </div>
      <div class="chat-area">
        <div class="empty-state">
          <div class="empty-icon">💬</div>
          <div class="empty-text">Ask me anything</div>
          <div class="empty-hint">Paste a question to get started</div>
        </div>
      </div>
      <div class="input-area">
        <div class="input-wrapper">
          <textarea placeholder="Ask me anything... (Shift+Enter for newline)"></textarea>
          <div class="input-buttons">
            <button class="input-btn reset-btn" title="Reset chat">🗑️</button>
            <button class="input-btn send-btn" title="Send">➤</button>
          </div>
        </div>
        <div class="hint">💡 Select text on page to auto-fill</div>
      </div>
      <div class="resize-handle"></div>
    `;
  }

  function setupEvents() {
    const container = shadowRoot.querySelector('.overlay-container');
    const header = shadowRoot.querySelector('.header');
    const closeBtn = shadowRoot.querySelector('.close-btn');
    const unlockBtn = shadowRoot.querySelector('.unlock-btn');
    const sendBtn = shadowRoot.querySelector('.send-btn');
    const resetBtn = shadowRoot.querySelector('.reset-btn');
    const textarea = shadowRoot.querySelector('textarea');
    const resizeHandle = shadowRoot.querySelector('.resize-handle');

    // Stop propagation for all container events
    container.addEventListener('click', e => e.stopPropagation());
    container.addEventListener('mousedown', e => e.stopPropagation());

    // Dragging
    header.addEventListener('mousedown', e => {
      if (e.target.closest('.header-btn')) return;
      e.preventDefault();
      isDragging = true;
      const rect = container.getBoundingClientRect();
      dragOffset.x = e.clientX - rect.left;
      dragOffset.y = e.clientY - rect.top;
    });

    // Resizing
    resizeHandle.addEventListener('mousedown', e => {
      e.preventDefault();
      e.stopPropagation();
      isResizing = true;
      const rect = container.getBoundingClientRect();
      resizeStart = { x: e.clientX, y: e.clientY, width: rect.width, height: rect.height };
    });

    document.addEventListener('mousemove', e => {
      if (isDragging && shadowRoot) {
        const container = shadowRoot.querySelector('.overlay-container');
        const x = Math.max(0, Math.min(e.clientX - dragOffset.x, window.innerWidth - container.offsetWidth));
        const y = Math.max(0, Math.min(e.clientY - dragOffset.y, window.innerHeight - container.offsetHeight));
        container.style.right = 'auto';
        container.style.left = x + 'px';
        container.style.top = y + 'px';
        overlayPosition = { x, y };
      }
      
      if (isResizing && shadowRoot) {
        const container = shadowRoot.querySelector('.overlay-container');
        const newWidth = Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, resizeStart.width + e.clientX - resizeStart.x));
        const newHeight = Math.max(MIN_HEIGHT, Math.min(MAX_HEIGHT, resizeStart.height + e.clientY - resizeStart.y));
        container.style.width = newWidth + 'px';
        container.style.height = newHeight + 'px';
        overlaySize = { width: newWidth, height: newHeight };
      }
    });

    document.addEventListener('mouseup', () => {
      isDragging = false;
      isResizing = false;
    });

    closeBtn.addEventListener('click', hideOverlay);

    // Theme toggle
    const themeBtn = shadowRoot.querySelector('.theme-btn');
    themeBtn.addEventListener('click', toggleTheme);
    
    unlockBtn.addEventListener('click', () => {
      selectionUnlocked = !selectionUnlocked;
      unlockBtn.classList.toggle('active', selectionUnlocked);
      unlockBtn.textContent = selectionUnlocked ? '🔐' : '🔓';
      if (selectionUnlocked) enableSelection();
      else disableSelection();
    });
    
    sendBtn.addEventListener('click', submitQuestion);
    resetBtn.addEventListener('click', resetChat);

    textarea.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        submitQuestion();
      }
    });
  }

  // Theme functions
  async function loadTheme() {
    try {
      const { isDark = false } = await chrome.storage.local.get('isDark');
      isDarkMode = isDark;
      applyTheme();
    } catch (e) {
      console.error('Error loading theme:', e);
    }
  }

  function toggleTheme() {
    isDarkMode = !isDarkMode;
    applyTheme();
    chrome.storage.local.set({ isDark: isDarkMode });
  }

  function applyTheme() {
    const container = shadowRoot.querySelector('.overlay-container');
    const themeBtn = shadowRoot.querySelector('.theme-btn');
    
    if (isDarkMode) {
      container.classList.add('dark');
      themeBtn.textContent = '☀️';
    } else {
      container.classList.remove('dark');
      themeBtn.textContent = '🌙';
    }
  }

  function submitQuestion() {
    const textarea = shadowRoot.querySelector('textarea');
    const question = textarea.value.trim();
    if (question && !isLoading) {
      askQuestion(question);
      textarea.value = '';
    }
  }

  function enableSelection() {
    const style = document.createElement('style');
    style.id = 'ai-assistant-unlock';
    style.textContent = '* { -webkit-user-select: text !important; user-select: text !important; }';
    document.head.appendChild(style);
    document.addEventListener('selectstart', allowEvent, true);
    document.addEventListener('contextmenu', allowEvent, true);
    document.addEventListener('copy', allowEvent, true);
  }

  function disableSelection() {
    document.getElementById('ai-assistant-unlock')?.remove();
    document.removeEventListener('selectstart', allowEvent, true);
    document.removeEventListener('contextmenu', allowEvent, true);
    document.removeEventListener('copy', allowEvent, true);
  }

  function allowEvent(e) { e.stopPropagation(); }

  // Text selection handler - only when overlay is visible
  document.addEventListener('mouseup', e => {
    if (!isVisible || overlay?.contains(e.target) || isDragging || isResizing) return;
    
    const selectedText = window.getSelection().toString().trim();
    if (selectedText && shadowRoot) {
      const textarea = shadowRoot.querySelector('textarea');
      if (textarea) {
        textarea.value = textarea.value ? textarea.value + '\n' + selectedText : selectedText;
        textarea.focus();
      }
    }
  });

  async function askQuestion(question) {
    const sendBtn = shadowRoot.querySelector('.send-btn');
    sendBtn.disabled = true;
    isLoading = true;

    messages.push({ role: 'user', text: question, timestamp: Date.now() });
    renderMessages();

    try {
      const response = await chrome.runtime.sendMessage({ action: 'ask-ai', question });
      messages.push({ 
        role: 'ai', 
        text: response.success ? response.answer : `Error: ${response.error}`,
        timestamp: Date.now() 
      });
    } catch (error) {
      messages.push({ role: 'ai', text: `Error: ${error.message}`, timestamp: Date.now() });
    }

    await chrome.storage.local.set({ messages });
    isLoading = false;
    sendBtn.disabled = false;
    renderMessages();
  }

  function renderMessages() {
    const chatArea = shadowRoot.querySelector('.chat-area');
    
    if (messages.length === 0 && !isLoading) {
      chatArea.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">💬</div>
          <div class="empty-text">Ask me anything</div>
          <div class="empty-hint">Paste a question to get started</div>
        </div>
      `;
      return;
    }

    let html = messages.map((msg, index) => `
      <div class="message ${msg.role}">
        <div class="message-content ${msg.role === 'ai' ? 'markdown-content' : ''}">${
          msg.role === 'ai' ? formatMarkdown(msg.text) : escapeHtml(msg.text)
        }</div>
        ${msg.role === 'ai' ? `<button class="copy-btn" data-index="${index}">📋</button>` : ''}
      </div>
    `).join('');
    
    if (isLoading) {
      html += `
        <div class="loader-container">
          <div class="loader-bubble">
            <div class="loader"></div>
          </div>
        </div>
      `;
    }
    
    chatArea.innerHTML = html;
    chatArea.scrollTop = chatArea.scrollHeight;

    // Add copy handlers
    chatArea.querySelectorAll('.copy-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const index = parseInt(btn.dataset.index);
        const text = messages[index]?.text || '';
        try {
          await navigator.clipboard.writeText(text);
        } catch (e) {
          // Fallback for older browsers
          const textarea = document.createElement('textarea');
          textarea.value = text;
          document.body.appendChild(textarea);
          textarea.select();
          document.execCommand('copy');
          document.body.removeChild(textarea);
        }
        btn.textContent = '✓';
        btn.classList.add('copied');
        setTimeout(() => {
          btn.textContent = '📋';
          btn.classList.remove('copied');
        }, 2000);
      });
    });
  }

  function formatMarkdown(text) {
    return text
      .replace(/```(\w*)\n?([\s\S]*?)```/g, '<pre><code>$2</code></pre>')
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>')
      .replace(/^### (.+)$/gm, '<h3>$1</h3>')
      .replace(/^## (.+)$/gm, '<h2>$1</h2>')
      .replace(/^# (.+)$/gm, '<h1>$1</h1>')
      .replace(/^- (.+)$/gm, '<li>$1</li>')
      .replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>')
      .replace(/\n/g, '<br>');
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  function escapeAttr(text) {
    return text.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  async function loadChatHistory() {
    const { messages: stored = [] } = await chrome.storage.local.get('messages');
    messages = stored;
    renderMessages();
  }

  async function resetChat() {
    messages = [];
    await chrome.storage.local.set({ messages: [] });
    renderMessages();
  }

  function showOverlay() {
    if (!overlay) createOverlay();
    overlay.style.display = 'block';
    isVisible = true;
    loadChatHistory();
    
    const container = shadowRoot.querySelector('.overlay-container');
    if (overlayPosition.x !== null) {
      container.style.right = 'auto';
      container.style.left = overlayPosition.x + 'px';
      container.style.top = overlayPosition.y + 'px';
    }
    container.style.width = overlaySize.width + 'px';
    container.style.height = overlaySize.height + 'px';
    
    setTimeout(() => shadowRoot.querySelector('textarea')?.focus(), 100);
    setTimeout(() => document.addEventListener('mousedown', handleClickOutside, true), 0);
  }

  function hideOverlay() {
    if (overlay) {
      overlay.style.display = 'none';
      isVisible = false;
      document.removeEventListener('mousedown', handleClickOutside, true);
    }
  }

  function toggleOverlay() {
    isVisible ? hideOverlay() : showOverlay();
  }

  function handleClickOutside(e) {
    if (overlay && isVisible && !overlay.contains(e.target) && !isDragging && !isResizing) {
      // Don't hide if user is selecting text
      const selection = window.getSelection();
      if (selection && selection.toString().trim()) return;
      hideOverlay();
    }
  }

  // Message handlers
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'toggle-overlay') {
      toggleOverlay();
      sendResponse({ success: true });
    } else if (message.action === 'enable-selection') {
      selectionUnlocked = true;
      enableSelection();
      if (shadowRoot) {
        const btn = shadowRoot.querySelector('.unlock-btn');
        btn.classList.add('active');
        btn.textContent = '🔐';
      }
    } else if (message.action === 'disable-selection') {
      selectionUnlocked = false;
      disableSelection();
      if (shadowRoot) {
        const btn = shadowRoot.querySelector('.unlock-btn');
        btn.classList.remove('active');
        btn.textContent = '🔓';
      }
    }
    return true;
  });

  chrome.storage.onChanged.addListener(changes => {
    if (changes.messages && shadowRoot) {
      messages = changes.messages.newValue || [];
      renderMessages();
    }
    if (changes.isDark && shadowRoot) {
      isDarkMode = changes.isDark.newValue || false;
      applyTheme();
    }
  });
})();
