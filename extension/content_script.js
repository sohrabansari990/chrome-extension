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
    loadChatHistory();
  }

  function getStyles() {
    return `
      @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap');
      
      * { box-sizing: border-box; margin: 0; padding: 0; }
      
      .overlay-container {
        position: fixed;
        top: 20px;
        right: 20px;
        width: ${overlaySize.width}px;
        height: ${overlaySize.height}px;
        background: #ffffff;
        border-radius: 16px;
        box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
        font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        display: flex;
        flex-direction: column;
        overflow: hidden;
      }
      
      .header {
        padding: 14px 16px;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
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
        gap: 8px;
      }
      
      .grip-icon {
        opacity: 0.6;
      }
      
      .header-buttons {
        display: flex;
        gap: 6px;
      }
      
      .header-btn {
        background: rgba(255,255,255,0.15);
        border: none;
        color: white;
        width: 28px;
        height: 28px;
        border-radius: 6px;
        cursor: pointer;
        font-size: 14px;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: background 0.2s;
      }
      
      .header-btn:hover { background: rgba(255,255,255,0.25); }
      .header-btn.active { background: rgba(255,255,255,0.4); }
      
      .chat-area {
        flex: 1;
        overflow-y: auto;
        padding: 16px;
        background: #f8fafc;
      }
      
      .chat-area::-webkit-scrollbar { width: 6px; }
      .chat-area::-webkit-scrollbar-track { background: transparent; }
      .chat-area::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 3px; }
      
      .empty-state {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        height: 100%;
        color: #94a3b8;
        text-align: center;
      }
      
      .empty-icon {
        font-size: 48px;
        margin-bottom: 12px;
        opacity: 0.5;
      }
      
      .message {
        margin-bottom: 12px;
        max-width: 85%;
        position: relative;
      }
      
      .message.user {
        margin-left: auto;
      }
      
      .message-content {
        padding: 12px 16px;
        border-radius: 16px;
        font-size: 13px;
        line-height: 1.6;
        word-wrap: break-word;
      }
      
      .message.user .message-content {
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
        border-bottom-right-radius: 4px;
      }
      
      .message.ai .message-content {
        background: white;
        color: #1e293b;
        border: 1px solid #e2e8f0;
        border-bottom-left-radius: 4px;
      }
      
      .copy-btn {
        position: absolute;
        bottom: -8px;
        right: -8px;
        background: white;
        border: 1px solid #e2e8f0;
        width: 26px;
        height: 26px;
        border-radius: 50%;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 12px;
        box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        transition: all 0.2s;
      }
      
      .copy-btn:hover { background: #f1f5f9; transform: scale(1.1); }
      .copy-btn.copied { background: #10b981; color: white; border-color: #10b981; }
      
      .loader-container {
        display: flex;
        justify-content: flex-start;
        margin-bottom: 12px;
      }
      
      .loader-bubble {
        background: white;
        border: 1px solid #e2e8f0;
        padding: 16px 20px;
        border-radius: 16px;
        border-bottom-left-radius: 4px;
      }
      
      .loader {
        width: 50px;
        aspect-ratio: 2;
        --_g: no-repeat radial-gradient(circle closest-side, #667eea 90%, transparent);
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
      
      /* Markdown styles */
      .markdown-content p { margin-bottom: 8px; }
      .markdown-content p:last-child { margin-bottom: 0; }
      .markdown-content code {
        background: #1e293b;
        color: #e2e8f0;
        padding: 2px 6px;
        border-radius: 4px;
        font-size: 12px;
        font-family: 'Consolas', monospace;
      }
      .markdown-content pre {
        background: #1e293b;
        color: #e2e8f0;
        padding: 12px;
        border-radius: 8px;
        overflow-x: auto;
        margin: 8px 0;
      }
      .markdown-content pre code {
        background: none;
        padding: 0;
      }
      .markdown-content ul, .markdown-content ol {
        margin: 8px 0;
        padding-left: 20px;
      }
      .markdown-content li { margin-bottom: 4px; }
      .markdown-content strong { font-weight: 600; }
      .markdown-content h1, .markdown-content h2, .markdown-content h3 {
        font-weight: 600;
        margin: 12px 0 8px;
      }
      .markdown-content blockquote {
        border-left: 3px solid #667eea;
        padding-left: 12px;
        margin: 8px 0;
        color: #64748b;
      }
      
      .input-area {
        padding: 12px 16px 16px;
        background: white;
        border-top: 1px solid #e2e8f0;
      }
      
      .input-wrapper {
        position: relative;
      }
      
      textarea {
        width: 100%;
        min-height: 60px;
        max-height: 120px;
        padding: 12px 90px 12px 14px;
        border: 2px solid #e2e8f0;
        border-radius: 12px;
        resize: none;
        font-size: 13px;
        font-family: inherit;
        outline: none;
        transition: border-color 0.2s;
      }
      
      textarea:focus { border-color: #667eea; }
      textarea::placeholder { color: #94a3b8; }
      
      .input-buttons {
        position: absolute;
        right: 8px;
        bottom: 8px;
        display: flex;
        gap: 4px;
      }
      
      .input-btn {
        width: 36px;
        height: 36px;
        border: none;
        border-radius: 8px;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 16px;
        transition: all 0.2s;
      }
      
      .send-btn {
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
      }
      .send-btn:hover { opacity: 0.9; transform: scale(1.05); }
      .send-btn:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }
      
      .reset-btn {
        background: #fee2e2;
        color: #dc2626;
      }
      .reset-btn:hover { background: #fecaca; }
      
      .hint {
        text-align: center;
        font-size: 11px;
        color: #94a3b8;
        margin-top: 8px;
      }
      
      .resize-handle {
        position: absolute;
        width: 20px;
        height: 20px;
        bottom: 0;
        right: 0;
        cursor: se-resize;
        background: linear-gradient(135deg, transparent 50%, #cbd5e1 50%);
        border-radius: 0 0 16px 0;
      }
      
      .resize-handle:hover {
        background: linear-gradient(135deg, transparent 50%, #94a3b8 50%);
      }
    `;
  }

  function getHTML() {
    return `
      <div class="header">
        <div class="header-left">
          <span class="grip-icon">⋮⋮</span>
          <span>AI Question Assistant</span>
        </div>
        <div class="header-buttons">
          <button class="header-btn unlock-btn" title="Enable text selection">🔓</button>
          <button class="header-btn close-btn" title="Close">✕</button>
        </div>
      </div>
      <div class="chat-area">
        <div class="empty-state">
          <div class="empty-icon">💬</div>
          <div>Paste a question and click send</div>
        </div>
      </div>
      <div class="input-area">
        <div class="input-wrapper">
          <textarea placeholder="Type your question... (Shift+Enter for newline)"></textarea>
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
          <div>Paste a question and click send</div>
        </div>
      `;
      return;
    }

    let html = messages.map(msg => `
      <div class="message ${msg.role}">
        <div class="message-content ${msg.role === 'ai' ? 'markdown-content' : ''}">${
          msg.role === 'ai' ? formatMarkdown(msg.text) : escapeHtml(msg.text)
        }</div>
        ${msg.role === 'ai' ? '<button class="copy-btn" data-text="' + escapeAttr(msg.text) + '">📋</button>' : ''}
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
        await navigator.clipboard.writeText(btn.dataset.text);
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
  });
})();
