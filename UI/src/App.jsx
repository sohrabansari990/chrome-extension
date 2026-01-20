import { useEffect, useRef, useState } from 'react';
import { Header } from './components/Header';
import { ChatMessage } from './components/ChatMessage';
import { ChatInput } from './components/ChatInput';
import { Loader } from './components/Loader';
import { useChat } from './hooks/useChat';
import { useSelectionUnlock } from './hooks/useSelectionUnlock';
import { MessageSquare } from 'lucide-react';

function App() {
  const { messages, isLoading, inputValue, setInputValue, sendMessage, resetChat } = useChat();
  const { isUnlocked, toggleUnlock } = useSelectionUnlock();
  const [isDark, setIsDark] = useState(false);
  const chatAreaRef = useRef(null);

  // Load theme preference
  useEffect(() => {
    if (typeof chrome !== 'undefined' && chrome.storage) {
      chrome.storage.local.get('isDark').then(({ isDark: storedDark }) => {
        setIsDark(storedDark || false);
      });
    }
  }, []);

  // Apply theme class
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    if (typeof chrome !== 'undefined' && chrome.storage) {
      chrome.storage.local.set({ isDark: isDark });
    }
  }, [isDark]);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    if (chatAreaRef.current) {
      chatAreaRef.current.scrollTop = chatAreaRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  // Listen for selected text from content script
  useEffect(() => {
    if (typeof chrome !== 'undefined' && chrome.runtime) {
      const handleMessage = (message) => {
        if (message.action === 'selected-text' && message.text) {
          setInputValue(prev => prev ? prev + '\n' + message.text : message.text);
        }
      };
      chrome.runtime.onMessage.addListener(handleMessage);
      return () => chrome.runtime.onMessage.removeListener(handleMessage);
    }
  }, [setInputValue]);

  const handleClose = () => {
    window.close();
  };

  const toggleTheme = () => {
    setIsDark(!isDark);
  };

  return (
    <div className="flex flex-col h-130 overflow-hidden" style={{ background: 'var(--bg-primary)' }}>
      <Header 
        onClose={handleClose}
        onToggleUnlock={toggleUnlock}
        isUnlocked={isUnlocked}
        onToggleTheme={toggleTheme}
        isDark={isDark}
        showClose={true}
        showUnlock={true}
      />
      
      <div 
        ref={chatAreaRef}
        className="flex-1 overflow-y-auto p-4"
        style={{ background: 'var(--bg-secondary)' }}
      >
        {messages.length === 0 && !isLoading ? (
          <div className="flex flex-col items-center justify-center h-full" style={{ color: 'var(--text-muted)' }}>
            <MessageSquare className="w-14 h-14 mb-4  opacity-40" />
            <p className="text-sm font-medium">Ask me anything</p>
            <p className="text-xs mt-1 opacity-70">Paste a question to get started</p>
          </div>
        ) : (
          <>
            {messages.map((msg, idx) => (
              <ChatMessage key={idx} message={msg} isDark={isDark} />
            ))}
            {isLoading && <Loader isDark={isDark} />}
          </>
        )}
      </div>

      <ChatInput 
        onSend={sendMessage}
        onReset={resetChat}
        disabled={isLoading}
        inputValue={inputValue}
        setInputValue={setInputValue}
        isDark={isDark}
      />
    </div>
  );
}

export default App;
