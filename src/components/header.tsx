// src/components/header.tsx
"use client";

import { useState } from "react";
import { UtensilsCrossed, LogIn, LogOut, User, Settings2, Dices, PenTool, Check, Heart, Loader2 } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { HallOfFameSheet } from "@/src/components/hall-of-fame-sheet";
import { FriendSearchSheet } from "@/src/components/chat/FriendSearchSheet";
import { MessageInboxSheet } from "@/src/components/chat/MessageInboxSheet";
import { LanguageSwitcher } from "@/src/components/language-switcher";
import { useI18n } from "@/src/i18n/context";
import Link from "next/link";
import { useAuth } from "@/src/providers/auth-provider";
import type { TopSpender } from "@/src/store/donation-queue";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/src/components/ui/dropdown-menu";
import { useWheelModeStore } from "@/src/store/useWheelModeStore";
import { useRouter } from "next/navigation";

interface HeaderProps {
  donators: TopSpender[];
}

export function Header({ donators }: HeaderProps) {
  const { t } = useI18n();
  const { mode, setMode } = useWheelModeStore();
  const { user, isLoading, signOut } = useAuth();
  const router = useRouter();

  const [isNavigatingToDonate, setIsNavigatingToDonate] = useState(false);

  const handleLogout = async () => {
    await signOut();
  };

  const handleDonateClick = () => {
    if (isLoading) return;

    setIsNavigatingToDonate(true);

    if (!user) {
      router.push("/login?next=/donate");
    } else {
      router.push("/donate");
    }

    setTimeout(() => {
      setIsNavigatingToDonate(false);
    }, 1500);
  };

  return (
    <header className="flex items-center justify-between gap-3 py-4 md:gap-4 md:py-6">
      {/* Logo and title: ล็อกขนาดไอคอนและป้องกันข้อความตัดขึ้นบรรทัดใหม่ */}
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary shadow-md">
          <UtensilsCrossed className="h-5 w-5 text-primary-foreground" />
        </div>
        <div className="min-w-0">
          <h1 className="truncate text-xl font-bold tracking-tight text-foreground md:text-2xl">
            {t("app.title")}
          </h1>
          <p className="hidden truncate text-xs tracking-wide text-muted-foreground sm:block">
            {t("app.subtitle")}
          </p>
        </div>
      </div>

      {/* Nav actions: ล็อกความสูงแถวเดียว ไม่บีบและไม่ห่อบรรทัด */}
      <nav className="flex shrink-0 items-center gap-1 sm:gap-1.5 lg:gap-2">
        <LanguageSwitcher />
        <HallOfFameSheet donators={donators} />
        <FriendSearchSheet />
        <MessageInboxSheet />

        <Button
          variant="outline"
          size="sm"
          title={t("nav.donateScreen")}
          aria-label={t("nav.donateScreen")}
          className="h-9 shrink-0 gap-2 whitespace-nowrap border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-rose-900 dark:hover:bg-rose-950/50"
          onClick={handleDonateClick}
          disabled={isLoading || isNavigatingToDonate}
        >
          {isLoading || isNavigatingToDonate ? (
            <Loader2 className="h-4 w-4 shrink-0 animate-spin text-rose-500" />
          ) : (
            <Heart className="h-4 w-4 shrink-0 fill-current text-rose-500" />
          )}
          <span className="hidden lg:inline">
            {isLoading
              ? t("nav.checking")
              : isNavigatingToDonate
                ? t("nav.navigating")
                : t("nav.donateScreen")}
          </span>
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              title={t("nav.wheelMode")}
              aria-label={t("nav.wheelMode")}
              className="h-9 shrink-0 gap-2 whitespace-nowrap"
            >
              <Settings2 className="h-4 w-4 shrink-0" />
              <span className="hidden lg:inline">{t("nav.wheelMode")}</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem
              onClick={() => setMode("random")}
              className="flex cursor-pointer items-center justify-between"
            >
              <div className="flex items-center gap-2">
                <Dices className="h-4 w-4" /> {t("nav.wheelRandom")}
              </div>
              {mode === "random" && <Check className="h-4 w-4 text-emerald-500" />}
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => setMode("custom")}
              className="flex cursor-pointer items-center justify-between"
            >
              <div className="flex items-center gap-2">
                <PenTool className="h-4 w-4" /> {t("nav.wheelCustom")}
              </div>
              {mode === "custom" && <Check className="h-4 w-4 text-emerald-500" />}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {isLoading ? (
          <div className="h-9 w-9 animate-pulse rounded-md bg-muted lg:w-[100px]" />
        ) : user ? (
          <>
            <Button
              variant="outline"
              size="sm"
              title={t("nav.updateProfile")}
              aria-label={t("nav.updateProfile")}
              className="h-9 shrink-0 gap-2 whitespace-nowrap"
              onClick={() => router.push("/profile")}
            >
              <User className="h-4 w-4 shrink-0" />
              <span className="hidden lg:inline">{t("nav.updateProfile")}</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              title={t("nav.signOut")}
              aria-label={t("nav.signOut")}
              className="h-9 shrink-0 gap-2 whitespace-nowrap"
              onClick={handleLogout}
            >
              <LogOut className="h-4 w-4 shrink-0" />
              <span className="hidden lg:inline">{t("nav.signOut")}</span>
            </Button>
          </>
        ) : (
          <Button
            variant="outline"
            size="sm"
            title={t("nav.signIn")}
            aria-label={t("nav.signIn")}
            className="h-9 shrink-0 gap-2 whitespace-nowrap"
            asChild
          >
            <Link href="/login">
              <LogIn className="h-4 w-4 shrink-0" />
              <span className="hidden lg:inline">{t("nav.signIn")}</span>
            </Link>
          </Button>
        )}
      </nav>
    </header>
  );
}