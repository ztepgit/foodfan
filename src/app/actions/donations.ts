// src/app/actions/donations.ts
"use server"

import { createServerClient } from '@supabase/ssr'
import { createClient } from '@supabase/supabase-js' 
import { cookies } from 'next/headers'
import { revalidatePath } from "next/cache"
import { z } from "zod";

// ==========================================
// 🎯 Tier System Config (STATIC)
// ==========================================
export const TIERS = [
  { min: 0, label: "Starter", emoji: null },
  { min: 20, label: "Booster", emoji: "☕" },
  { min: 50, label: "Star Booster", emoji: "⭐" },
  { min: 100, label: "Hype Booster", emoji: "🔥" },
  { min: 500, label: "Rocket Booster", emoji: "🚀" },
  { min: 1000, label: "Elite Booster", emoji: "💎" },
];

// ==========================================
// 🛠 Server Utility Functions
// ==========================================

export async function getUserTotalDonation(userId: string, supabaseAdminClient: any): Promise<number> {
    // 🌟 ดึงยอดรวมจากตาราง payments (ที่ verified แล้ว) ของ user นั้นๆ
    const { data, error } = await supabaseAdminClient
      .from('payments')
      .select('amount')
      .eq('user_id', userId)
      .eq('status', 'verified');
  
    if (error) {
      console.error("Error fetching total donation:", error);
      return 0; // คืนค่า 0 หากมี error
    }
  
    // รวมยอดทั้งหมด[cite: 5]
    const total = data?.reduce((acc: number, curr: any) => acc + Number(curr.amount || 0), 0) || 0;
    return total;
}

export function getUserTier(totalAmount: number) {
  // ค้นหา Tier สูงสุดที่ปลดล็อคแล้ว (reverse เพื่อหาค่าที่มากที่สุดก่อน)[cite: 5]
  return [...TIERS].reverse().find((t) => totalAmount >= t.min) || TIERS[0];
}

export function getAvailableEmojis(totalAmount: number) {
  return TIERS.filter((t) => totalAmount >= t.min).map((t) => t.emoji); //[cite: 5]
}

export function getNextTier(totalAmount: number) {
  return TIERS.find((t) => totalAmount < t.min) || null; //[cite: 5]
}

// ==========================================
// 🚀 Main Server Actions (โดเนท)
// ==========================================

export async function verifyAndSaveDonation(amount: number) {
  try {
    const cookieStore = await cookies()

    // 🌟 Client สำหรับ User (ติดเงื่อนไข RLS)
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() { return cookieStore.getAll() },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options)
            })
          },
        },
      }
    )

    // 🌟 Admin Client สำหรับเจาะทะลุ RLS (ใช้เฉพาะใน Server เท่านั้น)
    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY! 
    )

    // 1. เช็คสิทธิ์ผู้ใช้
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return { success: false, error: "กรุณาเข้าสู่ระบบก่อนดำเนินการ" }
    }

    // ดึงชื่อ, รูปภาพ และ emoji จากโปรไฟล์จริง
    const { data: profile } = await supabase
      .from('users')
      .select('name, avatar_url, emoji') // 🌟 ดึง emoji มาด้วย
      .eq('id', user.id)
      .maybeSingle() 

    // ==========================================
    // 📝 Step 1: สร้าง Payment Request (สถานะ Pending)
    // ==========================================
    const { data: paymentRecord, error: paymentError } = await supabase
      .from('payments')
      .insert({
        user_id: user.id,
        amount: amount,
        status: 'pending',
      })
      .select()
      .single()

    if (paymentError) throw paymentError;

    // ==========================================
    // 🔍 Step 2: จำลองการ Verify (หน่วงเวลา 1.5 วิ)
    // ==========================================
    await new Promise(resolve => setTimeout(resolve, 1500));

    // ==========================================
    // ✅ Step 3: อัปเดต Payment เป็น Verified และเพิ่มลง Donators
    // ==========================================

    // 3.1 อัปเดตสถานะบิล 
    const { error: updateError } = await supabaseAdmin
      .from('payments')
      .update({ status: 'verified', verified_at: new Date().toISOString() })
      .eq('id', paymentRecord.id);

    if (updateError) throw updateError;

    // 3.2 🌟 เอาชื่อขึ้นป้ายไฟ! พร้อม Emoji ล่าสุด (Snapshot)
    const { error: donatorError } = await supabaseAdmin
      .from('donators')
      .insert({
        user_id: user.id,
        name: profile?.name || "ผู้สนับสนุนใจดี",
        avatar_url: profile?.avatar_url,
        amount: amount,
        payment_id: paymentRecord.id,
        emoji: profile?.emoji || null, // 🌟 Snapshot Emoji ณ ตอนที่โดเนท 
        created_at: new Date().toISOString()
      });

    if (donatorError) throw donatorError;

    revalidatePath('/');

    return {
      success: true,
      donorName: profile?.name || "ผู้สนับสนุนใจดี",
      donorAvatar: profile?.avatar_url
    }

  } catch (error: any) {
    console.error("Donation flow error:", error)
    return { success: false, error: error.message || "เกิดข้อผิดพลาดในการตรวจสอบสลิป" }
  }
}

