// src/components/hall-of-fame-sheet.tsx
"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/src/components/ui/dialog";
import { Button } from "@/src/components/ui/button";
import { ScrollArea } from "@/src/components/ui/scroll-area";
import { Input } from "@/src/components/ui/input";
import { Badge } from "@/src/components/ui/badge";
import { Trophy, Search, Crown, Medal, Award, Loader2 } from "lucide-react";
import confetti from "canvas-confetti";
import { useI18n } from "@/src/i18n/context";
import { useCurrency } from "@/src/hooks/use-currency";
import { searchDonators } from "@/src/lib/search-donators";
import type { TopSpender } from "@/src/store/donation-queue";
import { useDebounce } from "@/src/hooks/use-debounce";
import { soundManager } from "@/src/lib/sound-manager";
// 🌟 นำเข้า Hook ของระบบแชท
import { useChat } from "@/src/components/chat/ChatProvider";

interface HallOfFameSheetProps {
  donators: TopSpender[];
  children?: React.ReactNode;
}

function getRankIcon(rank: number | string) {
  if (rank === 1) return <Crown className="h-4 w-4 fill-secondary text-secondary" />;
  if (rank === 2) return <Medal className="h-4 w-4 text-slate-400" />;
  if (rank === 3) return <Medal className="h-4 w-4 text-amber-700" />;
  if (typeof rank === "number" && rank <= 10) return <Award className="h-4 w-4 text-accent" />;
  return null;
}

function useRankBadge() {
  const { t } = useI18n();

  return (rank: number) => {
    if (rank === 1)
      return <Badge className="bg-secondary text-secondary-foreground">{t("hallOfFame.champion")}</Badge>;
    if (rank === 2)
      return <Badge className="bg-slate-400 text-white">{t("hallOfFame.runnerUp")}</Badge>;
    if (rank === 3)
      return <Badge className="bg-amber-700 text-white">{t("hallOfFame.thirdPlace")}</Badge>;
    if (rank <= 10)
      return (
        <Badge variant="outline" className="text-accent border-accent">
          {t("hallOfFame.top10")}
        </Badge>
      );
    return null;
  };
}

