// src/app/actions/donations.ts
"use server"

import { createServerClient } from '@supabase/ssr'
import { createClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'
import { revalidatePath } from "next/cache"
import { z } from "zod";

import { db } from "@/src/db";
import { payments, donators, users } from "@/src/db/schema";
import { eq, and } from "drizzle-orm";
import { verifyDonationSchema } from "@/lib/validations/payment";
import { verifySlipWithSlipOk } from "@/src/services/slip-ok";

import {
  getUserTier,
  getAvailableEmojis,
  getNextTier,
  ALL_EMOJIS,
  resolveBadgeImageSrc
} from "@/lib/emoji-utils";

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

  // 🌟 จับมาบวกกันด้วย reduce
  const total = data?.reduce((acc: number, curr: any) => acc + Number(curr.amount || 0), 0) || 0;

  return total;
}

interface ActionResponse {
  success: boolean;
  error?: string;
  donorName?: string;
  donorAvatar?: string | null;
}

export async function verifyAndSaveDonation(
  rawAmount: number,
  rawSlipUrl: string
): Promise<ActionResponse> {
  try {
    // 1. Strict Validation
    const parsedInput = verifyDonationSchema.safeParse({ amount: rawAmount, slipUrl: rawSlipUrl });
    if (!parsedInput.success) {
      return { success: false, error: "ข้อมูลที่ส่งมาไม่ถูกต้อง" };
    }
    const { amount: expectedAmount, slipUrl } = parsedInput.data;

    // 2. Auth Check
    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { cookies: { getAll() { return cookieStore.getAll() }, setAll() { } } }
    );
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { success: false, error: "กรุณาเข้าสู่ระบบ" };

    // 3. Create Pending Record (Source of Truth Initialization)
    const [newPayment] = await db.insert(payments).values({
      userId: user.id,
      amount: expectedAmount.toString(),
      slipUrl: slipUrl,
      status: "pending",
      source: "web"
    }).returning({ id: payments.id });

    // 4. Verify with External API
    const verification = await verifySlipWithSlipOk(slipUrl);

    if (!verification.isValid || !verification.actualAmount || !verification.bankRef) {
      await updatePaymentStatus(newPayment.id, "rejected");
      return { success: false, error: verification.error || "สลิปไม่ถูกต้อง" };
    }

    // 5. Cross-check Amount (ป้องกันการปลอมแปลงยอดใน Frontend)
    if (verification.actualAmount !== expectedAmount) {
      await updatePaymentStatus(newPayment.id, "rejected");
      return { success: false, error: `ยอดเงินในสลิป (${verification.actualAmount}) ไม่ตรงกับที่ระบุ (${expectedAmount})` };
    }

    // 6. Safe Update (Idempotent, Transaction & Race-Condition Proof)
    try {
      let finalName = verification.donorName || "ผู้สนับสนุนใจดี";
      let finalAvatar: string | null = null;

      await db.transaction(async (tx) => {
        // อัปเดตสถานะ payment
        const updatedRows = await tx.update(payments)
          .set({
            status: "verified",
            verifiedAt: new Date(),
            bankRef: verification.bankRef
          })
          .where(
            and(
              eq(payments.id, newPayment.id),
              eq(payments.status, "pending")
            )
          )
          .returning({ id: payments.id });

        // ถ้ายอด affected row เป็น 0 แสดงว่าโดน process ไปแล้ว
        if (updatedRows.length === 0) {
          throw new Error("ALREADY_PROCESSED");
        }

        // ดึงข้อมูล User
        const [userProfile] = await tx.select().from(users).where(eq(users.id, user.id));

        finalName = userProfile?.name || finalName;
        finalAvatar = userProfile?.avatarUrl || null;

        // บันทึกยอดลง donators (เพื่อให้ Leaderboard นำไปแสดงผล)
        await tx.insert(donators).values({
          userId: user.id,
          name: finalName,
          avatarUrl: finalAvatar,
          emoji: userProfile?.emoji,
          amount: expectedAmount.toString(),
          paymentId: newPayment.id,
        });
      });

      // 🌟 Revalidate Path เพื่อให้อัปเดตหน้าแรกทันที
      revalidatePath('/');

      return {
        success: true,
        donorName: finalName,
        donorAvatar: finalAvatar
      };

    } catch (txError: unknown) {
      if (txError instanceof Error && txError.message === "ALREADY_PROCESSED") {
        return { success: false, error: "รายการนี้ถูกดำเนินการไปแล้ว" };
      }

      if (
        typeof txError === "object" &&
        txError !== null &&
        "code" in txError &&
        (txError as Record<string, unknown>).code === "23505"
      ) {
        await updatePaymentStatus(newPayment.id, "rejected");
        return { success: false, error: "สลิปนี้ถูกใช้งานไปแล้วในระบบ" };
      }

      throw txError;
    }

  } catch (error: unknown) {
    console.error("Donation processing error:", error);
    return { success: false, error: "เกิดข้อผิดพลาดภายในระบบ กรุณาลองใหม่" };
  }
}

// Helper function
async function updatePaymentStatus(id: string, status: "rejected" | "verified") {
  await db.update(payments).set({ status }).where(eq(payments.id, id));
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
        setAll() { },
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
    currentEmoji: resolveBadgeImageSrc(userData?.emoji),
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