// ==========================================
// 🎨 Emoji Selection Actions
// ==========================================

const emojiSchema = z.object({
    emoji: z.string().nullable(),
});

// ฟังก์ชันส่งข้อมูลสถิติ Emoji ให้ฝั่ง Client (React Query จะมาเรียกตัวนี้)
export async function fetchEmojiStats() {
    const cookieStore = await cookies()
    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
          cookies: {
            getAll() { return cookieStore.getAll() },
            setAll(cookiesToSet) {
              cookiesToSet.forEach(({ name, value, options }) => {
                cookieStore.set(name, value, options)
              })
            },
          },
        }
    )

    const supabaseAdmin = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY! 
    )

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("Unauthorized");

    // คำนวณยอดทั้งหมด (ฝั่ง Server ปลอดภัย)
    const total = await getUserTotalDonation(user.id, supabaseAdmin);
    
    // ดึงค่าตาม Logic Tier
    const currentTier = getUserTier(total);
    const availableEmojis = getAvailableEmojis(total);
    const nextTier = getNextTier(total);

    // ดึง Emoji ปัจจุบันที่ User ใช้อยู่ (ใช้ Supabase ตรงๆ ไม่ใช้ Drizzle แล้ว)
    const { data: userData } = await supabase
        .from('users')
        .select('emoji')
        .eq('id', user.id)
        .single();

    return { 
        total, 
        currentTier, 
        availableEmojis, 
        nextTier,
        currentEmoji: userData?.emoji || null
    };
}

// ฟังก์ชันอัปเดต Emoji ตอน User กดเลือก
export async function updateUserEmoji(rawEmoji: string | null) {
    const cookieStore = await cookies()
    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
          cookies: {
            getAll() { return cookieStore.getAll() },
            setAll(cookiesToSet) {
              cookiesToSet.forEach(({ name, value, options }) => {
                cookieStore.set(name, value, options)
              })
            },
          },
        }
    )

    const supabaseAdmin = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY! 
    )

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("Unauthorized");

    // ตรวจสอบรูปแบบ (ป้องกัน Inject แปลกๆ)
    const { emoji } = emojiSchema.parse({ emoji: rawEmoji });

    // 🔒 Security Check: ค้นหายอดบริจาคใหม่ เพื่อเช็คว่ามีสิทธิ์จริงๆ ไหม
    const total = await getUserTotalDonation(user.id, supabaseAdmin);
    const allowedEmojis = getAvailableEmojis(total);

    // ถ้าเลือก Emoji แบบมีรูป และ Emoji นั้นไม่ได้อยู่ในลิสต์ที่ปลดล็อค -> เตะออก!
    if (emoji !== null && !allowedEmojis.includes(emoji)) {
        throw new Error("คุณยังไม่ปลดล็อค Badge นี้ครับ");
    }

    // อัปเดตตาราง Users (ใช้ Supabase ตรงๆ ไม่ใช้ Drizzle)
    const { error } = await supabase
        .from('users')
        .update({ emoji: emoji })
        .eq('id', user.id);

    if (error) throw error;

    // เคลียร์ Cache เพื่อให้ทั่วเว็บเห็น Emoji ใหม่
    revalidatePath('/', 'layout');

    return { success: true, emoji };
}