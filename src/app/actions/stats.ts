// src/app/actions/stats.ts
"use server";

import { db } from "@/src/db";
import { stats, spinLogs, onlineUsers } from "@/src/db/schema";
import { sql, eq } from "drizzle-orm";

export async function getLiveStats() {
  // 1. ดึงสถิติสะสมจากตาราง stats (Persistent Data - ไม่รีเซ็ต)
  const globalStat = await db.query.stats.findFirst({
    where: eq(stats.id, "global"),
  });

  // 2. ดึงยอดการสุ่มของวันนี้ (ใช้ Drizzle แทน Supabase Client เพื่อความเร็วและเป็นมาตรฐานเดียวกัน)
  const todaySpinsResult = await db
    .select({ count: sql<number>`count(*)` })
    .from(spinLogs)
    .where(sql`created_at >= date_trunc('day', now())`);

  const todaySpins = Number(todaySpinsResult[0]?.count || 0);

  // 3. 🔥 นับคนออนไลน์จริง (Real Active Users) จากตาราง onlineUsers (ภายใน 60 วิ)
  const activeUsersResult = await db
    .select({ count: sql<number>`count(*)` })
    .from(onlineUsers)
    .where(sql`last_seen > now() - interval '60 seconds'`);

  const realOnlineCount = Number(activeUsersResult[0]?.count || 0);

  return {
    // ใช้ค่าจาก DB ถ้าไม่มีให้ใช้ค่าเริ่มต้นที่สมจริง (Base Seed)
    totalVisits: globalStat?.totalVisits ?? 2843,
    totalSpins: globalStat?.totalSpins ?? 1762,
    todaySpins,
    // 🌟 พระเอกของเรา: ยืนพื้น 86 คน + จำนวนผู้ใช้ออนไลน์จริงๆ จากระบบ Heartbeat
    activeUsers: 86 + realOnlineCount, 
  };
}

/**
 * 👉 ยิงเพื่อเพิ่มยอดคนเข้าเว็บ (Total Visits)
 * เรียกใช้ใน useEffect ของหน้า HomePage (จำกัด 1 ครั้งต่อ Session)
 */
export async function incrementVisit() {
  await db.execute(sql`
    INSERT INTO stats (id, total_visits, total_spins)
    VALUES ('global', 1, 0)
    ON CONFLICT (id) DO UPDATE 
    SET total_visits = stats.total_visits + 1, updated_at = NOW()
  `);
}

/**
 * 👉 ยิงเพื่อเพิ่มยอดการสุ่มรวม (Total Spins)
 * สามารถเรียกใช้ในฟังก์ชัน logSpin()
 */
export async function incrementSpinStat() {
  await db.execute(sql`
    INSERT INTO stats (id, total_visits, total_spins)
    VALUES ('global', 0, 1)
    ON CONFLICT (id) DO UPDATE 
    SET total_spins = stats.total_spins + 1, updated_at = NOW()
  `);
}