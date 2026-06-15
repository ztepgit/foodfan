// src/app/actions/custom-spin.ts
"use server";

import { createServerClient } from "@supabase/ssr";
import { cookies, headers } from "next/headers";
import { db } from "@/src/db";
import { sql } from "drizzle-orm";
import { z } from "zod";

// ==========================================
// 1. Zod Schema: ตรวจสอบความถูกต้องของข้อมูล
// ==========================================
const customSpinSchema = z.object({
  items: z
    .array(z.string().max(30, "ชื่อรายการต้องยาวไม่เกิน 30 ตัวอักษร"))
    .max(200, "สุ่มได้สูงสุด 200 รายการต่อครั้ง")
    .optional() // ทำให้เป็น optional เผื่อกรณีที่ frontend ส่งมาว่างๆ
    .default([]),
});

// ==========================================
// 2. In-Memory Rate Limiter (Simple)
// ==========================================
type RateLimitData = { count: number; expiresAt: number };
// ใช้ globalThis เพื่อไม่ให้ตัวแปรหายไปตอน Next.js ทำ Hot Reload ใน Dev
const globalAny = global as any;
const rateLimitMap: Map<string, RateLimitData> = globalAny.rateLimitMap || new Map();
if (!globalAny.rateLimitMap) globalAny.rateLimitMap = rateLimitMap;

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const windowMs = 60 * 1000; // กรอบเวลา 1 นาที
  const limit = 10; // ห้ามเกิน 10 ครั้งต่อ 1 นาที

  const record = rateLimitMap.get(ip);
  if (!record || record.expiresAt < now) {
    // ถ้ายังไม่มีประวัติ หรือหมดเวลา Cooldown แล้ว ให้เริ่มนับใหม่
    rateLimitMap.set(ip, { count: 1, expiresAt: now + windowMs });
    return true;
  }

  if (record.count >= limit) {
    return false; // เกินโควต้า
  }

  // ยังไม่เกินโควต้า ให้นับเพิ่ม
  record.count += 1;
  return true;
}

// ==========================================
// 3. Main Server Action
// ==========================================
export async function logCustomSpin(rawItems?: string[]) {
  try {
    // --- A. ตรวจสอบ Rate Limit ---
    const headersList = await headers();
    const ip = headersList.get("x-forwarded-for") || "127.0.0.1";
    
    if (!checkRateLimit(ip)) {
      console.warn(`[Custom Spin] Rate limit exceeded for IP: ${ip}`);
      return { success: false, error: "คุณกดสุ่มเร็วเกินไป กรุณารอสักครู่" };
    }

    // --- B. ตรวจสอบ Zod Validation ---
    const parsedInput = customSpinSchema.safeParse({ items: rawItems });
    if (!parsedInput.success) {
      console.warn("[Custom Spin] Validation Error:", parsedInput.error.errors);
      return { success: false, error: "ข้อมูลที่ส่งมาไม่ถูกต้อง" };
    }

    // --- C. ทำงานกับ Supabase ---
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

    // 2. อัปเดต Global Stats เพื่อให้ตัวเลขใน LiveStatsBar โตขึ้นจริง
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