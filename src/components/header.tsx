// src/components/header.tsx
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import { UtensilsCrossed, LogIn, LogOut } from "lucide-react"; // 🌟 นำเข้า LogOut
import { Button } from "@/src/components/ui/button";
import { HallOfFameSheet } from "@/src/components/hall-of-fame-sheet";
import { LanguageSwitcher } from "@/src/components/language-switcher";
import { useI18n } from "@/src/i18n/context";
import type { Donator } from "@/src/types";
import Link from "next/link";

interface HeaderProps {
  donators: Donator[];
}

export function Header({ donators }: HeaderProps) {
  const { t } = useI18n();
  const router = useRouter();
  
  // 🌟 State สำหรับเก็บข้อมูลผู้ใช้และสถานะการโหลด
  const [user, setUser] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  // สร้าง Supabase Client
  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  useEffect(() => {
    // โหลดสถานะตอนเปิดหน้าเว็บครั้งแรก
    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setUser(session?.user || null);
      setIsLoading(false);
    };

    checkSession();

    // 🌟 ดักจับเหตุการณ์เมื่อมีการ Login / Logout ให้ปุ่มเปลี่ยนทันที
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user || null);
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, [supabase]);

  // 🌟 ฟังก์ชันออกจากระบบ
  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.refresh(); // รีเฟรชหน้าเว็บเพื่อเคลียร์ข้อมูลอื่นๆ
  };

  return (
    <header className="flex items-center justify-between py-4 md:py-6">
      {/* Logo and title */}
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary shadow-md">
          <UtensilsCrossed className="h-5 w-5 text-primary-foreground" />
        </div>
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground md:text-2xl text-balance">
            {t("app.title")}
          </h1>
          <p className="hidden sm:block text-xs text-muted-foreground tracking-wide">
            {t("app.subtitle")}
          </p>
        </div>
      </div>

      {/* Nav actions */}
      <nav className="flex items-center gap-1 sm:gap-2">
        <LanguageSwitcher />
        <HallOfFameSheet donators={donators} />
        
        {/* 🌟 เช็คเงื่อนไขเพื่อสลับปุ่ม Login / Logout */}
        {isLoading ? (
          // ระหว่างรอโหลด ให้แสดงโครงสี่เหลี่ยมจางๆ เพื่อไม่ให้ UI กระตุก
          <div className="h-9 w-[100px] animate-pulse rounded-md bg-muted"></div>
        ) : user ? (
          // 🔴 ปุ่มสำหรับคน Login แล้ว (ออกจากระบบ)
          <Button
            variant="outline"
            size="sm"
            className="gap-2"
            onClick={handleLogout}
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">{t("nav.signOut")}</span>
          </Button>
        ) : (
          // 🟢 ปุ่มสำหรับคนที่ยังไม่ Login (เข้าสู่ระบบ)
          <Button
            variant="outline"
            size="sm"
            className="gap-2"
            asChild
          >
            <Link href="/login">
              <LogIn className="h-4 w-4" />
              <span className="hidden sm:inline">{t("nav.signIn")}</span>
            </Link>
          </Button>
        )}
      </nav>
    </header>
  );
}