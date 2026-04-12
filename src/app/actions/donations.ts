// src/app/actions/donations.ts
"use server"

import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { revalidatePath } from "next/cache"

export async function verifyAndSaveDonation(amount: number) {
  const cookieStore = await cookies()
  
  // 🌟 สร้าง Supabase Server Client เพื่อเช็ค Session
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

  // 1. ตรวจสอบว่าผู้ใช้ล็อกอินอยู่หรือไม่
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { success: false, error: "กรุณาเข้าสู่ระบบก่อนดำเนินการ" }

  // 2. ดึงข้อมูลชื่อและรูปภาพจากโปรไฟล์จริงในตาราง public.users
  const { data: profile } = await supabase
    .from('users')
    .select('name, avatar_url')
    .eq('id', user.id)
    .single()

  // 3. 🌟 Mock การตรวจสอบสลิป (รอ 2 วินาที)
  await new Promise((resolve) => setTimeout(resolve, 2000));

  // 4. บันทึกลงตาราง donators โดยใช้ข้อมูลจาก Profile
  const { error } = await supabase
    .from('donators')
    .insert({
      name: profile?.name || "ผู้สนับสนุนใจดี",
      amount: amount,
      created_at: new Date().toISOString()
    });

  if (error) return { success: false, error: error.message };

  // อัปเดตข้อมูลหน้าแรก (Donator Marquee / Podium)
  revalidatePath('/');
  
  // ส่งข้อมูลกลับไปให้หน้า UI เพื่อนำไปแสดงในแบนเนอร์ขอบคุณ
  return { 
    success: true, 
    donorName: profile?.name || "ผู้สนับสนุนใจดี", 
    donorAvatar: profile?.avatar_url 
  };
}