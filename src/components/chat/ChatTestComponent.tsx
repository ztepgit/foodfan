//src/components/chat/ChatTestComponent.tsx
'use client';

import { useEffect, useState, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { supabase } from '@/lib/supabase';

// กำหนด Type ของข้อมูล
type ChatUser = { id: string; name: string | null };
type ChatMessage = { id: string; content: string; senderId: string; createdAt: Date };

export function ChatTestComponent() {
  const [status, setStatus] = useState<string>('Checking auth...');
  
  // ใช้ useRef เพื่อให้ Socket และ Token รอดจากการ Re-render ของ React Strict Mode
  const socketRef = useRef<Socket | null>(null);
  const currentTokenRef = useRef<string | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  // State สำหรับจัดการหน้า UI
  const [users, setUsers] = useState<ChatUser[]>([]);
  const [activeRoom, setActiveRoom] = useState<{ id: string, partnerId: string, partnerName: string } | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  
  // ใช้ useRef สำหรับการ Scroll ข้อความไปล่างสุด
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // ฟังก์ชันเลื่อน Scroll ไปล่างสุดเสมอเมื่อมีข้อความใหม่
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [chatMessages]);

  // ฟังก์ชันดึง Token ปัจจุบันเพื่อไว้ใช้เรียก API
  const getToken = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token;
  };

  // โหลดรายชื่อผู้ใช้ (Sidebar)
  const fetchUsers = async () => {
    const token = await getToken();
    if (!token) return;
    try {
      const res = await fetch('http://localhost:8080/chat/users', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setUsers(data);
      }
    } catch (error) {
      console.error('Failed to fetch users', error);
    }
  };

  // เปิดหรือสร้างห้องแชท (เมื่อคลิกที่ชื่อ)
  const openDmRoom = async (partnerId: string, partnerName: string | null) => {
    const token = await getToken();
    if (!token) return;

    try {
      // 1. ขอห้อง (API POST ที่เปลี่ยนมา)
      const resRoom = await fetch(`http://localhost:8080/chat/dm/${partnerId}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (!resRoom.ok) {
          throw new Error('Failed to open room');
      }
      
      const room = await resRoom.json();
      setActiveRoom({ id: room.id, partnerId, partnerName: partnerName || 'Unknown User' });

      // 2. โหลดประวัติแชท (API GET)
      const resMsg = await fetch(`http://localhost:8080/chat/messages/${room.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (resMsg.ok) {
        const msgs = await resMsg.json();
        setChatMessages(msgs);
      }

      // 3. แจ้งให้ Socket เข้าร่วมห้อง
      if (socketRef.current) {
        // หากเปลี่ยนไปคลิกคนอื่น ให้รับรองการสลับห้องที่ Gateway
        socketRef.current.emit('join_room', room.id);
      }

    } catch (error) {
      console.error('Error opening DM', error);
    }
  };

  // ส่งข้อความ
  const sendMessage = () => {
    if (!inputText.trim() || !activeRoom || !socketRef.current) return;

    socketRef.current.emit('send_message', {
      roomId: activeRoom.id,
      content: inputText
    });
    
    setInputText('');
  };

  useEffect(() => {
    const initSocket = (token: string, userId: string) => {
      setCurrentUserId(userId);
      fetchUsers(); // โหลดรายชื่อทันทีเมื่อล็อกอินได้

      // 🌟 ป้องกันการเชื่อมต่อซ้ำ หากมี Socket อยู่แล้วและ Token เป็นตัวเดิม
      if (socketRef.current && currentTokenRef.current === token) {
        return;
      }

      // หากมี Socket เก่าแต่ Token เปลี่ยน (เช่น TOKEN_REFRESHED) ให้ Disconnect ของเก่าก่อน
      if (socketRef.current) {
        socketRef.current.disconnect();
      }

      setStatus('Connecting to Chat Server (Port 8080)...');
      currentTokenRef.current = token;

      const socket = io('http://localhost:8080', {
        auth: { token },
        transports: ['websocket'], // Force websocket เพื่อหลีกเลี่ยง xhr poll error
      });

      socketRef.current = socket;

      // 🌟 รับ Event pong จาก Backend
      socket.on("pong", (response: unknown) => {
        console.log("Response from server:", response);
      });

      socket.on('connect', () => {
        setStatus('✅ Connected to Chat Server');
        console.log('✅ Connected to Chat Server');

        // ทดสอบส่ง Event ไปหา NestJS แบบไม่มี Callback
        socket.emit("ping", "Test from Next.js");
      });

      // 🌟 รับข้อความใหม่
      socket.on('new_message', (message: ChatMessage) => {
        setActiveRoom(currentActiveRoom => {
          // จะเพิ่มข้อความลงจอ ก็ต่อเมื่อเรากำลังเปิดห้องของข้อความนี้อยู่
          if (currentActiveRoom) {
            setChatMessages(prev => [...prev, message]);
          }
          return currentActiveRoom;
        });
      });

      socket.on('disconnect', (reason) => {
        setStatus(`❌ Disconnected from Chat Server (${reason})`);
        console.log(`❌ Disconnected from Chat Server (${reason})`);
      });

      socket.on('connect_error', (err: Error) => {
        setStatus(`⚠️ Connection Error: ${err.message}`);
        console.error('Socket connection error:', err.message);
      });
    };

    // 1. ตรวจสอบ Session ครั้งแรกทันทีที่ Mount
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.access_token) {
        initSocket(session.access_token, session.user.id);
      } else {
        setStatus('No token found. Please log in first.');
      }
    });

    // 2. ดักจับเหตุการณ์ Auth State Changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      console.log(`Auth event: ${event}`);

      if (session?.access_token) {
        // จัดการ INITIAL_SESSION, SIGNED_IN และ TOKEN_REFRESHED
        if (event === 'INITIAL_SESSION' || event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
          initSocket(session.access_token, session.user.id);
        }
      } else if (event === 'SIGNED_OUT') {
        setStatus('Logged out. Socket disconnected.');
        setCurrentUserId(null);
        if (socketRef.current) {
          socketRef.current.disconnect();
          socketRef.current = null;
          currentTokenRef.current = null;
        }
      }
    });

    // 3. Cleanup เมื่อ Component Unmount (หรือเมื่อ Strict Mode สั่ง Re-mount)
    return () => {
      subscription.unsubscribe(); // หยุดฟัง Auth State
      if (socketRef.current) {
        socketRef.current.disconnect(); // ตัดการเชื่อมต่อ Socket ป้องกัน Memory Leak
        socketRef.current = null;
        currentTokenRef.current = null;
      }
    };
  }, []);

  return (
    <div className="flex flex-col h-[600px] border rounded-lg bg-white overflow-hidden shadow-md">
      {/* Header Status */}
      <div className="p-3 bg-gray-50 border-b text-sm font-medium text-gray-700">
        Status: {status}
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar: รายชื่อผู้ใช้ */}
        <div className="w-1/3 border-r bg-gray-50 flex flex-col">
          <div className="p-4 border-b bg-white font-bold text-gray-800">
            Contacts
          </div>
          <div className="overflow-y-auto p-2">
            {users.map(u => (
              <div 
                key={u.id}
                onClick={() => openDmRoom(u.id, u.name)}
                className={`p-3 cursor-pointer rounded-lg mb-2 transition-all ${
                  activeRoom?.partnerId === u.id 
                    ? 'bg-blue-100 text-blue-800 shadow-sm' 
                    : 'bg-white hover:bg-gray-100 text-gray-700'
                }`}
              >
                <div className="font-medium truncate">{u.name || 'Anonymous User'}</div>
              </div>
            ))}
            {users.length === 0 && (
              <p className="text-sm text-gray-500 text-center p-4">No other users found.</p>
            )}
          </div>
        </div>

        {/* Chat Area: หน้าต่างสนทนา */}
        <div className="w-2/3 flex flex-col bg-white">
          {activeRoom ? (
            <>
              {/* ชื่อคนที่เราคุยด้วย */}
              <div className="p-4 border-b bg-white shadow-sm z-10 flex items-center">
                <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white font-bold mr-3">
                  {activeRoom.partnerName.charAt(0).toUpperCase()}
                </div>
                <h3 className="font-bold text-gray-800">{activeRoom.partnerName}</h3>
              </div>

              {/* Message History */}
              <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3 bg-gray-50">
                {chatMessages.length === 0 ? (
                  <div className="text-center text-gray-400 mt-10">
                    No messages yet. Say hello!
                  </div>
                ) : (
                  chatMessages.map(msg => {
                    const isMe = msg.senderId === currentUserId;
                    return (
                      <div 
                        key={msg.id} 
                        className={`max-w-[75%] rounded-2xl px-4 py-2 ${
                          isMe 
                            ? 'bg-blue-500 text-white self-end rounded-tr-sm' 
                            : 'bg-white border text-gray-800 self-start rounded-tl-sm shadow-sm'
                        }`}
                      >
                        <p className="break-words">{msg.content}</p>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Input Area */}
              <div className="p-4 bg-white border-t">
                <form 
                  onSubmit={(e) => { e.preventDefault(); sendMessage(); }}
                  className="flex gap-2"
                >
                  <input 
                    type="text" 
                    value={inputText}
                    onChange={e => setInputText(e.target.value)}
                    className="flex-1 border rounded-full px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent"
                    placeholder="Message..."
                  />
                  <button 
                    type="submit"
                    disabled={!inputText.trim()}
                    className="bg-blue-600 text-white px-5 py-2 rounded-full font-medium hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Send
                  </button>
                </form>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-gray-400 bg-gray-50">
              <div className="text-4xl mb-4">💬</div>
              <p>Select a user to start chatting</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}