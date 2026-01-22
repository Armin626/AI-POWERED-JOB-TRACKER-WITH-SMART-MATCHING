import { useState, useRef, useEffect } from 'react';
import { chatApi } from '../services/api';

// AI Chat Sidebar Component
export function ChatSidebar({ onJobsFound, onApply }) {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: "Hi! 👋 I'm your AI job assistant. I know about all available jobs. Try:\n\n• \"Show me remote React jobs\"\n• \"What Python positions are available?\"\n• \"How do I upload my resume?\""
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const scrollToBottom = () => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (!input.trim() || loading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setLoading(true);

    try {
      const response = await chatApi.send(userMessage);
      
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: response.message || response.error || 'I couldn\'t process that. Please try again.'
      }]);
    } catch (error) {
      console.error('Chat error:', error);
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please check if the server is running and try again.'
      }]);
    } finally {
      setLoading(false);
      // Keep focus on input
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  };

  const handleKeyDown = (e) => {
    // Prevent scroll when typing
    e.stopPropagation();
  };

  // Format message content (handle markdown-like formatting)
  const formatMessage = (content) => {
    if (!content) return '';
    
    // Simple markdown-like formatting
    return content
      .split('\n')
      .map((line, i) => {
        // Bold text
        line = line.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        return line;
      })
      .join('<br/>');
  };

  return (
    <div className="chat-sidebar" onClick={(e) => e.stopPropagation()}>
      <div className="chat-header">
        <div className="chat-avatar">🤖</div>
        <div>
          <div className="chat-title">AI Assistant</div>
          <div className="chat-subtitle">Ask about jobs or features</div>
        </div>
      </div>

      <div className="chat-messages">
        {messages.map((msg, i) => (
          <div key={i} className={`chat-message ${msg.role}`}>
            <div 
              dangerouslySetInnerHTML={{ 
                __html: formatMessage(msg.content) 
              }} 
            />
          </div>
        ))}
        {loading && (
          <div className="chat-message assistant">
            <div className="loading-spinner"></div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="chat-input-wrapper">
        <form className="chat-input-form" onSubmit={handleSubmit}>
          <input
            ref={inputRef}
            type="text"
            className="chat-input"
            placeholder="Ask about jobs..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={loading}
            autoComplete="off"
          />
          <button 
            type="submit" 
            className="chat-send-btn" 
            disabled={loading || !input.trim()}
          >
            ➤
          </button>
        </form>
      </div>
    </div>
  );
}

export default ChatSidebar;
