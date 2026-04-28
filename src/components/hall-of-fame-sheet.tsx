// src/components/hall-of-fame-sheet.tsx
"use client";

import { useState, useEffect } from "react";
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
import { Trophy, Search, Crown, Medal, Award } from "lucide-react";
import confetti from "canvas-confetti";
import { useI18n } from "@/src/i18n/context";
import { useCurrency } from "@/src/hooks/use-currency"; 
import type { TopSpender } from "@/src/store/donation-queue";

interface HallOfFameSheetProps {
  donators: TopSpender[];
  children?: React.ReactNode;
}

function getRankIcon(rank: number) {
  if (rank === 1)
    return <Crown className="h-4 w-4 fill-secondary text-secondary" />;
  if (rank === 2) return <Medal className="h-4 w-4 text-slate-400" />;
  if (rank === 3) return <Medal className="h-4 w-4 text-amber-700" />;
  if (rank <= 10) return <Award className="h-4 w-4 text-accent" />;
  return null;
}

function useRankBadge() {
  const { t } = useI18n();

  return (rank: number) => {
    if (rank === 1)
      return (
        <Badge className="bg-secondary text-secondary-foreground">{t("hallOfFame.champion")}</Badge>
      );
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
  const [searchQuery, setSearchQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);

  // 🌟 1. จำกัด 100 คนตรงนี้ ไม่ว่า db จะมีเท่าไหร่ จะดึงมาแสดงแค่ Top 100
  const top100Donators = donators.slice(0, 100);

  const filteredDonators = top100Donators.filter((d) =>
    d.name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  useEffect(() => {
    if (isOpen) {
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
    }
  }, [isOpen]);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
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
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder={t("hallOfFame.search")}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>

            {/* 🌟 ซ่อน Card สรุปยอดรวมและจำนวนคนเอาไว้ตามคำขอ 
            <div className="flex items-center justify-between rounded-lg bg-muted/50 px-4 py-3 border border-border/40">
              <div className="text-center">
                <p className="text-lg font-bold text-foreground">
                  {donators.length} 
                </p>
                <p className="text-xs text-muted-foreground">{t("hallOfFame.supporters")}</p>
              </div>
              <div className="text-center">
                <p className="text-lg font-bold text-secondary">
                  {formatPrice(donators.reduce((sum, d) => sum + (d.totalAmount || 0), 0))}
                </p>
                <p className="text-xs text-muted-foreground">{t("hallOfFame.total")}</p>
              </div>
            </div>
            */}
          </div>
        </div>

        {/* 🌟 2. ScrollArea แบบมี type="always" เพื่อให้เห็น Scrollbar ชัดเจน 
            และใช้ max-h เพื่อให้กล่องหดตามจำนวนข้อมูล (ถ้าไม่ถึง 100) แต่ไม่เกิน 500px */}
        <ScrollArea className="flex-1 p-6 pt-2 max-h-[50vh] sm:max-h-[60vh] overflow-y-auto pr-4" type="always">
          <div className="space-y-1">
            {filteredDonators.map((donator) => {
              // คำนวณอันดับจาก Array ต้นฉบับ
              const rank = top100Donators.findIndex(d => d.id === donator.id) + 1;
              const isTopThree = rank > 0 && rank <= 3;

              return (
                <div
                  key={donator.id}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors ${isTopThree
                    ? "bg-secondary/10 hover:bg-secondary/15"
                    : "hover:bg-muted/50"
                    }`}
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-semibold text-muted-foreground border border-border/40">
                    {rank}
                  </div>

                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full ${donator.avatarUrl ? "" : 
                      rank === 1
                        ? "bg-secondary text-secondary-foreground"
                        : rank === 2
                          ? "bg-slate-400 text-white"
                          : rank === 3
                            ? "bg-amber-700 text-white"
                            : "bg-muted text-foreground"
                      }`}
                  >
                    {donator.avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={donator.avatarUrl} alt={donator.name} className="h-full w-full object-cover" />
                    ) : (
                      <span className="text-sm font-bold">
                        {donator.name ? donator.name.charAt(0).toUpperCase() : "?"}
                      </span>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate font-medium text-foreground">
                        {donator.name || "Anonymous"}
                      </p>
                      {getRankIcon(rank)}
                    </div>
                    <div className="mt-0.5">{getRankBadge(rank)}</div>
                  </div>

                  <p
                    className={`shrink-0 font-semibold ${isTopThree ? "text-secondary" : "text-muted-foreground"
                      }`}
                  >
                    {formatPrice(donator.totalAmount || 0)}
                  </p>
                </div>
              );
            })}

            {filteredDonators.length === 0 && (
              <div className="py-8 text-center text-muted-foreground">
                {t("hallOfFame.noResults")}
              </div>
            )}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}