//src/components/chat/FloatingChatWindow.tsx
'use client';

import React, { useRef, useEffect, useState } from 'react';
import { useChat } from './ChatProvider';

export function FloatingChatWindow() {
  const { isChatOpen, activeRoom, chatMessages, currentUserId, minimizeChat, closeChat, sendMessage } = useChat();
  const [inputText, setInputText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isChatOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages, isChatOpen]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    sendMessage(inputText);
    setInputText('');
  };

  if (!isChatOpen && !activeRoom) return null;

  return (
    <>
      {!isChatOpen && activeRoom && (
        <button
          onClick={() => { /* เรียก useChat().openChatWith() เพื่อเปิดหน้าต่างแชทขึ้นมาใหม่ก็ได้ครับ */ }}
          className="fixed bottom-4 right-4 bg-blue-600 text-white rounded-full p-4 shadow-lg hover:bg-blue-700 transition z-50 flex items-center gap-2"
        >
          <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center font-bold">
            {activeRoom.partnerName.charAt(0).toUpperCase()}
          </div>
          <span className="font-semibold">Chat with {activeRoom.partnerName}</span>
        </button>
      )}

      {isChatOpen && activeRoom && (
        <div className="fixed bottom-4 right-4 w-full max-w-[360px] h-[500px] max-h-[80vh] bg-white border rounded-xl shadow-2xl flex flex-col z-50 overflow-hidden">
          <div className="p-3 bg-blue-600 text-white flex justify-between items-center shadow-md z-10">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-white text-blue-600 rounded-full flex items-center justify-center font-bold">
                {activeRoom.partnerName.charAt(0).toUpperCase()}
              </div>
              <h3 className="font-semibold truncate max-w-[200px]">{activeRoom.partnerName}</h3>
            </div>
            <div className="flex gap-2">
              <button onClick={minimizeChat} className="hover:text-blue-200 transition px-2">—</button>
              <button onClick={closeChat} className="hover:text-blue-200 transition px-2">✕</button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3 bg-gray-50">
            {chatMessages.length === 0 ? (
              <div className="text-center text-gray-400 mt-auto mb-auto">
                No messages yet. Say hello!
              </div>
            ) : (
              chatMessages.map(msg => {
                const isMe = msg.senderId === currentUserId;
                return (
                  <div 
                    key={msg.id} 
                    className={`max-w-[80%] rounded-2xl px-4 py-2 ${
                      isMe 
                        ? 'bg-blue-600 text-white self-end rounded-tr-sm' 
                        : 'bg-white border text-gray-800 self-start rounded-tl-sm shadow-sm'
                    }`}
                  >
                    <p className="break-words text-sm">{msg.content}</p>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="p-3 bg-white border-t">
            <form onSubmit={handleSend} className="flex gap-2">
              <input 
                type="text" 
                value={inputText}
                onChange={e => setInputText(e.target.value)}
                className="flex-1 border rounded-full px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                placeholder="Type a message..."
              />
              <button 
                type="submit"
                disabled={!inputText.trim()}
                className="bg-blue-600 text-white px-4 py-2 rounded-full text-sm font-medium hover:bg-blue-700 transition disabled:opacity-50"
              >
                Send
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}