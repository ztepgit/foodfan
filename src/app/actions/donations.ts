// src/app/actions/donations.ts
"use server"

import { createServerClient } from '@supabase/ssr'
import { createClient } from '@supabase/supabase-js' // 🌟 นำเข้าตัวนี้มาเพื่อทำ Admin Client
import { cookies } from 'next/headers'
import { revalidatePath } from "next/cache"

// ฟังก์ชันจำลองการเช็คสลิป (Mock) เพื่อรอต่อ API จริงในอนาคต
export async function verifyAndSaveDonation(amount: number) {
  try {
    const cookieStore = await cookies()

    // 🌟 Client สำหรับ User (ติดเงื่อนไข RLS)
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

    // 🌟 Admin Client สำหรับเจาะทะลุ RLS (ใช้เฉพาะใน Server เท่านั้น)
    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY! // ⚠️ ต้องแน่ใจว่ามีค่านี้ใน .env.local
    )

    // 1. เช็คสิทธิ์ผู้ใช้ (ป้องกันคนไม่ได้ล็อกอินยิง API เข้ามา)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return { success: false, error: "กรุณาเข้าสู่ระบบก่อนดำเนินการ" }
    }

    // ดึงชื่อและรูปภาพจากโปรไฟล์จริง (ใช้ Client ธรรมดาได้เพราะเราตั้งให้อ่านได้)
    const { data: profile } = await supabase
      .from('users')
      .select('name, avatar_url')
      .eq('id', user.id)
      .maybeSingle() // 🌟 ใช้ maybeSingle เผื่อหาไม่เจอจะได้ไม่พัง

    // ==========================================
    // 📝 Step 1: สร้าง Payment Request (สถานะ Pending)
    // ==========================================
    // User ทั่วไปสามารถ Insert ลง payments ได้ (ตาม RLS ที่เราเขียนไว้)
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
    // 🔍 Step 2: จำลองการ Verify (หน่วงเวลา 1.5 วิ)
    // ==========================================
    await new Promise(resolve => setTimeout(resolve, 1500));

    // สมมติว่าเช็คผ่านแล้ว (Success = true)

    // ==========================================
    // ✅ Step 3: อัปเดต Payment เป็น Verified และเพิ่มลง Donators
    // ==========================================

    // 3.1 อัปเดตสถานะบิล (🌟 ต้องใช้ Admin Client เจาะ RLS)
    const { error: updateError } = await supabaseAdmin
      .from('payments')
      .update({ status: 'verified', verified_at: new Date().toISOString() })
      .eq('id', paymentRecord.id);

    if (updateError) throw updateError;

    // 3.2 🌟 เอาชื่อขึ้นป้ายไฟ! (🌟 ต้องใช้ Admin Client เจาะ RLS)
    const { error: donatorError } = await supabaseAdmin
      .from('donators')
      .insert({
        user_id: user.id,
        name: profile?.name || "ผู้สนับสนุนใจดี",
        avatar_url: profile?.avatar_url,
        amount: amount,
        payment_id: paymentRecord.id,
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