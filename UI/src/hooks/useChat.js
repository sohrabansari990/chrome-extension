import { useState, useEffect, useCallback } from 'react';

export function useChat() {
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [inputValue, setInputValue] = useState('');

  // Load chat history
  useEffect(() => {
    const loadMessages = async () => {
      try {
        if (typeof chrome !== 'undefined' && chrome.storage) {
          const { messages = [] } = await chrome.storage.local.get('messages');
          setMessages(messages);
        }
      } catch (err) {
        console.error('Failed to load messages:', err);
      }
    };
    loadMessages();

    // Listen for storage changes
    if (typeof chrome !== 'undefined' && chrome.storage) {
      const handleChange = (changes) => {
        if (changes.messages) {
          setMessages(changes.messages.newValue || []);
        }
      };
      chrome.storage.onChanged.addListener(handleChange);
      return () => chrome.storage.onChanged.removeListener(handleChange);
    }
  }, []);

  const addMessage = useCallback(async (role, text) => {
    const newMessage = { role, text, timestamp: Date.now() };
    const newMessages = [...messages, newMessage];
    setMessages(newMessages);
    
    if (typeof chrome !== 'undefined' && chrome.storage) {
      await chrome.storage.local.set({ messages: newMessages });
    }
    
    return newMessages;
  }, [messages]);

  const sendMessage = useCallback(async (question) => {
    if (!question.trim() || isLoading) return;

    setIsLoading(true);
    
    // Add user message
    const updatedMessages = [...messages, { role: 'user', text: question, timestamp: Date.now() }];
    setMessages(updatedMessages);
    
    if (typeof chrome !== 'undefined' && chrome.storage) {
      await chrome.storage.local.set({ messages: updatedMessages });
    }

    try {
      let response;
      
      if (typeof chrome !== 'undefined' && chrome.runtime) {
        response = await chrome.runtime.sendMessage({
          action: 'ask-ai',
          question: question
        });
      } else {
        // Development mode - call backend directly
        const backendResponse = await fetch('https://chrome-extension-lemon.vercel.app/ask', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ question: question })
        });
        
        const data = await backendResponse.json();
        response = { success: true, answer: data.answer };
      }

      const aiMessage = { 
        role: 'ai', 
        text: response.success ? response.answer : `Error: ${response.error || 'Failed to get response'}`,
        timestamp: Date.now() 
      };
      
      const finalMessages = [...updatedMessages, aiMessage];
      setMessages(finalMessages);
      
      if (typeof chrome !== 'undefined' && chrome.storage) {
        await chrome.storage.local.set({ messages: finalMessages });
      }
    } catch (error) {
      const errorMessage = { role: 'ai', text: `Error: ${error.message}`, timestamp: Date.now() };
      const finalMessages = [...updatedMessages, errorMessage];
      setMessages(finalMessages);
      
      if (typeof chrome !== 'undefined' && chrome.storage) {
        await chrome.storage.local.set({ messages: finalMessages });
      }
    }

    setIsLoading(false);
  }, [messages, isLoading]);

  const resetChat = useCallback(async () => {
    setMessages([]);
    if (typeof chrome !== 'undefined' && chrome.storage) {
      await chrome.storage.local.set({ messages: [] });
    }
  }, []);

  return {
    messages,
    isLoading,
    inputValue,
    setInputValue,
    sendMessage,
    resetChat,
  };
}
