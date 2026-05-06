import { useState, useEffect, useRef } from 'react';

export const Chat = ({ socket, lobbyId, username }) => {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const messagesEndRef = useRef(null);
  const messageSetRef = useRef(new Set());

  useEffect(() => {
    if (!socket) return;
    
    const handleMessage = (message) => {
      console.log('Received chat message:', message);
      
      // Prevent duplicates using message ID
      if (messageSetRef.current.has(message._id)) {
        console.log('Duplicate message, skipping:', message._id);
        return;
      }
      
      messageSetRef.current.add(message._id);
      
      setMessages(prev => {
        // Keep only last 100 messages
        const newMessages = [...prev, {
          _id: message._id,
          username: message.username,
          avatar: message.avatar,
          message: message.message,
          timestamp: message.timestamp
        }];
        if (newMessages.length > 100) {
          const removed = newMessages.shift();
          messageSetRef.current.delete(removed._id);
        }
        return newMessages;
      });
    };
    
    const handleHistory = (history) => {
      console.log('Received chat history:', history);
      messageSetRef.current.clear();
      
      const formattedHistory = history.map(msg => ({
        _id: msg._id,
        username: msg.username,
        avatar: msg.avatar,
        message: msg.message,
        timestamp: msg.timestamp
      }));
      
      formattedHistory.forEach(msg => messageSetRef.current.add(msg._id));
      setMessages(formattedHistory);
    };
    
    socket.on('chat_message', handleMessage);
    socket.on('chat_history', handleHistory);
    
    console.log('Chat listeners attached for lobby:', lobbyId);
    
    return () => {
      console.log('Cleaning up chat listeners');
      socket.off('chat_message', handleMessage);
      socket.off('chat_history', handleHistory);
    };
  }, [socket, lobbyId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !socket) return;

    console.log('Sending message:', newMessage.trim());
    socket.emit('chat_message', {
      lobbyId,
      message: newMessage.trim()
    });
    setNewMessage('');
  };

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="flex flex-col h-64 card-minecraft">
      <div className="p-2 border-b-2 border-gray-700 bg-minecraft-wood">
        <span className="font-pixel text-xs text-white">CHAT</span>
      </div>
      
      <div className="flex-1 overflow-y-auto p-2 space-y-2">
        {messages.length === 0 && (
          <div className="text-center text-gray-500 py-4 font-pixel text-[10px]">
            NO MESSAGES YET
          </div>
        )}
        {messages.map((msg, index) => (
          <div key={msg._id || index} className="text-xs break-words">
            <span className="text-gray-500">[{formatTime(msg.timestamp)}]</span>{' '}
            <span className={`font-pixel ${msg.username === username ? 'text-minecraft-diamond' : 'text-minecraft-gold'}`}>
              {msg.username}:
            </span>{' '}
            <span className="text-white font-pixel">{msg.message}</span>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={sendMessage} className="p-2 border-t-2 border-gray-700">
        <div className="flex gap-2">
          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type..."
            className="flex-1 px-2 py-1 font-pixel text-xs bg-dark-card border-2 border-gray-600 text-white focus:outline-none focus:border-minecraft-grass"
          />
          <button 
            type="submit"
            className="px-3 py-1 font-pixel text-xs bg-minecraft-grass text-white border-2 border-gray-700 hover:bg-minecraft-grass-dark"
            disabled={!socket}
          >
            {socket ? 'SEND' : 'OFFLINE'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default Chat;
