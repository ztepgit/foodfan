// src/middleware.ts
import { NextResponse, type NextRequest } from "next/server"
import { createServerClient } from "@supabase/ssr"

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()
  const url = request.nextUrl
  
  // 🌟 ดึงค่าพารามิเตอร์ next (ถ้ามี)
  const nextParam = url.searchParams.get("next")
  
  // =========================
  // 🔐 PROTECTED: /login
  // =========================
  if (url.pathname.startsWith("/login")) {
    if (user) {
      // 🌟 ถ้าล็อกอินอยู่แล้ว ดันไปหน้าเป้าหมาย (หรือหน้าแรกถ้าไม่มี)
      const redirectUrl = new URL(nextParam || "/", request.url)
      return NextResponse.redirect(redirectUrl)
    }
    return supabaseResponse
  }

  // =========================
  // 🔐 PROTECTED: /donate
  // =========================
  if (url.pathname.startsWith("/donate")) {
    if (!user) {
      // 🌟 ถ้ายังไม่ล็อกอิน เตะไปหน้า Login แล้วแปะป้ายว่า "เดี๋ยวกลับมา /donate นะ"
      const redirectUrl = new URL("/login", request.url)
      redirectUrl.searchParams.set("next", "/donate")
      return NextResponse.redirect(redirectUrl)
    }

    // ล็อกอินแล้ว -> เช็คชื่อ
    const { data: profile } = await supabase
      .from("users")
      .select("name")
      .eq("id", user.id)
      .single()

    if (!profile?.name) {
      // 🌟 ถ้าไม่มีชื่อ เตะไปหน้า Setup แล้วแปะป้ายว่า "เสร็จแล้วไป /donate นะ"
      const redirectUrl = new URL("/profile/setup", request.url)
      redirectUrl.searchParams.set("next", "/donate")
      return NextResponse.redirect(redirectUrl)
    }
  }

  // =========================
  // 🔐 PROTECTED: /profile/setup
  // =========================
  if (url.pathname.startsWith("/profile/setup")) {
    if (!user) {
      // 🌟 ถ้าทะลึ่งเข้าหน้านี้แต่ไม่ได้ล็อกอิน ให้เด้งไปหน้าแรก
      // (เพราะเราให้ login ก่อนค่อยมา setup อยู่แล้ว)
      return NextResponse.redirect(new URL("/", request.url))
    }
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
}