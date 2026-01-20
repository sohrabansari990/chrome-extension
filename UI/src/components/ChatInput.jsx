import { useState, useRef, useEffect } from 'react';
import { Send, RotateCcw } from 'lucide-react';

export function ChatInput({ onSend, onReset, disabled, inputValue, setInputValue, isDark }) {
  const textareaRef = useRef(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 120) + 'px';
    }
  }, [inputValue]);

  const handleSubmit = () => {
    const trimmed = inputValue.trim();
    if (trimmed && !disabled) {
      onSend(trimmed);
      setInputValue('');
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="p-3" style={{ background: 'var(--bg-primary)', borderTop: '1px solid var(--border-color)' }}>
      <div className="relative flex justify-center items-center  ">
        <textarea
          ref={textareaRef}
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask me anything... (Shift+Enter for newline)"
          disabled={disabled}
          className="w-full min-h-15 max-h-30 px-4  pr-24 text-sm rounded-xl  resize-none focus:outline-none transition-all duration-200"
          style={{
            background: 'var(--input-bg)',
            color: 'var(--text-primary)',
            border: '2px solid var(--border-color)'
          }}
          rows={2}
        />
        <div className="absolute right-2 bottom-2 flex items-center gap-1">
          <button
            onClick={onReset}
            className="w-9 h-9 rounded-lg flex items-center justify-center transition-all duration-200 hover:opacity-80"
            style={{ 
              background: '#fee2e2',
              color: '#dc2626'
            }}
            title="Reset chat"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            onClick={handleSubmit}
            disabled={disabled || !inputValue.trim()}
            className="w-9 h-9 rounded-lg flex items-center justify-center transition-all duration-200 hover:opacity-90 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
            style={{ 
              background: 'var(--accent-gradient)',
              color: '#fff'
            }}
            title="Send message"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
      <p className="text-xs mt-2 text-center" style={{ color: 'var(--text-muted)' }}>
        💡 Select text on page to auto-fill
      </p>
    </div>
  );
}
