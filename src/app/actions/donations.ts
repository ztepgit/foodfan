// src/app/actions/donations.ts
"use server"

import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { revalidatePath } from "next/cache"

// ฟังก์ชันจำลองการเช็คสลิป (Mock) เพื่อรอต่อ API จริงในอนาคต
export async function verifyAndSaveDonation(amount: number) {
  try {
    const cookieStore = await cookies()

    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll()
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options)
            })
          },
        },
      }
    )

    // 1. เช็คสิทธิ์ผู้ใช้ (ป้องกันคนไม่ได้ล็อกอินยิง API เข้ามา)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return { success: false, error: "กรุณาเข้าสู่ระบบก่อนดำเนินการ" }
    }

    // ดึงชื่อและรูปภาพจากโปรไฟล์จริงมาเตรียมไว้โชว์ในแบนเนอร์ขอบคุณ และทำ Snapshot
    const { data: profile } = await supabase
      .from('users')
      .select('name, avatar_url')
      .eq('id', user.id)
      .single()

    // ==========================================
    // 📝 Step 1: สร้าง Payment Request (สถานะ Pending)
    // ==========================================
    const { data: paymentRecord, error: paymentError } = await supabase
      .from('payments')
      .insert({
        user_id: user.id,
        amount: amount,
        status: 'pending',
        // slip_url: "ถ้าอัปโหลดรูปจริง เอา URL มาใส่ตรงนี้"
      })
      .select()
      .single()

    if (paymentError) throw paymentError;

    // ==========================================
    // 🔍 Step 2: จำลองการ Verify (หน่วงเวลา 1.5 วิ เหมือนเช็คสลิปจริง)
    // ==========================================
    await new Promise(resolve => setTimeout(resolve, 1500));

    // สมมติว่าเช็คผ่านแล้ว (Success = true)

    // ==========================================
    // ✅ Step 3: อัปเดต Payment เป็น Verified และเพิ่มลง Donators
    // ==========================================

    // 3.1 อัปเดตสถานะบิล
    await supabase
      .from('payments')
      .update({ status: 'verified', verified_at: new Date().toISOString() })
      .eq('id', paymentRecord.id);

    // 3.2 🌟 เอาชื่อขึ้นป้ายไฟ! (Insert ลงตาราง donators แบบ EVENT SNAPSHOT)
    const { error: donatorError } = await supabase
      .from('donators')
      .insert({
        user_id: user.id,
        name: profile?.name || "ผู้สนับสนุนใจดี", // 🌟 ฝังชื่อ Snapshot ตอนบริจาคลงไปเลย
        avatar_url: profile?.avatar_url,         // 🌟 ฝังรูป Snapshot ลงไปด้วย
        amount: amount,
        payment_id: paymentRecord.id, // ผูกไว้เผื่อเช็คย้อนหลัง
        created_at: new Date().toISOString()
      });

    if (donatorError) throw donatorError;

    // รีเฟรช Cache หน้าแรก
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