// src/app/actions/donations.ts
"use server"

import { createServerClient } from '@supabase/ssr'
import { createClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'
import { revalidatePath } from "next/cache"
import { z } from "zod";

import {
  getUserTier,
  getAvailableEmojis,
  getNextTier,
  ALL_EMOJIS
} from "@/src/lib/emoji-utils";

// ==========================================
// 🚀 Main Server Actions (โดเนท & Leaderboard)
// ==========================================

export async function getUserTotalDonation(userId: string, supabaseAdminClient: any): Promise<number> {
  // 🌟 ดึงยอด amount ทั้งหมดจากตาราง payments (ที่ verified แล้ว) ของ User คนนี้
  const { data, error } = await supabaseAdminClient
    .from('payments')
    .select('amount')
    .eq('user_id', userId)
    .eq('status', 'verified');

  if (error) {
    console.error("Error fetching total donation:", error);
    return 0;
  }

  // 🌟 จับมาบวกกันด้วย reduce (วิธีนี้ปลอดภัย ทะลุได้ทุกเวอร์ชันของ Supabase)
  const total = data?.reduce((acc: number, curr: any) => acc + Number(curr.amount || 0), 0) || 0;

  return total;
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

    // ==========================================
    // 📝 Step 1: สร้าง Payment Request (สถานะ Pending)
    // ==========================================
    const { data: paymentRecord, error: paymentError } = await supabase
      .from('payments')
      .insert({
        user_id: user.id,
        amount: amount,
        status: 'pending',
        source: 'web' // ระบุว่ามาจากหน้าเว็บจริงๆ
      })
      .select()
      .single()

    if (paymentError) throw paymentError;

    // ==========================================
    // 🔍 Step 2: จำลองการ Verify (หน่วงเวลา 1.5 วิ)
    // ==========================================
    await new Promise(resolve => setTimeout(resolve, 1500));

    // ==========================================
    // ✅ Step 3: อัปเดต Payment เป็น Verified อย่างเดียว! (STOP)
    // ==========================================
    const { error: updateError } = await supabaseAdmin
      .from('payments')
      .update({ status: 'verified', verified_at: new Date().toISOString() })
      .eq('id', paymentRecord.id);

    if (updateError) throw updateError;

    // ❌ ถอดการ Insert ลง donators ออกอย่างสมบูรณ์แบบ
    // ปล่อยให้ระบบใช้ตาราง payments เป็น Source of truth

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

// 🌟 ฟังก์ชันสำหรับดึง Hall of Fame (ดึงจาก Database RPC โดยตรง!)
export async function getLeaderboard() {
  const cookieStore = await cookies();

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return cookieStore.getAll() },
        setAll() {},
      },
    }
  );

  // 🌟 เรียกใช้ Database Function จัดการเรื่อง Ranking ทั้งหมดให้จบใน DB
  const { data, error } = await supabase.rpc("get_top_donators", {
    limit_count: 100,
  });

  if (error) {
    console.error("Leaderboard error:", error);
    return [];
  }

  // Map ข้อมูลให้ตรงกับ Interface Frontend
  return data.map((row: any) => ({
    userId: row.user_id,
    name: row.name,
    avatarUrl: row.avatar_url,
    emoji: row.emoji,
    totalAmount: Number(row.total_amount),
    rank: Number(row.rank),
    lastDonatedAt: row.last_donated_at,
  }));
}

// ==========================================
// 🎨 Emoji Selection Actions
// ==========================================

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