export function HallOfFameSheet({ donators = [], children }: HallOfFameSheetProps) {
  const { t } = useI18n();
  const { formatPrice } = useCurrency();
  const getRankBadge = useRankBadge();
  // 🌟 เรียกใช้ฟังก์ชันเปิดแชทจาก Hook
  const { openChatWith } = useChat();

  const [searchQuery, setSearchQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);

  // 🌟 ใช้ useRef เพื่อป้องกันเสียงเล่นซ้ำซ้อนจาก React StrictMode
  const hasPlayedRef = useRef(false);

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
  };

  // 🌟 หน่วงเวลาการค้นหา 500ms ป้องกัน API โหลดหนัก
  const debouncedSearchQuery = useDebounce(searchQuery, 500);
  const isSearching = debouncedSearchQuery.trim().length >= 2;

  // 🌟 1. ข้อมูลหลัก: คำนวณอันดับแบบ Dense Rank สำหรับ Top 100
  const rankedDonators = useMemo(() => {
    if (!donators || donators.length === 0) return [];

    let currentRank = 1;
    let currentAmount = donators[0].totalAmount;

    const ranked = donators.map((donator, index) => {
      if (index > 0 && donator.totalAmount < currentAmount) {
        currentRank++;
        currentAmount = donator.totalAmount;
      }
      return { ...donator, rank: currentRank };
    });

    return ranked.filter((d) => d.rank <= 100);
  }, [donators]);

  // 🌟 2. ข้อมูลค้นหา: ดึงผ่าน API แยกเฉพาะตอนที่พิมพ์ค้นหา
  const { data: searchResults = [], isFetching: isSearchingLoading } = useQuery({
    queryKey: ["search-donators", debouncedSearchQuery],
    queryFn: () => searchDonators(debouncedSearchQuery),
    enabled: isSearching,
    staleTime: 1000 * 60,
  });

  // 🌟 สลับข้อมูลระหว่างโหมดค้นหา และ โหมดปกติ
  const displayDonators = isSearching ? searchResults : rankedDonators;

  useEffect(() => {
    if (isOpen) {
      // 🌟 เล่นเสียงอย่างปลอดภัย ป้องกัน Double play
      if (!hasPlayedRef.current) {
        hasPlayedRef.current = true;
        soundManager.play("goodResult");
      }

      const timer = setTimeout(() => {
        confetti({
          particleCount: 150,
          spread: 80,
          origin: { y: 0.4 },
          colors: ['#FFD700', '#FFA500', '#FF8C00', '#FF4500', '#FFFFFF'],
          zIndex: 100,
        });
      }, 200);
      return () => clearTimeout(timer);
    } else {
      setSearchQuery("");
      // 🌟 Reset flag เมื่อปิด Modal
      hasPlayedRef.current = false;
    }
  }, [isOpen]);

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        {children || (
          <Button variant="ghost" size="sm" className="gap-2">
            <Trophy className="h-4 w-4 text-secondary" />
            <span className="hidden sm:inline">{t("nav.hallOfFame")}</span>
          </Button>
        )}
      </DialogTrigger>

      <DialogContent className="w-full max-w-md sm:max-w-lg rounded-xl overflow-hidden p-0 max-h-[90vh] flex flex-col border-border/50 shadow-2xl">
        <div className="p-6 pb-2 shrink-0">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-center gap-2 text-2xl font-bold">
              <Trophy className="h-6 w-6 text-secondary" />
              {t("hallOfFame.title")}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 mt-4">
            <div className="relative">
              {isSearchingLoading ? (
                <Loader2 className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground animate-spin" />
              ) : (
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              )}
              <Input
                placeholder={t("hallOfFame.search")}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>
        </div>

        <ScrollArea className="flex-1 p-6 pt-2 max-h-[50vh] sm:max-h-[60vh] overflow-y-auto pr-4" type="always">
          <div className="space-y-1">
            {isSearching && isSearchingLoading && (
              <div className="py-6 text-center text-sm font-medium text-muted-foreground animate-pulse">
                {t("hallOfFame.searching")} {/* 🌟 แทนที่ภาษาไทย */}
              </div>
            )}

            {!isSearchingLoading &&
              displayDonators.map((donator) => {
                // ✅ ใช้ rank จาก Data ล้วนๆ ไม่มีการคำนวณใหม่
                const rank = donator.rank as number;
                const isTopThree = rank > 0 && rank <= 3;
                const isLargeRank = rank >= 101;
                // 🌟 เช็คว่ากดได้ไหม (มี userId จริง)
                const isClickable = !!donator.userId;

                return (
                  <div
                    key={donator.userId}
                    // 🌟 เมื่อคลิก ถ้ามี userId จริง ให้เปิดห้องแชท และปิด Dialog เมื่อเปิดห้องสำเร็จเท่านั้น
                    onClick={async () => {
                      if (!isClickable) return;

                      const success = await openChatWith(
                        donator.userId,
                        donator.name || "Anonymous"
                      );

                      if (success) {
                        setIsOpen(false);
                      }
                    }}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors ${
                      isTopThree
                        ? "bg-secondary/10 hover:bg-secondary/15"
                        : "hover:bg-muted/50"
                    } ${isClickable ? "cursor-pointer group" : ""}`}
                  >
                    {!isLargeRank && (
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-semibold text-muted-foreground border border-border/40">
                        {rank}
                      </div>
                    )}

                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full transition-transform ${
                        donator.avatarUrl
                          ? ""
                          : rank === 1
                          ? "bg-secondary text-secondary-foreground"
                          : rank === 2
                          ? "bg-slate-400 text-white"
                          : rank === 3
                          ? "bg-amber-700 text-white"
                          : "bg-muted text-foreground"
                      } ${isClickable ? "group-hover:scale-110" : ""}`}
                    >
                      {donator.avatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={donator.avatarUrl}
                          alt={donator.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="text-sm font-bold">
                          {donator.name ? donator.name.charAt(0).toUpperCase() : "?"}
                        </span>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className={`truncate font-medium flex items-center gap-1 transition-colors ${
                            isClickable ? "group-hover:text-blue-600 group-hover:underline text-foreground" : "text-foreground"
                        }`}>
                          {donator.name || "Anonymous"}
                          {donator.emoji && <span>{donator.emoji}</span>}
                        </p>
                        {getRankIcon(rank)}
                        {isLargeRank && (
                          <span className="inline-flex w-fit shrink-0 items-center rounded-full border border-border/50 bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground">
                            #{rank.toLocaleString()}
                          </span>
                        )}
                      </div>
                      {/* 🌟 โชว์ Badge ได้เสมอ เพราะมันคือ Rank จริงๆ แล้ว */}
                      <div className="mt-0.5">{getRankBadge(rank)}</div>
                    </div>

                    <p
                      className={`shrink-0 font-semibold ${
                        isTopThree ? "text-secondary" : "text-muted-foreground"
                      }`}
                    >
                      {formatPrice(donator.totalAmount || 0)}
                    </p>
                  </div>
                );
              })}

            {!isSearchingLoading && displayDonators.length === 0 && (
              <div className="py-8 text-center text-muted-foreground">
                {/* 🌟 แทนที่ภาษาไทย */}
                {isSearching ? t("hallOfFame.noSearchResults") : t("hallOfFame.noResults")}
              </div>
            )}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}