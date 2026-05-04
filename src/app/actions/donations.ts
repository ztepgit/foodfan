// src/app/actions/donations.ts
"use server"

import { createServerClient } from '@supabase/ssr'
import { createClient } from '@supabase/supabase-js' 
import { cookies } from 'next/headers'
import { revalidatePath } from "next/cache"
import { z } from "zod";

// ✅ Import จากไฟล์ Utils แทน เพื่อไม่ให้ขัดกับกฎของ "use server"
import { 
  getUserTier, 
  getAvailableEmojis, 
  getNextTier,
  ALL_EMOJIS
} from "@/src/lib/emoji-utils";

// ==========================================
// 🚀 Main Server Actions (โดเนท)
// ==========================================

export async function getUserTotalDonation(userId: string, supabaseAdminClient: any): Promise<number> {
    // 🔥 BONUS: ใช้ SQL .sum() ตรงๆ จากฐานข้อมูล เพื่อความเร็วและสเกลได้ (ไม่ต้องดึงทุก row มาวนลูป)
    const { data, error } = await supabaseAdminClient
      .from('payments')
      .select('amount.sum()') // ใช้ sum() ใน Supabase
      .eq('user_id', userId)
      .eq('status', 'verified')
      .single();
  
    if (error) {
      console.error("Error fetching total donation:", error);
      return 0; 
    }
  
    return Number(data?.sum || 0);
}

export async function verifyAndSaveDonation(amount: number) {
  try {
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

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return { success: false, error: "กรุณาเข้าสู่ระบบก่อนดำเนินการ" }
    }

    const { data: profile } = await supabase
      .from('users')
      .select('name, avatar_url, emoji') 
      .eq('id', user.id)
      .maybeSingle() 

    // Step 1: สร้าง Payment Request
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

    // Step 2: จำลองการ Verify
    await new Promise(resolve => setTimeout(resolve, 1500));

    // Step 3: อัปเดต Payment และเพิ่มลง Donators
    const { error: updateError } = await supabaseAdmin
      .from('payments')
      .update({ status: 'verified', verified_at: new Date().toISOString() })
      .eq('id', paymentRecord.id);

    if (updateError) throw updateError;

    const { error: donatorError } = await supabaseAdmin
      .from('donators')
      .insert({
        user_id: user.id,
        name: profile?.name || "ผู้สนับสนุนใจดี",
        avatar_url: profile?.avatar_url,
        amount: amount,
        payment_id: paymentRecord.id,
        emoji: profile?.emoji || null, // Snapshot Emoji ลงประวัติการบริจาค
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

// ✅ แก้ไข Zod Schema ป้องกันการยิง API มั่วซั่ว
const emojiSchema = z.object({
  emoji: z.union([
    z.enum(ALL_EMOJIS as [string, ...string[]]), 
    z.null()
  ])
});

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

    const total = await getUserTotalDonation(user.id, supabaseAdmin);
    
    // เรียกใช้ฟังก์ชันจาก emoji-utils
    const currentTier = getUserTier(total);
    const availableEmojis = getAvailableEmojis(total);
    const nextTier = getNextTier(total);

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

    // ตรวจสอบรูปแบบผ่าน Zod
    const { emoji } = emojiSchema.parse({ emoji: rawEmoji });

    const total = await getUserTotalDonation(user.id, supabaseAdmin);
    const allowedEmojis = getAvailableEmojis(total);

    if (emoji !== null && !allowedEmojis.includes(emoji)) {
        throw new Error("คุณยังไม่ปลดล็อค Badge นี้ครับ");
    }

    const { error } = await supabase
        .from('users')
        .update({ emoji: emoji })
        .eq('id', user.id);

    if (error) throw error;

    revalidatePath('/', 'layout');

    return { success: true, emoji };
}