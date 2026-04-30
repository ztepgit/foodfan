// src/hooks/useHeartbeat.ts
"use client";

import { useEffect } from "react";
import { heartbeat } from "@/src/app/actions/online";
import { useAuth } from "@/src/providers/auth-provider";

export function useHeartbeat() {
  const { user } = useAuth();

  useEffect(() => {
    // ถ้ายังไม่ได้ล็อกอิน ไม่ต้องส่ง Heartbeat
    if (!user?.id) return;

    // ส่งสัญญาณไปบอกว่าออนไลน์อยู่ ทันทีที่โหลดหน้าจอเสร็จ หรือ User เปลี่ยนไป
    heartbeat(user.id);

    // ตั้งเวลาให้ส่งสัญญาณ (Ping) ไปบอก Server ทุกๆ 30 วินาที
    const interval = setInterval(() => {
      heartbeat(user.id);
    }, 30000); 

    // Cleanup: ล้าง Interval ทิ้งเมื่อ Component ถูกทำลายหรือ User Logout
    return () => clearInterval(interval);
  }, [user?.id]);
}