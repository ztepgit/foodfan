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
import {
  Trophy,
  Search,
  Crown,
  Medal,
  Award,
  Loader2,
  AtSign,
  User,
  X,
} from "lucide-react";
import confetti from "canvas-confetti";
import { useI18n } from "@/src/i18n/context";
import { useCurrency } from "@/hooks/use-currency";
import { searchDonators } from "@/lib/search-donators";
import type { TopSpender } from "@/src/store/donation-queue";
import { soundManager } from "@/lib/sound-manager";
import { useChat } from "@/src/components/chat/ChatProvider";
import { UserBadgeIcon } from "@/src/components/user-badge-icon";

export type DonatorSearchType = "name" | "id";

interface SubmittedSearch {
  query: string;
  type: DonatorSearchType;
}

type DonatorWithOptionalId = TopSpender & {
  foodfanId?: string | null;
};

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
  const { openChatWith } = useChat();

  const [searchType, setSearchType] = useState<DonatorSearchType>("name");
  const [searchQuery, setSearchQuery] = useState("");
  const [submittedSearch, setSubmittedSearch] = useState<SubmittedSearch | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const hasPlayedRef = useRef(false);

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
  };

  const isSearching = Boolean(submittedSearch && submittedSearch.query.length > 0);

  // 1. ข้อมูลหลัก: คำนวณอันดับแบบ Dense Rank สำหรับ Top 100 (แสดงเป็นค่าเริ่มต้น)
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

  // 2. ข้อมูลค้นหา: ทำงานเฉพาะเมื่อกด Submit เท่านั้น
  const { data: searchResults = [], isFetching: isSearchingLoading } = useQuery({
    queryKey: ["search-donators", submittedSearch?.type, submittedSearch?.query],
    queryFn: () =>
      searchDonators(submittedSearch!.query, submittedSearch!.type),
    enabled: isSearching,
    staleTime: 1000 * 60,
  });

  // สลับข้อมูลระหว่างโหมดค้นหา (หลัง Submit) และ โหมดปกติ (Top 100)
  const displayDonators = (
    isSearching ? searchResults : rankedDonators
  ) as DonatorWithOptionalId[];

  const handleSearchSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const trimmed = searchQuery.trim();
    const normalized =
      searchType === "id" ? trimmed.replace(/^@+/, "").trim() : trimmed;

    if (!normalized) {
      setSubmittedSearch(null);
      return;
    }

    setSubmittedSearch({
      query: normalized,
      type: searchType,
    });
  };

  const handleClearSearch = () => {
    setSearchQuery("");
    setSubmittedSearch(null);
  };

  useEffect(() => {
    if (isOpen) {
      if (!hasPlayedRef.current) {
        hasPlayedRef.current = true;
        soundManager.play("goodResult");
      }

      const timer = setTimeout(() => {
        confetti({
          particleCount: 150,
          spread: 80,
          origin: { y: 0.4 },
          colors: ["#FFD700", "#FFA500", "#FF8C00", "#FF4500", "#FFFFFF"],
          zIndex: 100,
        });
      }, 200);
      return () => clearTimeout(timer);
    } else {
      setSearchQuery("");
      setSearchType("name");
      setSubmittedSearch(null);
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
        <div className="p-6 pb-3 shrink-0">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-center gap-2 text-2xl font-bold">
              <Trophy className="h-6 w-6 text-secondary" />
              {t("hallOfFame.title")}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-3 mt-4">
            {/* ปุ่มเลือกประเภทการค้นหา */}
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                size="sm"
                variant={searchType === "name" ? "default" : "outline"}
                onClick={() => setSearchType("name")}
                className="gap-1.5 font-medium"
              >
                <User className="h-3.5 w-3.5" />
                ค้นหาด้วยชื่อ
              </Button>
              <Button
                type="button"
                size="sm"
                variant={searchType === "id" ? "default" : "outline"}
                onClick={() => setSearchType("id")}
                className="gap-1.5 font-medium"
              >
                <AtSign className="h-3.5 w-3.5" />
                ค้นหาด้วย ID
              </Button>
            </div>

            {/* ฟอร์มค้นหา: ต้องกด Submit จึงจะกรองผลลัพธ์ */}
            <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
              <div className="relative flex-1">
                {searchType === "id" ? (
                  <AtSign className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                ) : (
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                )}
                <Input
                  placeholder={
                    searchType === "id"
                      ? "กรอก Foodfan ID เช่น boyza123"
                      : "กรอกชื่อที่ต้องการค้นหา..."
                  }
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className={`pl-9 ${searchQuery || isSearching ? "pr-8" : ""}`}
                />
                {(searchQuery || isSearching) && (
                  <button
                    type="button"
                    onClick={handleClearSearch}
                    aria-label="ล้างคำค้นหา"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              <Button
                type="submit"
                disabled={isSearchingLoading}
                className="shrink-0 gap-1.5 font-semibold"
              >
                {isSearchingLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Search className="h-4 w-4" />
                )}
                ค้นหา
              </Button>
            </form>

            {/* แถบสถานะเมื่อกำลังแสดงผลจากการค้นหา */}
            {isSearching && submittedSearch && (
              <div className="flex items-center justify-between rounded-lg bg-muted/60 px-3 py-1.5 text-xs text-muted-foreground">
                <span className="truncate">
                  ค้นหาด้วย{submittedSearch.type === "id" ? " ID" : "ชื่อ"}:{" "}
                  <strong className="text-foreground">
                    {submittedSearch.type === "id"
                      ? `@${submittedSearch.query}`
                      : submittedSearch.query}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={handleClearSearch}
                  className="shrink-0 ml-2 font-medium text-primary hover:underline"
                >
                  ดู 100 อันดับแรก
                </button>
              </div>
            )}
          </div>
        </div>

        <ScrollArea
          className="flex-1 p-6 pt-2 max-h-[50vh] sm:max-h-[60vh] overflow-y-auto pr-4"
          type="always"
        >
          <div className="space-y-1">
            {isSearching && isSearchingLoading && (
              <div className="py-6 text-center text-sm font-medium text-muted-foreground animate-pulse">
                {t("hallOfFame.searching")}
              </div>
            )}

            {!isSearchingLoading &&
              displayDonators.map((donator) => {
                const rank = donator.rank as number;
                const isTopThree = rank > 0 && rank <= 3;
                const isLargeRank = rank >= 101;
                const isClickable = !!donator.userId;

                return (
                  <div
                    key={donator.userId}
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
                        <p
                          className={`min-w-0 font-medium flex items-center gap-1.5 transition-colors ${
                            isClickable
                              ? "group-hover:text-blue-600 group-hover:underline text-foreground"
                              : "text-foreground"
                          }`}
                        >
                          <span className="truncate">
                            {donator.name || "Anonymous"}
                          </span>
                          <UserBadgeIcon badge={donator.emoji} />
                        </p>
                        {getRankIcon(rank)}
                        {isLargeRank && (
                          <span className="inline-flex w-fit shrink-0 items-center rounded-full border border-border/50 bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground">
                            #{rank.toLocaleString()}
                          </span>
                        )}
                      </div>

                      {donator.foodfanId && (
                        <p className="text-xs font-mono text-muted-foreground truncate">
                          @{donator.foodfanId}
                        </p>
                      )}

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
                {isSearching
                  ? t("hallOfFame.noSearchResults")
                  : t("hallOfFame.noResults")}
              </div>
            )}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}