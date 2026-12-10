// src/proxy.ts
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        // 🌟 ใช้ getAll() แทน get()
        getAll() {
          return request.cookies.getAll();
        },
        // 🌟 ใช้ setAll() แทน set() และ remove() เพื่อให้จัดการ Cookie ได้ทีละหลายตัวพร้อมกัน
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );

          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          });

          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();
  const url = request.nextUrl;
  const pathname =
    url.pathname.length > 1 && url.pathname.endsWith("/")
      ? url.pathname.slice(0, -1)
      : url.pathname;
  const nextParam = url.searchParams.get("next");

  // =========================
  // 🔐 PROTECTED: /login
  // =========================
  if (url.pathname.startsWith("/login")) {
    if (user) {
      // 🌟 ถ้าล็อกอินอยู่แล้ว ดันไปหน้าเป้าหมาย (หรือหน้าแรกถ้าไม่มี)
      const redirectUrl = new URL(nextParam || "/", request.url);
      return NextResponse.redirect(redirectUrl);
    }
    return response;
  }

  // =========================
  // 🔐 PROTECTED: /donate
  // =========================
  if (url.pathname.startsWith("/donate")) {
    if (!user) {
      // 🌟 ถ้ายังไม่ล็อกอิน เตะไปหน้า Login แล้วแปะป้ายว่า "เดี๋ยวกลับมา /donate นะ"
      const redirectUrl = new URL("/login", request.url);
      redirectUrl.searchParams.set("next", "/donate");
      return NextResponse.redirect(redirectUrl);
    }

    // ล็อกอินแล้ว -> เช็คชื่อ
    const { data: profile } = await supabase
      .from("users")
      .select("name")
      .eq("id", user.id)
      .single();

    if (!profile?.name) {
      // 🌟 ถ้าไม่มีชื่อ เตะไปหน้า Setup แล้วแปะป้ายว่า "เสร็จแล้วไป /donate นะ"
      const redirectUrl = new URL("/profile/setup", request.url);
      redirectUrl.searchParams.set("next", "/donate");
      return NextResponse.redirect(redirectUrl);
    }
  }

  // =========================
  // 🔐 PROTECTED: /profile/setup
  // =========================
  if (pathname === "/profile/setup" || pathname.startsWith("/profile/setup/")) {
    if (!user) {
      // 🌟 ถ้าทะลึ่งเข้าหน้านี้แต่ไม่ได้ล็อกอิน ให้เด้งไปหน้าแรก
      // (เพราะเราให้ login ก่อนค่อยมา setup อยู่แล้ว)
      return NextResponse.redirect(new URL("/", request.url));
    }
  }

  // =========================
  // 🔐 PROTECTED: /profile (ส่วนตัวของเจ้าของบัญชี)
  // ส่วน /profile/[foodfanId] เป็น Public Profile เข้าดูได้โดยไม่ต้อง Login
  // =========================
  if (pathname === "/profile") {
    if (!user) {
      return NextResponse.redirect(new URL("/", request.url));
    }
  }

  // =========================
  // 🔐 PROTECTED: /super-admin
  // =========================
  if (url.pathname.startsWith("/super-admin")) {
    if (!user) {
      return NextResponse.redirect(new URL("/", request.url));
    }

    const adminEmail = process.env.ADMIN_EMAIL;

    // ตรวจสอบว่าเป็นอีเมลแอดมินตามที่ตั้งใน .env หรือไม่
    if (!adminEmail || user.email !== adminEmail) {
      return NextResponse.redirect(new URL("/", request.url));
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
