// src/middleware.ts
import { NextResponse, type NextRequest } from "next/server"
import { createServerClient } from "@supabase/ssr"

export async function middleware(request: NextRequest) {
  // สร้าง Response พื้นฐานเพื่อใช้จัดการ Cookie ส่งต่อ
  let supabaseResponse = NextResponse.next({
    request,
  })

  // 🌟 สร้าง Supabase Client สำหรับ Middleware (อิงตาม Doc ล่าสุด)
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          // อัปเดต Cookie ใน Request (เพื่อความต่อเนื่อง)
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          
          // อัปเดต Cookie ใน Response กลับไปยัง Browser
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // 🔥 สำคัญ: ต้องเรียก getUser() เสมอใน Middleware เพื่อให้ Supabase อัปเดต Session
  const { data: { user } } = await supabase.auth.getUser()

  const url = request.nextUrl
  
  // เก็บค่า next เดิมที่ส่งมา (ถ้ามี) หรือใช้ path ปัจจุบัน
  const currentNext = url.searchParams.get("next")
  const targetPath = currentNext || url.pathname

  // =========================
  // 🔐 PROTECTED: /donate
  // =========================
  if (url.pathname.startsWith("/donate")) {
    
    // ❌ กรณีที่ 1: ยังไม่ล็อกอิน -> ถีบไปหน้า Login พร้อมพกตั๋วกลับ (/donate)
    if (!user) {
      const redirectUrl = new URL("/login", request.url)
      redirectUrl.searchParams.set("next", targetPath)
      return NextResponse.redirect(redirectUrl)
    }

    // 🔥 เช็คชื่อโปรไฟล์ว่ามีหรือยัง
    const { data: profile } = await supabase
      .from("users")
      .select("name")
      .eq("id", user.id)
      .single()

    // ❌ กรณีที่ 2: ล็อกอินแล้ว แต่ยังไม่มีชื่อ -> ถีบไปหน้า Setup พร้อมพกตั๋วกลับ (/donate)
    if (!profile?.name) {
      const redirectUrl = new URL("/profile/setup", request.url)
      redirectUrl.searchParams.set("next", targetPath)
      return NextResponse.redirect(redirectUrl)
    }
    
    // ✅ กรณีที่ 3: ล็อกอินแล้ว และมีชื่อแล้ว -> ให้ผ่านเข้าไปได้เลย!
  }

  // =========================
  // 🔐 PROTECTED: /profile/setup
  // =========================
  if (url.pathname.startsWith("/profile/setup")) {
    
    // ❌ ถ้าคนแอบพิมพ์ URL เข้ามาตรงๆ โดยไม่ล็อกอิน -> ถีบไปหน้า Login
    if (!user) {
      const redirectUrl = new URL("/login", request.url)
      redirectUrl.searchParams.set("next", targetPath)
      return NextResponse.redirect(redirectUrl)
    }
    // ✅ ถ้าล็อกอินแล้ว ก็ปล่อยให้เขาตั้งชื่อไป
  }

  // ส่งคืน Response ปกติถ้าไม่มีอะไรผิดเงื่อนไข
  return supabaseResponse
}

// 🔥 กำหนดให้ Middleware ทำงานเฉพาะเส้นทางที่กำหนดเท่านั้น (ประหยัดทรัพยากร Server)
export const config = {
  matcher: [
    /*
     * ตรงนี้เขียน RegExp แบบนี้เพื่อป้องกันไม่ให้ Middleware ไปกวนใจไฟลรูปภาพ, CSS หรือ API
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
}