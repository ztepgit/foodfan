// src/components/header.tsx
"use client";

import { UtensilsCrossed, LogIn, LogOut, User } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { HallOfFameSheet } from "@/src/components/hall-of-fame-sheet";
import { LanguageSwitcher } from "@/src/components/language-switcher";
import { useI18n } from "@/src/i18n/context";
import Link from "next/link";
import { useAuth } from "@/src/providers/auth-provider";
import type { TopSpender } from "@/src/store/donation-queue";

interface HeaderProps {
  donators: TopSpender[]; // 🌟 รับค่าเป็น TopSpender[]
}

export function Header({ donators }: HeaderProps) {
  const { t } = useI18n();
  
  const { user, isLoading, signOut } = useAuth();

  const handleLogout = async () => {
    await signOut(); 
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
        
        {isLoading ? (
          <div className="h-9 w-[100px] animate-pulse rounded-md bg-muted" />
        ) : user ? (
          <>
            <Button
              variant="outline"
              size="sm"
              className="gap-2"
              asChild
            >
              <Link href="/profile">
                <User className="h-4 w-4" />
                <span className="hidden sm:inline">อัปเดตโปรไฟล์</span>
              </Link>
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="gap-2"
              onClick={handleLogout}
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">{t("nav.signOut")}</span>
            </Button>
          </>
        ) : (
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