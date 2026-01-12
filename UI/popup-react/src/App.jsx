import { useEffect, useRef } from 'react';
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
  const chatAreaRef = useRef(null);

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

  return (
    <div className="flex flex-col h-[500px] bg-white">
      <Header 
        onClose={handleClose}
        onToggleUnlock={toggleUnlock}
        isUnlocked={isUnlocked}
        showClose={true}
        showUnlock={true}
      />
      
      <div 
        ref={chatAreaRef}
        className="flex-1 overflow-y-auto p-4 bg-gray-50"
      >
        {messages.length === 0 && !isLoading ? (
          <div className="flex flex-col items-center justify-center h-full text-gray-400">
            <MessageSquare className="w-12 h-12 mb-3 opacity-50" />
            <p className="text-sm">Paste a question and click send</p>
          </div>
        ) : (
          <>
            {messages.map((msg, idx) => (
              <ChatMessage key={idx} message={msg} />
            ))}
            {isLoading && <Loader />}
          </>
        )}
      </div>

      <ChatInput 
        onSend={sendMessage}
        onReset={resetChat}
        disabled={isLoading}
        inputValue={inputValue}
        setInputValue={setInputValue}
      />
    </div>
  );
}

export default App;
