import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Copy, Check } from 'lucide-react';

export function ChatMessage({ message, isDark }) {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === 'user';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}   mb-4`}>
      <div
        className="relative max-w-[85%] rounded-2xl px-4 py-3 "
        style={{
          background: isUser ? 'var(--accent-gradient)' : 'var(--message-bg)',
          color: isUser ? '#fff' : 'var(--text-primary)',
          border: isUser ? 'none' : '1px solid var(--message-border)',
          borderBottomRightRadius: isUser ? '4px' : '16px',
          borderBottomLeftRadius: isUser ? '16px' : '4px',
          
        }}
      >
        {isUser ? (
          <p className="text-sm whitespace-pre-wrap leading-relaxed ">{message.text}</p>
        ) : (
          <div className="markdown-content text-sm leading-relaxed">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {message.text}
            </ReactMarkdown>
          </div>
        )}
        
        {!isUser && (
          <button
            onClick={handleCopy}
            className="absolute -bottom-2 -right-2 w-7 h-7 rounded-full flex items-center justify-center transition-all duration-200 hover:scale-110"
            style={{
              background: copied ? 'var(--success)' : 'var(--bg-primary)',
              boxShadow: 'var(--shadow-md)',
              border: '1px solid var(--border-subtle)',
              color: copied ? '#fff' : 'var(--text-muted)'
            }}
            title={copied ? 'Copied!' : 'Copy response'}
          >
            {copied ? (
              <Check className="w-3 h-3" />
            ) : (
              <Copy className="w-3 h-3" />
            )}
          </button>
        )}
      </div>
    </div>
  );
}
