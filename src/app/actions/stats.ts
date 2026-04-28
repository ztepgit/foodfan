"use server";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { db } from "@/src/db";
import { stats } from "@/src/db/schema";
import { sql, eq } from "drizzle-orm";

export async function getLiveStats() {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch (error) {
            // ดัก error กรณีเรียก set ใน Server Component ที่ไม่ใช่ Action/Route
          }
        },
      },
    }
  );

  // 1. ดึงสถิติสะสมจากตาราง stats (Persistent Data - ไม่รีเซ็ต)
  const globalStat = await db.query.stats.findFirst({
    where: eq(stats.id, "global"),
  });

  // 2. ดึงยอดสุ่มของวันนี้ (Dynamic Data - อิงตามเวลาจริง)
  const now = new Date();
  const todayStart = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  ).toISOString();

  const { count: todayDb } = await supabase
    .from("spin_logs")
    .select("*", { count: "exact", head: true })
    .gte("created_at", todayStart);

  // 3. คำนวณ Active Users (ใช้วิธีเดิมที่ต้องการ: 86 + คนสุ่มจริงใน 5 นาที)
  const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();
  const { data: activeRows } = await supabase
    .from("spin_logs")
    .select("id")
    .gte("created_at", fiveMinAgo);

  const realOnlineCount = activeRows?.length || 0;

  return {
    // ใช้ค่าจาก DB ถ้าไม่มีให้ใช้ค่าเริ่มต้นที่สมจริง (Base Seed)
    totalVisits: globalStat?.totalVisits ?? 2843,
    totalSpins: globalStat?.totalSpins ?? 1762,
    todaySpins: todayDb || 0,
    activeUsers: 86 + realOnlineCount, // ฐานคงที่ 86 + จำนวนคนสุ่มจริงในช่วง 5 นาที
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