// src/app/actions/online.ts
"use server";

import { db } from "@/src/db";
import { onlineUsers } from "@/src/db/schema";
import { sql } from "drizzle-orm";

export async function heartbeat(userId: string) {
  if (typeof userId !== "string" || userId.length === 0) return;

  try {
    await db
      .insert(onlineUsers)
      .values({
        userId,
        lastSeen: new Date(),
      })
      .onConflictDoUpdate({
        target: onlineUsers.userId,
        set: {
          lastSeen: new Date(),
        },
      });
  } catch (error) {
    // ใส่ try-catch ไว้เพื่อป้องกันกรณีที่ Database มีปัญหา แล้วทำให้ฝั่ง Client เกิด Error รบกวนการทำงาน
    console.error("Heartbeat error:", error);
  }
}