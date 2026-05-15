// src/app/actions/custom-spin.ts
"use server";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { db } from "@/src/db";
import { sql } from "drizzle-orm";

export async function logCustomSpin() {
  try {
    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() { return cookieStore.getAll() },
          setAll() {} // ไม่ต้อง set
        }
      }
    );

    // 1. บันทึกแค่ Event การสุ่มลง Custom Table (ไม่เก็บข้อมูลส่วนตัว)
    const { error: insertError } = await supabase
      .from('custom_spin_events')
      .insert([{}]);

    if (insertError) {
      console.error("[Custom Spin] Supabase Error:", insertError);
      return { success: false, error: "Failed to log event" };
    }

    // 2. อัปเดต Global Stats เพื่อให้ตัวเลขใน LiveStatsBar (ผ่าน Polling) โตขึ้นจริง
    try {
      await db.execute(sql`
        INSERT INTO stats (id, total_visits, total_spins)
        VALUES ('global', 0, 1)
        ON CONFLICT (id) DO UPDATE 
        SET total_spins = stats.total_spins + 1, updated_at = NOW()
      `);
    } catch (statError) {
      console.error("[Custom Spin] Update global stats error:", statError);
    }

    return { success: true };
  } catch (error) {
    console.error("[Custom Spin] Server Exception:", error);
    return { success: false, error: "Internal Server Error" };
  }
}