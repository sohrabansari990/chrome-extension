// Background service worker - handles shortcuts and AI requests

const API_ENDPOINT = 'http://localhost:3000/ask'; // Local backend server

// Handle keyboard shortcut
chrome.commands.onCommand.addListener(async (command) => {
  if (command === 'toggle-overlay') {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.id) {
      chrome.tabs.sendMessage(tab.id, { action: 'toggle-overlay' }).catch(() => {
        // Content script might not be loaded yet, inject it
        chrome.scripting.executeScript({
          target: { tabId: tab.id },
          files: ['content_script.js']
        }).then(() => {
          chrome.tabs.sendMessage(tab.id, { action: 'toggle-overlay' });
        }).catch(console.error);
      });
    }
  }
});

// Handle AI requests from popup and content script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'ask-ai') {
    handleAIRequest(message.question)
      .then(response => sendResponse({ success: true, answer: response }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true; // Keep channel open for async response
  }
});

async function handleAIRequest(question) {
  try {
    const response = await fetch(API_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question })
    });
    
    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }
    
    return await response.text();
  } catch (error) {
    console.error('AI request failed:', error);
    throw error;
  }
}
