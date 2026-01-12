// Content script - manages overlay UI on webpages

(function() {
  // Prevent multiple injections
  if (window.__aiAssistantInjected) return;
  window.__aiAssistantInjected = true;

  let overlay = null;
  let shadowRoot = null;
  let isVisible = false;
  let isDragging = false;
  let dragOffset = { x: 0, y: 0 };
  let overlayPosition = { x: null, y: null };
  let selectionUnlocked = false;

  // Create overlay container with Shadow DOM for style isolation
  function createOverlay() {
    overlay = document.createElement('div');
    overlay.id = 'ai-assistant-overlay-host';
    overlay.style.cssText = 'all: initial; position: fixed; z-index: 2147483647;';
    
    shadowRoot = overlay.attachShadow({ mode: 'closed' });
    shadowRoot.innerHTML = `
      <style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        
        .overlay-container {
          position: fixed;
          top: 20px;
          right: 20px;
          width: 380px;
          max-height: 500px;
          background: #ffffff;
          border-radius: 12px;
          box-shadow: 0 8px 32px rgba(0,0,0,0.25);
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }
        
        .header {
          padding: 12px 16px;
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
        
        .header-title { flex: 1; }
        
        .header-buttons {
          display: flex;
          gap: 6px;
          align-items: center;
        }
        
        .header-btn {
          background: rgba(255,255,255,0.2);
          border: none;
          color: white;
          width: 24px;
          height: 24px;
          border-radius: 4px;
          cursor: pointer;
          font-size: 12px;
          line-height: 1;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        
        .header-btn:hover { background: rgba(255,255,255,0.3); }
        
        .header-btn.active { 
          background: rgba(255,255,255,0.5);
          color: #667eea;
        }
        
        .unlock-btn { font-size: 14px; }
        .close-btn { font-size: 16px; }
        
        .chat-area {
          flex: 1;
          overflow-y: auto;
          padding: 12px;
          max-height: 300px;
          min-height: 150px;
          background: #f8f9fa;
        }
        
        .message {
          margin-bottom: 10px;
          padding: 10px 12px;
          border-radius: 8px;
          font-size: 13px;
          line-height: 1.5;
          word-wrap: break-word;
          white-space: pre-wrap;
        }
        
        .message.user {
          background: #667eea;
          color: white;
          margin-left: 20%;
        }
        
        .message.ai {
          background: #e9ecef;
          color: #333;
          margin-right: 20%;
        }
        
        .input-area {
          padding: 12px;
          border-top: 1px solid #e9ecef;
          background: white;
        }
        
        textarea {
          width: 100%;
          height: 70px;
          padding: 10px;
          border: 1px solid #ddd;
          border-radius: 8px;
          resize: none;
          font-size: 13px;
          font-family: inherit;
          outline: none;
        }
        
        textarea:focus { border-color: #667eea; }
        
        .buttons {
          display: flex;
          gap: 8px;
          margin-top: 8px;
        }
        
        button {
          padding: 8px 16px;
          border: none;
          border-radius: 6px;
          font-size: 13px;
          cursor: pointer;
          font-weight: 500;
          transition: opacity 0.2s, background 0.2s;
        }
        
        button:hover { opacity: 0.9; }
        button:disabled { opacity: 0.5; cursor: not-allowed; }
        
        .ask-btn {
          flex: 1;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
        }
        
        .reset-btn {
          background: #dc3545;
          color: white;
        }
        
        .empty-state {
          text-align: center;
          color: #888;
          padding: 30px;
          font-size: 13px;
        }
        
        .selection-hint {
          font-size: 11px;
          color: #888;
          margin-top: 6px;
          text-align: center;
        }
      </style>
      
      <div class="overlay-container">
        <div class="header">
          <span class="header-title">AI Question Assistant</span>
          <div class="header-buttons">
            <button class="header-btn unlock-btn" title="Enable text selection & right-click">🔓</button>
            <button class="header-btn close-btn" title="Close">×</button>
          </div>
        </div>
        <div class="chat-area">
          <div class="empty-state">Paste a question and click Ask</div>
        </div>
        <div class="input-area">
          <textarea placeholder="Paste your question here... (Shift+Enter for newline)"></textarea>
          <div class="buttons">
            <button class="ask-btn">Ask</button>
            <button class="reset-btn">Reset</button>
          </div>
          <div class="selection-hint">💡 Select text on page to auto-fill</div>
        </div>
      </div>
    `;
    
    document.body.appendChild(overlay);
    setupOverlayEvents();
    loadChatHistory();
    
    // Restore position if saved
    if (overlayPosition.x !== null && overlayPosition.y !== null) {
      const container = shadowRoot.querySelector('.overlay-container');
      container.style.right = 'auto';
      container.style.left = overlayPosition.x + 'px';
      container.style.top = overlayPosition.y + 'px';
    }
  }

  function setupOverlayEvents() {
    const container = shadowRoot.querySelector('.overlay-container');
    const header = shadowRoot.querySelector('.header');
    const closeBtn = shadowRoot.querySelector('.close-btn');
    const unlockBtn = shadowRoot.querySelector('.unlock-btn');
    const askBtn = shadowRoot.querySelector('.ask-btn');
    const resetBtn = shadowRoot.querySelector('.reset-btn');
    const textarea = shadowRoot.querySelector('textarea');

    // Prevent clicks inside overlay from propagating
    container.addEventListener('click', (e) => e.stopPropagation());
    container.addEventListener('mousedown', (e) => {
      if (!header.contains(e.target) || e.target.closest('.header-btn')) {
        e.stopPropagation();
      }
    });

    // Dragging functionality
    header.addEventListener('mousedown', (e) => {
      if (e.target.closest('.header-btn')) return;
      
      e.preventDefault();
      e.stopPropagation();
      isDragging = true;
      
      const rect = container.getBoundingClientRect();
      dragOffset.x = e.clientX - rect.left;
      dragOffset.y = e.clientY - rect.top;
      
      header.style.cursor = 'grabbing';
    });

    document.addEventListener('mousemove', (e) => {
      if (!isDragging) return;
      
      const container = shadowRoot.querySelector('.overlay-container');
      const x = e.clientX - dragOffset.x;
      const y = e.clientY - dragOffset.y;
      
      const maxX = window.innerWidth - container.offsetWidth;
      const maxY = window.innerHeight - container.offsetHeight;
      
      const finalX = Math.max(0, Math.min(x, maxX));
      const finalY = Math.max(0, Math.min(y, maxY));
      
      container.style.right = 'auto';
      container.style.left = finalX + 'px';
      container.style.top = finalY + 'px';
      
      overlayPosition.x = finalX;
      overlayPosition.y = finalY;
    });

    document.addEventListener('mouseup', () => {
      if (isDragging) {
        isDragging = false;
        const header = shadowRoot?.querySelector('.header');
        if (header) header.style.cursor = 'grab';
      }
    });

    closeBtn.addEventListener('click', hideOverlay);
    
    // Unlock selection button
    unlockBtn.addEventListener('click', () => {
      selectionUnlocked = !selectionUnlocked;
      unlockBtn.classList.toggle('active', selectionUnlocked);
      unlockBtn.title = selectionUnlocked ? 'Disable text selection unlock' : 'Enable text selection & right-click';
      
      if (selectionUnlocked) {
        enableSelection();
      } else {
        disableSelection();
      }
    });
    
    askBtn.addEventListener('click', () => submitQuestion());

    resetBtn.addEventListener('click', resetChat);

    // Enter to submit (Shift+Enter for newline)
    textarea.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        e.stopPropagation();
        submitQuestion();
      }
    });
  }

  function submitQuestion() {
    const textarea = shadowRoot.querySelector('textarea');
    const question = textarea.value.trim();
    if (question) {
      askQuestion(question);
      textarea.value = '';
    }
  }

  // Enable text selection and right-click on restrictive pages
  function enableSelection() {
    const style = document.createElement('style');
    style.id = 'ai-assistant-unlock-style';
    style.textContent = `
      * {
        -webkit-user-select: text !important;
        -moz-user-select: text !important;
        -ms-user-select: text !important;
        user-select: text !important;
      }
    `;
    document.head.appendChild(style);
    
    document.addEventListener('selectstart', allowEvent, true);
    document.addEventListener('contextmenu', allowEvent, true);
    document.addEventListener('copy', allowEvent, true);
  }

  function disableSelection() {
    const style = document.getElementById('ai-assistant-unlock-style');
    if (style) style.remove();
    
    document.removeEventListener('selectstart', allowEvent, true);
    document.removeEventListener('contextmenu', allowEvent, true);
    document.removeEventListener('copy', allowEvent, true);
  }

  function allowEvent(e) {
    e.stopPropagation();
  }

  // Listen for text selection on the page
  document.addEventListener('mouseup', (e) => {
    if (overlay?.contains(e.target) || isDragging) return;
    
    const selectedText = window.getSelection().toString().trim();
    if (selectedText && selectedText.length > 0 && isVisible && shadowRoot) {
      const textarea = shadowRoot.querySelector('textarea');
      if (textarea) {
        if (textarea.value.trim()) {
          textarea.value += '\n' + selectedText;
        } else {
          textarea.value = selectedText;
        }
        textarea.focus();
        textarea.scrollTop = textarea.scrollHeight;
      }
    }
  });

  async function askQuestion(question) {
    const askBtn = shadowRoot.querySelector('.ask-btn');
    askBtn.disabled = true;
    askBtn.textContent = 'Thinking...';

    // Add user message
    await addMessage('user', question);

    try {
      const response = await chrome.runtime.sendMessage({
        action: 'ask-ai',
        question: question
      });

      if (response.success) {
        await addMessage('ai', response.answer);
      } else {
        await addMessage('ai', `Error: ${response.error || 'Failed to get response'}`);
      }
    } catch (error) {
      await addMessage('ai', `Error: ${error.message}`);
    }

    askBtn.disabled = false;
    askBtn.textContent = 'Ask';
  }

  async function addMessage(role, text) {
    const { messages = [] } = await chrome.storage.local.get('messages');
    messages.push({ role, text, timestamp: Date.now() });
    await chrome.storage.local.set({ messages });
    renderMessages(messages);
  }

  function renderMessages(messages) {
    const chatArea = shadowRoot.querySelector('.chat-area');
    
    if (messages.length === 0) {
      chatArea.innerHTML = '<div class="empty-state">Paste a question and click Ask</div>';
      return;
    }

    chatArea.innerHTML = messages.map(msg => `
      <div class="message ${msg.role}">${escapeHtml(msg.text)}</div>
    `).join('');
    
    chatArea.scrollTop = chatArea.scrollHeight;
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  async function loadChatHistory() {
    const { messages = [] } = await chrome.storage.local.get('messages');
    renderMessages(messages);
  }

  async function resetChat() {
    await chrome.storage.local.set({ messages: [] });
    renderMessages([]);
  }

  function showOverlay() {
    if (!overlay) createOverlay();
    overlay.style.display = 'block';
    isVisible = true;
    loadChatHistory();
    
    // Focus textarea
    setTimeout(() => {
      const textarea = shadowRoot?.querySelector('textarea');
      if (textarea) textarea.focus();
    }, 100);
    
    // Add click-outside listener
    setTimeout(() => {
      document.addEventListener('mousedown', handleClickOutside, true);
    }, 0);
  }

  function hideOverlay() {
    if (overlay) {
      overlay.style.display = 'none';
      isVisible = false;
      document.removeEventListener('mousedown', handleClickOutside, true);
    }
  }

  function toggleOverlay() {
    if (isVisible) {
      hideOverlay();
    } else {
      showOverlay();
    }
  }

  function handleClickOutside(e) {
    if (overlay && isVisible && !overlay.contains(e.target) && !isDragging) {
      hideOverlay();
    }
  }

  // Listen for messages from background
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'toggle-overlay') {
      toggleOverlay();
      sendResponse({ success: true });
    }
    return true;
  });

  // Listen for storage changes to sync chat
  chrome.storage.onChanged.addListener((changes) => {
    if (changes.messages && shadowRoot) {
      renderMessages(changes.messages.newValue || []);
    }
  });
})();
