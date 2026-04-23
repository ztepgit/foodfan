// src/app/components/hall-of-fame-sheet.tsx
"use client";

import { useState, useMemo } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/src/components/ui/sheet";
import { Button } from "@/src/components/ui/button";
import { ScrollArea } from "@/src/components/ui/scroll-area";
import { Input } from "@/src/components/ui/input";
import { Badge } from "@/src/components/ui/badge";
import { Trophy, Search, Crown, Medal, Award } from "lucide-react";
import { useI18n } from "@/src/i18n/context";
import { useCurrency } from "@/src/hooks/use-currency"; // 🌟 นำเข้า useCurrency เพื่อโชว์สกุลเงินให้ถูกต้อง
import type { Donator } from "@/src/types";

interface HallOfFameSheetProps {
  donators: Donator[];
}

// 🌟 สร้าง Interface ใหม่สำหรับจัดเก็บข้อมูลที่รวมยอดแล้ว
interface GroupedDonator {
  userId: string;
  name: string;
  totalAmount: number;
  avatarUrl?: string | null;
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

export function HallOfFameSheet({ donators }: HallOfFameSheetProps) {
  const { t } = useI18n();
  const { formatPrice } = useCurrency(); // 🌟 เรียกใช้ formatPrice
  const getRankBadge = useRankBadge();
  const [searchQuery, setSearchQuery] = useState("");

  // 🌟 1. Group By user_id และรวมยอดเงิน (ใช้ useMemo เพื่อไม่ให้คำนวณใหม่ทุกครั้งที่พิมพ์ค้นหา)
  const sortedDonators = useMemo(() => {
    const grouped = donators.reduce((acc: Record<string, GroupedDonator>, donator: any) => {
      // หมายเหตุ: ต้องเช็คว่าดึง user_id มาจากตารางด้วย (ใน type อาจจะไม่มี ต้องดูว่าคุณปิ๊กแนบ user_id มาใน array donators ไหม)
      // ถ้าไม่มี user_id ใน type ให้ใช้ name เป็น key ในการ group ไปก่อน (แต่จะเกิดบั๊กถ้าคนชื่อซ้ำกัน)
      // โค้ดด้านล่างถือว่ามี donator.user_id หรือ fallback ไปใช้ name
      // 🌟 เปลี่ยนจาก donator.user_id เป็น donator.userId
      const keyId = donator.userId || donator.name;

      if (!acc[keyId]) {
        acc[keyId] = {
          userId: keyId,
          name: donator.name,
          totalAmount: 0,
          avatarUrl: donator.avatarUrl, // ใช้รูปจากการบริจาคครั้งแรกล่าสุดที่เจอ
        };
      }

      acc[keyId].totalAmount += Number(donator.amount || 0);

      // ถ้าเจอรูปใหม่กว่า ให้เปลี่ยนมาใช้รูปล่าสุด (optional)
      if (donator.avatarUrl) {
        acc[keyId].avatarUrl = donator.avatarUrl;
        acc[keyId].name = donator.name; // อัปเดตชื่อล่าสุดด้วยเผื่อเขาเปลี่ยน
      }

      return acc;
    }, {});

    // 🌟 2. แปลงกลับเป็น Array แล้วเรียงลำดับจากมากไปน้อย
    return Object.values(grouped).sort((a, b) => b.totalAmount - a.totalAmount);
  }, [donators]);

  const filteredDonators = sortedDonators.filter((d) =>
    d.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="sm" className="gap-2">
          <Trophy className="h-4 w-4 text-secondary" />
          <span className="hidden sm:inline">{t("nav.hallOfFame")}</span>
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full sm:max-w-md">
        <SheetHeader className="pb-4">
          <SheetTitle className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-secondary" />
            {t("hallOfFame.title")}
          </SheetTitle>
        </SheetHeader>

        <div className="space-y-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder={t("hallOfFame.search")}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>

          {/* Stats */}
          <div className="flex items-center justify-between rounded-lg bg-muted/50 px-4 py-3">
            <div className="text-center">
              <p className="text-lg font-bold text-foreground">
                {sortedDonators.length} {/* นับจำนวนคนไม่ใช่นับจำนวนบิล */}
              </p>
              <p className="text-xs text-muted-foreground">{t("hallOfFame.supporters")}</p>
            </div>
            <div className="text-center">
              <p className="text-lg font-bold text-secondary">
                {/* รวมยอดเงินทั้งหมดจากทุกคน */}
                {formatPrice(sortedDonators.reduce((sum, d) => sum + d.totalAmount, 0))}
              </p>
              <p className="text-xs text-muted-foreground">{t("hallOfFame.total")}</p>
            </div>
          </div>

          {/* Leaderboard */}
          <ScrollArea className="h-[calc(100vh-280px)]">
            <div className="space-y-1 pr-4">
              {filteredDonators.map((donator, index) => {
                // 🌟 อันดับเปลี่ยนมาใช้ Index + 1 ตรงๆ ได้เลยเพราะ Array นี้เรียงยอดแล้ว
                const rank = sortedDonators.findIndex(d => d.userId === donator.userId) + 1;
                const isTopThree = rank <= 3;

                return (
                  <div
                    key={donator.userId}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors ${isTopThree
                      ? "bg-secondary/10 hover:bg-secondary/15"
                      : "hover:bg-muted/50"
                      }`}
                  >
                    {/* Rank */}
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-semibold text-muted-foreground">
                      {rank}
                    </div>

                    {/* 🌟 Avatar ปรับปรุงให้รองรับรูปภาพ */}
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full ${donator.avatarUrl ? "" : // ถ้ามีรูป ไม่ต้องใส่สีพื้นหลัง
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
                        <span className="text-sm font-semibold">
                          {donator.name.charAt(0).toUpperCase()}
                        </span>
                      )}
                    </div>

                    {/* Name and badge */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="truncate font-medium text-foreground">
                          {donator.name}
                        </p>
                        {getRankIcon(rank)}
                      </div>
                      <div className="mt-0.5">{getRankBadge(rank)}</div>
                    </div>

                    {/* 🌟 Amount (แสดงยอดรวมและเปลี่ยนเป็น formatPrice) */}
                    <p
                      className={`shrink-0 font-semibold ${isTopThree ? "text-secondary" : "text-muted-foreground"
                        }`}
                    >
                      {formatPrice(donator.totalAmount)}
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
        </div>
      </SheetContent>
    </Sheet>
  );
}