// src/components/chat/FloatingChatWindow.tsx
'use client';

import React, { useRef, useEffect, useState } from 'react';
import { useChat } from './ChatProvider'; // ปรับ Path ให้ตรง
// 🌟 นำเข้า Hooks ของ TanStack Query และ Icons
import { useChatMessages } from '@/src/hooks/use-chat-queries';
import { Loader2, MessageSquare, AlertCircle } from 'lucide-react';

export function FloatingChatWindow() {
  const {
    isChatOpen, activeRoom, currentUserId, isOpeningRoom,
    minimizeChat, restoreChat, closeChat, sendMessage
  } = useChat();

  const [inputText, setInputText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // 🌟 ใช้ TanStack Query ดึงข้อความ
  const { data: chatMessages = [], isLoading, isError, refetch } = useChatMessages(activeRoom?.id);

  useEffect(() => {
    setInputText('');
  }, [activeRoom?.id]);

  useEffect(() => {
    if (isChatOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages, isChatOpen]);

  const isInputDisabled = isOpeningRoom || isLoading || isError || !activeRoom?.id;

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || isInputDisabled) return;
    sendMessage(inputText);
    setInputText('');
  };

  // ไม่มีห้องแชทให้ทำงานเลย
  if (!isChatOpen && !activeRoom && !isOpeningRoom) return null;

  return (
    <>
      {/* State: ย่อส่วนเป็นปุ่ม (Minimized) */}
      {!isChatOpen && activeRoom && (
        <button
          onClick={restoreChat}
          className="fixed bottom-4 right-4 bg-primary text-primary-foreground rounded-full p-4 shadow-lg hover:brightness-110 transition z-50 flex items-center gap-3"
        >
          <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center font-bold">
            {activeRoom.partnerName.charAt(0).toUpperCase()}
          </div>
          <span className="font-semibold pr-2">Chat</span>
        </button>
      )}

      {/* State: เปิดหน้าต่างแชท (Maximized) */}
      {isChatOpen && (
        <div className="fixed bottom-4 right-4 w-full max-w-[350px] h-[500px] max-h-[80vh] bg-card border border-border rounded-xl shadow-2xl flex flex-col z-50 overflow-hidden">

          {/* Header */}
          <div className="p-3 bg-primary text-primary-foreground flex justify-between items-center shadow-sm z-10 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center font-bold shrink-0">
                {activeRoom?.partnerName ? activeRoom.partnerName.charAt(0).toUpperCase() : '?'}
              </div>
              <h3 className="font-semibold truncate">
                {isOpeningRoom ? 'Starting chat...' : activeRoom?.partnerName}
              </h3>
            </div>
            <div className="flex gap-1 shrink-0 ml-2">
              <button onClick={minimizeChat} className="hover:bg-white/10 rounded px-2 py-1 transition" title="Minimize">—</button>
              <button onClick={closeChat} className="hover:bg-white/10 rounded px-2 py-1 transition" title="Close">✕</button>
            </div>
          </div>

          {/* Body: Area */}
          <div className="flex-1 overflow-y-auto p-4 flex flex-col bg-muted/30">

            {/* สถานะ 1: กำลังสร้างห้อง */}
            {isOpeningRoom && (
              <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground gap-2">
                <Loader2 className="w-6 h-6 animate-spin" />
                <p className="text-sm">Preparing room...</p>
              </div>
            )}

            {/* สถานะ 2: สร้างห้องสำเร็จ แต่กำลังโหลดข้อความเก่า */}
            {!isOpeningRoom && activeRoom && isLoading && (
              <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground gap-2">
                <Loader2 className="w-6 h-6 animate-spin" />
                <p className="text-sm">Loading history...</p>
              </div>
            )}

            {/* สถานะ 3: โหลดข้อมูลล้มเหลว */}
            {!isOpeningRoom && activeRoom && isError && (
              <div className="flex-1 flex flex-col items-center justify-center text-destructive gap-3 text-center p-4">
                <AlertCircle className="w-8 h-8 opacity-80" />
                <p className="text-sm font-medium">Failed to load messages</p>
                <button
                  onClick={() => refetch()}
                  className="mt-2 text-xs bg-secondary text-secondary-foreground px-3 py-1.5 rounded-full hover:brightness-110"
                >
                  Try Again
                </button>
              </div>
            )}

            {/* สถานะ 4: โหลดสำเร็จ แสดงข้อความ */}
            {!isOpeningRoom && activeRoom && !isLoading && !isError && (
              <div className="flex flex-col gap-3 min-h-full justify-end">
                {chatMessages.length === 0 ? (
                  <div className="flex flex-col items-center text-muted-foreground my-auto opacity-70">
                    <MessageSquare className="w-10 h-10 mb-2" />
                    <p className="text-sm">Say hello to {activeRoom.partnerName}!</p>
                  </div>
                ) : (
                  chatMessages.map(msg => {
                    const isMe = msg.senderId === currentUserId;
                    return (
                      <div
                        key={msg.id}
                        className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm ${
                          isMe
                            ? 'bg-primary text-primary-foreground self-end rounded-br-sm'
                            : 'bg-card border border-border/50 text-foreground self-start rounded-bl-sm shadow-sm'
                        }`}
                      >
                        <p className="break-words leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} className="h-px w-full" />
              </div>
            )}
          </div>

          {/* Input Area */}
          <div className="p-3 bg-card border-t border-border shrink-0">
            <form onSubmit={handleSend} className="flex gap-2 relative">
              <input
                type="text"
                value={inputText}
                onChange={e => setInputText(e.target.value)}
                disabled={isInputDisabled}
                className="flex-1 bg-muted border border-border/50 rounded-full pl-4 pr-16 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary focus:bg-card transition-colors disabled:opacity-50"
                placeholder="Message..."
                autoComplete="off"
              />
              <button
                type="submit"
                disabled={!inputText.trim() || isInputDisabled}
                className="absolute right-1 top-1 bottom-1 bg-primary text-primary-foreground px-4 rounded-full text-xs font-semibold hover:brightness-110 transition disabled:opacity-50"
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