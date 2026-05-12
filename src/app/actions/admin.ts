// src/app/actions/admin.ts
"use server";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { z } from "zod";

// Zod Schema สำหรับการ Validate และ Sanitize ฝั่ง Server
const promptPaySchema = z.object({
  promptpayId: z.string()
    .trim()
    .regex(/^[0-9]{10,13}$/, "หมายเลข PromptPay ต้องเป็นตัวเลข 10-13 หลักเท่านั้น"),
  accountName: z.string()
    .trim()
    .min(2, "ชื่อบัญชีต้องมีอย่างน้อย 2 ตัวอักษร")
    .max(100, "ชื่อบัญชียาวเกินไป (สูงสุด 100 ตัวอักษร)"),
});

export async function savePromptPayConfig(rawId: string, rawName: string) {
  // 1. Zod Validation & Sanitization (ป้องกันข้อมูลที่ไม่ได้ผ่านฟอร์มหน้าบ้าน)
  const parsed = promptPaySchema.safeParse({ promptpayId: rawId, accountName: rawName });
  if (!parsed.success) {
    return { success: false, error: parsed.error.errors[0].message };
  }

  // ใช้ข้อมูลที่ผ่านการ Trim และ Validate แล้วเท่านั้น
  const { promptpayId: id, accountName: name } = parsed.data;

  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return cookieStore.getAll() },
        setAll() {}
      }
    }
  );

  // 🔥 2. Server-side Auth Check (ความปลอดภัยที่แท้จริง)
  // Security Note: Frontend auth เป็นแค่ UX เท่านั้น ความปลอดภัยจริงถูกบล็อกไว้ตรงนี้
  const { data: { user } } = await supabase.auth.getUser();

  if (!user || user.email !== process.env.ADMIN_EMAIL) {
    return { success: false, error: "Unauthorized" };
  }

  // TODO: RLS Recommendation
  // ควรเปิด Row Level Security (RLS) ที่ตาราง app_config
  // และจำกัด write access เฉพาะ admin ใน production
  
  const payload = JSON.stringify({ id, name });
  
  // 3. บันทึกหรืออัปเดตตาราง app_config
  const { error } = await supabase
    .from('app_config')
    .upsert({ 
      key: 'promptpay', 
      value: payload,
      updated_at: new Date().toISOString()
    }, { onConflict: 'key' });

  if (error) return { success: false, error: error.message };
  return { success: true };
}