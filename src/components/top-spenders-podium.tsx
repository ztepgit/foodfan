// src/components/top-spenders-podium.tsx
"use client";

import { motion } from "framer-motion";
import { Crown, Medal } from "lucide-react";
import { useI18n } from "@/src/i18n/context";
import { useCurrency } from "@/src/hooks/use-currency";
import { cn } from "@/lib/utils";
// 🌟 นำเข้า Hook ของระบบแชท
import { useChat } from "@/src/components/chat/ChatProvider";

// Use the exact interface from group-donators to guarantee strict typing
export interface GroupedDonator {
  userId: string;
  name: string;
  totalAmount: number;
  avatarUrl?: string | null;
  lastDonatedAt?: string;
  rank?: number;
}

interface TopSpendersPodiumProps {
  topThree: GroupedDonator[];
}

function getPodiumStyle(rank: number) {
  const commonHeight = "h-24";

  switch (rank) {
    case 1:
      return {
        bgColor: "bg-amber-500",
        iconColor: "text-yellow-200",
        ringColor: "ring-amber-400 text-amber-500 bg-amber-100",
        height: commonHeight,
      };
    case 2:
      return {
        bgColor: "bg-zinc-500",
        iconColor: "text-zinc-200",
        ringColor: "ring-zinc-300 text-zinc-500 bg-zinc-100",
        height: commonHeight,
      };
    case 3:
      return {
        bgColor: "bg-orange-700",
        iconColor: "text-orange-200",
        ringColor: "ring-orange-500 text-orange-700 bg-orange-100",
        height: commonHeight,
      };
    default:
      return {
        bgColor: "bg-muted",
        iconColor: "text-muted-foreground",
        ringColor: "ring-muted text-muted-foreground bg-muted/20",
        height: commonHeight,
      };
  }
}

export function TopSpendersPodium({ topThree = [] }: TopSpendersPodiumProps) {
  const { t } = useI18n();
  const { formatPrice } = useCurrency();
  // 🌟 เรียกใช้ฟังก์ชันเปิดแชทจาก Hook
  const { openChatWith } = useChat();

  // 1. Sort deterministicly: Amount DESC, then Name ASC (dictionary order)
  const sortedSpenders = [...topThree].sort((a, b) => {
    if (b.totalAmount !== a.totalAmount) {
      return b.totalAmount - a.totalAmount;
    }
    return a.name.localeCompare(b.name);
  });

  // 2. Take top 3 for podium
  const safeTopThree = [
    sortedSpenders[0] || null,
    sortedSpenders[1] || null,
    sortedSpenders[2] || null,
  ];

  // 3. Order for display: Left (2nd), Center (1st), Right (3rd)
  const orderedSpenders = [
    { data: safeTopThree[1], displayOrder: 1, delay: 0.2 }, // ซ้าย
    { data: safeTopThree[0], displayOrder: 2, delay: 0 },   // กลาง
    { data: safeTopThree[2], displayOrder: 3, delay: 0.4 }, // ขวา
  ];

  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
      <div className="mb-6 flex items-center justify-center gap-2">
        <Crown className="h-5 w-5 text-secondary" />
        <h2 className="text-lg font-semibold text-foreground">{t("topSpenders.title")}</h2>
      </div>

      {sortedSpenders.length === 0 ? (
        // Elegant Fallback when absolute zero data
        <div className="py-8 text-center text-muted-foreground flex flex-col items-center gap-2">
          <Medal className="h-8 w-8 opacity-20" />
          <p className="text-sm font-medium">ยังไม่มีผู้สนับสนุนในขณะนี้</p>
        </div>
      ) : (
        <div className="flex items-end justify-center gap-2">
          {orderedSpenders.map((slot, index) => {
            const spender = slot.data;
            const isEmpty = !spender;
            // 🌟 Use rank strictly from DB
            const actualRank = spender?.rank || 0;
            const style = getPodiumStyle(actualRank);

            return (
              <motion.div
                key={spender?.userId || spender?.name || `empty-podium-slot-${index}`}
                className="flex flex-col items-center"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: slot.delay, duration: 0.5 }}
              >
                {/* 1. Header Section (Avatar + Info) */}
                <div 
                  className={cn(
                    "flex flex-col items-center min-h-[88px] justify-end",
                    // 🌟 เพิ่มคลาสให้รู้ว่ากดได้เมื่อมี userId
                    !isEmpty && spender.userId && "cursor-pointer group" 
                  )}
                  // 🌟 ฝัง event onClick ตรงนี้
                  onClick={() => {
                    if (!isEmpty && spender.userId) {
                      openChatWith(spender.userId, spender.name || 'Anonymous');
                    }
                  }}
                >
                  {!isEmpty ? (
                    <>
                      <motion.div
                        className={cn(
                          "relative mb-2 flex h-12 w-12 items-center justify-center overflow-hidden rounded-full ring-2 ring-offset-2 ring-offset-card transition-transform",
                          style.ringColor,
                          // 🌟 เพิ่มลูกเล่นตอน hover ให้อวาตาร์ขยายขึ้นนิดนึง
                          spender.userId && "group-hover:scale-110"
                        )}
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ delay: slot.delay + 0.2, type: "spring" }}
                      >
                        {spender.avatarUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={spender.avatarUrl} alt={spender.name} className="h-full w-full object-cover" />
                        ) : (
                          <span className="text-sm font-bold text-white">
                            {spender.name ? spender.name.charAt(0).toUpperCase() : "?"}
                          </span>
                        )}
                      </motion.div>

                      <p className={cn(
                        "mb-1 max-w-[80px] truncate text-center text-xs font-medium text-foreground transition-colors",
                        // 🌟 เปลี่ยนสีชื่อตอน hover
                        spender.userId && "group-hover:text-blue-600 group-hover:underline"
                      )}>
                        {spender.name ? spender.name.split(" ")[0] : "Anonymous"}
                      </p>

                      <p className="mb-2 text-xs text-muted-foreground font-semibold">
                        {formatPrice(spender.totalAmount || 0)}
                      </p>
                    </>
                  ) : (
                    <div className="mb-4 flex flex-col items-center opacity-30">
                      <div className="h-10 w-10 rounded-full border-2 border-dashed border-muted-foreground flex items-center justify-center mb-2 bg-muted/20">
                        <span className="text-xs text-muted-foreground font-bold">?</span>
                      </div>
                      <div className="h-2 w-12 bg-muted rounded mb-1"></div>
                      <div className="h-2 w-8 bg-muted rounded"></div>
                    </div>
                  )}
                </div>

                {/* 2. Podium Base Block */}
                <motion.div
                  className={cn(
                    "flex w-20 items-center justify-center rounded-t-lg transition-colors",
                    style.height,
                    isEmpty ? "bg-muted/40" : style.bgColor
                  )}
                  initial={{ height: 0 }}
                  animate={{ height: "auto" }}
                  transition={{ delay: slot.delay + 0.1, duration: 0.4 }}
                >
                  <div className="flex flex-col items-center">
                    <Medal className={cn("h-5 w-5", isEmpty ? "text-muted-foreground/30" : style.iconColor)} />
                    <span className={cn("text-sm font-bold", isEmpty ? "text-muted-foreground/50" : "text-white")}>
                      {actualRank > 0 ? actualRank : "-"}
                    </span>
                  </div>
                </motion.div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}