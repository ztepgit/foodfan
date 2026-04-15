"use client";

import { UtensilsCrossed, LogIn } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { HallOfFameSheet } from "@/src/components/hall-of-fame-sheet";
import { LanguageSwitcher } from "@/src/components/language-switcher";
import { useI18n } from "@/src/i18n/context";
import type { Donator } from "@/src/types";
import Link from "next/link"; 

interface HeaderProps {
  donators: Donator[];
  // ลบ onLoginClick ออกไปเลย เพราะเราจะใช้ Link แทน
}

export function Header({ donators }: HeaderProps) {
  const { t } = useI18n();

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
        
        {/* เพิ่ม asChild ที่ Button และนำ Link มาไว้ข้างในแทน */}
        <Button
          variant="outline"
          size="sm"
          className="gap-2"
          asChild
        >
          <Link href="/login">
            <LogIn className="h-4 w-4" />
            <span className="hidden sm:inline">{t("nav.signIn")}</span> // i18n th-ปุ่มเข้าสู่ระบบ,en-Sign In
          </Link>
        </Button>
      </nav>
    </header>
  );
}