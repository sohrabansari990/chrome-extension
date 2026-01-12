// Popup script - handles popup UI interactions

const chatArea = document.getElementById('chatArea');
const questionInput = document.getElementById('questionInput');
const askBtn = document.getElementById('askBtn');
const resetBtn = document.getElementById('resetBtn');

// Load chat history on popup open
loadChatHistory();

// Event listeners
askBtn.addEventListener('click', handleAsk);
resetBtn.addEventListener('click', handleReset);

questionInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    handleAsk();
  }
});

// Listen for storage changes to sync with overlay
chrome.storage.onChanged.addListener((changes) => {
  if (changes.messages) {
    renderMessages(changes.messages.newValue || []);
  }
});

async function handleAsk() {
  const question = questionInput.value.trim();
  if (!question) return;

  askBtn.disabled = true;
  askBtn.textContent = 'Thinking...';
  questionInput.value = '';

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

async function handleReset() {
  await chrome.storage.local.set({ messages: [] });
  renderMessages([]);
}

async function addMessage(role, text) {
  const { messages = [] } = await chrome.storage.local.get('messages');
  messages.push({ role, text, timestamp: Date.now() });
  await chrome.storage.local.set({ messages });
  renderMessages(messages);
}

async function loadChatHistory() {
  const { messages = [] } = await chrome.storage.local.get('messages');
  renderMessages(messages);
}

function renderMessages(messages) {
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
