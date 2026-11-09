"use client";

import { useEffect, useState, useRef } from "react";
import { io, Socket } from "socket.io-client";
import { supabase } from "@/lib/supabase";

export function ChatTestComponent() {
  const [status, setStatus] = useState<string>("Checking auth...");
  
  // ใช้ useRef เพื่อให้ Socket และ Token รอดจากการ Re-render ของ React Strict Mode
  const socketRef = useRef<Socket | null>(null);
  const currentTokenRef = useRef<string | null>(null);

  useEffect(() => {
    const initSocket = (token: string) => {
      // 🌟 ป้องกันการเชื่อมต่อซ้ำ หากมี Socket อยู่แล้วและ Token เป็นตัวเดิม
      if (socketRef.current && currentTokenRef.current === token) {
        return;
      }

      // หากมี Socket เก่าแต่ Token เปลี่ยน (เช่น TOKEN_REFRESHED) ให้ Disconnect ของเก่าก่อน
      if (socketRef.current) {
        socketRef.current.disconnect();
      }

      setStatus("Connecting to Chat Server (Port 8080)...");
      currentTokenRef.current = token;

      const socket = io("http://localhost:8080", {
        auth: { token },
        transports: ['websocket'], // Force websocket เพื่อหลีกเลี่ยง xhr poll error
      });

      socketRef.current = socket;

      // 🌟 รับ Event pong จาก Backend
      socket.on("pong", (response: unknown) => {
        console.log("Response from server:", response);
      });

      socket.on("connect", () => {
        setStatus("✅ Connected to Chat Server");
        console.log("✅ Connected to Chat Server");

        // ทดสอบส่ง Event ไปหา NestJS แบบไม่มี Callback
        socket.emit("ping", "Test from Next.js");
      });

      socket.on("disconnect", (reason) => {
        setStatus(`❌ Disconnected from Chat Server (${reason})`);
        console.log(`❌ Disconnected from Chat Server (${reason})`);
      });

      socket.on("connect_error", (err: Error) => {
        setStatus(`⚠️ Connection Error: ${err.message}`);
        console.error("Socket connection error:", err.message);
      });
    };

    // 1. ตรวจสอบ Session ครั้งแรกทันทีที่ Mount
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.access_token) {
        initSocket(session.access_token);
      } else {
        setStatus("No token found. Please log in first.");
      }
    });

    // 2. ดักจับเหตุการณ์ Auth State Changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      console.log(`Auth event: ${event}`);

      if (session?.access_token) {
        // จัดการ INITIAL_SESSION, SIGNED_IN และ TOKEN_REFRESHED
        if (event === "INITIAL_SESSION" || event === "SIGNED_IN" || event === "TOKEN_REFRESHED") {
          initSocket(session.access_token);
        }
      } else if (event === "SIGNED_OUT") {
        setStatus("Logged out. Socket disconnected.");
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
    <div className="p-4 mt-4 bg-gray-100 rounded-md border text-black shadow-sm">
      <strong>Status: </strong> {status}
    </div>
  );
}