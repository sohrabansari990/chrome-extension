// Content script - manages overlay UI on webpages

(function() {
  // Prevent multiple injections
  if (window.__aiAssistantInjected) return;
  window.__aiAssistantInjected = true;

  let overlay = null;
  let shadowRoot = null;
  let isVisible = false;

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
        }
        
        .close-btn {
          background: rgba(255,255,255,0.2);
          border: none;
          color: white;
          width: 24px;
          height: 24px;
          border-radius: 4px;
          cursor: pointer;
          font-size: 16px;
          line-height: 1;
        }
        
        .close-btn:hover { background: rgba(255,255,255,0.3); }
        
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
          transition: opacity 0.2s;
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
      </style>
      
      <div class="overlay-container">
        <div class="header">
          <span>AI Question Assistant</span>
          <button class="close-btn" title="Close">×</button>
        </div>
        <div class="chat-area">
          <div class="empty-state">Paste a question and click Ask</div>
        </div>
        <div class="input-area">
          <textarea placeholder="Paste your question here..."></textarea>
          <div class="buttons">
            <button class="ask-btn">Ask</button>
            <button class="reset-btn">Reset</button>
          </div>
        </div>
      </div>
    `;
    
    document.body.appendChild(overlay);
    setupOverlayEvents();
    loadChatHistory();
  }

  function setupOverlayEvents() {
    const container = shadowRoot.querySelector('.overlay-container');
    const closeBtn = shadowRoot.querySelector('.close-btn');
    const askBtn = shadowRoot.querySelector('.ask-btn');
    const resetBtn = shadowRoot.querySelector('.reset-btn');
    const textarea = shadowRoot.querySelector('textarea');

    // Prevent clicks inside overlay from propagating
    container.addEventListener('click', (e) => e.stopPropagation());
    container.addEventListener('mousedown', (e) => e.stopPropagation());

    closeBtn.addEventListener('click', hideOverlay);
    
    askBtn.addEventListener('click', () => {
      const question = textarea.value.trim();
      if (question) {
        askQuestion(question);
        textarea.value = '';
      }
    });

    resetBtn.addEventListener('click', resetChat);

    // Enter to submit (Shift+Enter for newline)
    textarea.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        askBtn.click();
      }
    });
  }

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
    loadChatHistory(); // Refresh chat when shown
    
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
    if (overlay && isVisible && !overlay.contains(e.target)) {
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
