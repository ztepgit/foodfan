// src/app/auth/callback/route.ts
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { db } from "@/src/db"; // เช็ค path ให้ตรงกับ alias ใน tsconfig ของคุณ
import { users } from "@/src/db/schema";
import { eq } from "drizzle-orm";
import { extractProfileFromMetadata } from "@/lib/profile-utils";

export async function GET(request: Request) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get('code')
  let next = requestUrl.searchParams.get('next') ?? '/' // 🌟 รับค่า next

  // 🛡️ ป้องกัน Open Redirect Vulnerability (บังคับให้เป็น Relative Path ในเว็บเราเท่านั้น)
  if (!next.startsWith('/') || next.startsWith('//')) {
    next = '/'
  }

  // กันเหนียวกรณีมีลิงก์ล็อกอินเก่าแนบ ?next=/profile/setup เข้ามา
  if (next === '/profile/setup' || next.startsWith('/profile/setup?')) {
    next = '/profile'
  }

  // กันเหนียวกรณีแนบ ?next=/login เข้ามาเพื่อป้องกัน Redirect Loop
  if (next === '/login' || next.startsWith('/login?') || next.startsWith('/login/')) {
    next = '/'
  }

  if (code) {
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

    // 🌟 1. แลก Code เป็น Session และดึง data ออกมาด้วย (เพื่อเอา session.user ไปใช้ Sync DB)
    const { data: { session }, error } = await supabase.auth.exchangeCodeForSession(code)

    // 🚨 2. จัดการ Error กรณีลิงก์หมดอายุ หรือกดซ้ำ
    if (error) {
      console.error("Auth Callback Error:", error.message)
      // เด้งกลับไปหน้า login พร้อมพารามิเตอร์ให้ toast ฝั่ง Client ทำงาน
      const errorUrl = new URL('/login', request.url)
      errorUrl.searchParams.set('error', 'true')
      errorUrl.searchParams.set('error_description', error.message)
      return NextResponse.redirect(errorUrl)
    }

    // 🌟 3. Sync ข้อมูล Profile ลง Database (ทำงานเมื่อไม่มี Error และมี User)
    if (session?.user) {
      try {
        const authUser = session.user;

        // มั่นใจได้ 100% ว่า existingUser มีอยู่จริงเพราะ Trigger ฝั่ง SQL สร้างให้แล้ว!
        const [existingUser] = await db
          .select()
          .from(users)
          .where(eq(users.id, authUser.id))
          .limit(1);

        // ถ้ายังไม่เคยแก้ไขโปรไฟล์ตัวเอง -> Sync อัปเดตข้อมูลจาก Google (เผื่อเขาเปลี่ยนรูป)
        if (existingUser && !existingUser.isProfileCustomized) {
          const { name, avatarUrl } = extractProfileFromMetadata(authUser);

          await db
            .update(users)
            .set({ name, avatarUrl, updatedAt: new Date() })
            .where(eq(users.id, authUser.id));
        }
      } catch (dbError) {
        // 🔥 สำคัญ: ใส่ try-catch ไว้เพื่อป้องกันไม่ให้กระบวนการ Login พัง 
        // เผื่อ Database มีปัญหาชั่วคราว User ก็ยังสามารถเข้าเว็บได้ปกติ
        console.error("[Auth Callback] DB Sync Error:", dbError);
      }
    }
  }

  // 🌟 4. Redirect ไปที่ค่า next ได้อย่างปลอดภัย
  return NextResponse.redirect(new URL(next, request.url))
}