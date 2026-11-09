"use client";

import { useEffect, useState } from "react";
import { io, Socket } from "socket.io-client";
import { supabase } from "@/lib/supabase";

export function ChatTestComponent() {
  const [status, setStatus] = useState<string>("Checking auth...");

  useEffect(() => {
    // 🌟 ประกาศ socket ไว้ด้านนอกสุดของ useEffect เพื่อให้ Cleanup เข้าถึงได้
    let socket: Socket | null = null;

    const initSocket = (token: string) => {
      // ถ้าเชื่อมต่ออยู่แล้ว ให้ทำการอัปเดต Token และเชื่อมต่อใหม่ (กรณี Token Refreshed)
      if (socket) {
        socket.auth = { token };
        socket.disconnect().connect();
        return;
      }

      setStatus("Connecting to Chat Server (Port 8080)...");

      socket = io("http://localhost:8080", {
        auth: { token },
      });

      // เพิ่มตรงนี้
      socket.on("pong", (response: unknown) => {
        console.log("Response from server:", response);
      });

      socket.on("connect", () => {
        setStatus("✅ Connected to Chat Server");
        console.log("✅ Connected to Chat Server");

        // ทดสอบส่ง Event ไปหา NestJS
        socket?.emit("ping", "Test from Next.js");
      });

      socket.on("disconnect", () => {
        setStatus("❌ Disconnected from Chat Server");
        console.log("❌ Disconnected from Chat Server");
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

    // 2. ดักจับเหตุการณ์ Auth State Changes (Login, Logout, Token หมดอายุแล้ว Refresh ใหม่)
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      console.log(`Auth event: ${event}`);

      if (session?.access_token) {
        // อัปเดตการเชื่อมต่อเมื่อ Login หรือ Token ถูก Refresh
        if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") {
          initSocket(session.access_token);
        }
      } else if (event === "SIGNED_OUT") {
        // ตัดการเชื่อมต่อทันทีเมื่อ Logout
        setStatus("Logged out. Socket disconnected.");
        if (socket) {
          socket.disconnect();
          socket = null;
        }
      }
    });

    // 3. Cleanup อย่างถูกต้องเมื่อ Component โดนทำลาย (ออกจากหน้าแชท)
    return () => {
      subscription.unsubscribe(); // หยุดฟัง Auth State
      if (socket) {
        socket.disconnect(); // ตัดการเชื่อมต่อ Socket ป้องกัน Memory Leak
        socket = null;
      }
    };
  }, []);

  return (
    <div className="p-4 mt-4 bg-gray-100 rounded-md border text-black shadow-sm">
      <strong>Status: </strong> {status}
    </div>
  );
}
