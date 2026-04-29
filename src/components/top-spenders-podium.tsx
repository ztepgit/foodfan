// src/components/top-spenders-podium.tsx
"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import { Crown, Medal } from "lucide-react";
import { useI18n } from "@/src/i18n/context";
import { useCurrency } from "@/src/hooks/use-currency";
import { cn } from "@/lib/utils";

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

// 🌟 ปรับ Configuration ของ Podium ให้หน้าตาเหมือนกันทั้งหมด (เป็นธีม "แชมป์" ร่วม)
const podiumConfig = [
  {
    displayOrder: 1, // ซ้าย
    height: "h-24", // ปรับความสูงให้เท่ากันหมด
    bgColor: "bg-secondary", // ใช้สีหลัก (สีแชมป์) ทั้งหมด
    iconColor: "text-amber-600",
    delay: 0.2,
  },
  {
    displayOrder: 2, // กลาง
    height: "h-24",
    bgColor: "bg-secondary",
    iconColor: "text-amber-600",
    delay: 0,
  },
  {
    displayOrder: 3, // ขวา
    height: "h-24",
    bgColor: "bg-secondary",
    iconColor: "text-amber-600",
    delay: 0.4,
  },
];

export function TopSpendersPodium({ topThree = [] }: TopSpendersPodiumProps) {
  const { t } = useI18n();
  const { formatPrice } = useCurrency();

  // 🌟 Logic Dense Ranking: คำนวณอันดับร่วมก่อน เพื่อให้ได้ rank ที่ถูกต้อง
  const rankedSpenders = useMemo(() => {
    if (!topThree || topThree.length === 0) return [];

    let currentRank = 1;
    let currentAmount = topThree[0].totalAmount;

    return topThree.map((donator, index) => {
      if (index > 0 && donator.totalAmount < currentAmount) {
        currentRank++;
        currentAmount = donator.totalAmount;
      }
      return { ...donator, rank: currentRank };
    });
  }, [topThree]);

  // 🌟 ดึง 3 คนแรกมา (เรียงตามข้อมูลที่ส่งมา ซึ่งปกติจะเรียงตามยอดเงิน -> เวลา -> ชื่อ ตาม groupDonators อยู่แล้ว)
  // ดังนั้นถ้ามีอันดับ 1 หลายคน มันจะหยิบ 3 คนแรกมาตามลำดับพจนานุกรม (lexical order ของ id ที่เราทำไว้)
  const safeTopThree = [
    rankedSpenders[0] || null,
    rankedSpenders[1] || null,
    rankedSpenders[2] || null,
  ];

  // เรียงลำดับการแสดงผล ซ้าย -> กลาง -> ขวา (ให้คนแรกอยู่ตรงกลางเหมือนเดิม)
  const orderedSpenders = [safeTopThree[1], safeTopThree[0], safeTopThree[2]];

  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
      <div className="mb-6 flex items-center justify-center gap-2">
        <Crown className="h-5 w-5 text-secondary" />
        <h2 className="text-lg font-semibold text-foreground">{t("topSpenders.title")}</h2>
      </div>

      {rankedSpenders.length === 0 ? (
        // Elegant Fallback when absolute zero data
        <div className="py-8 text-center text-muted-foreground flex flex-col items-center gap-2">
           <Medal className="h-8 w-8 opacity-20" />
           <p className="text-sm font-medium">ยังไม่มีผู้สนับสนุนในขณะนี้</p>
        </div>
      ) : (
        <div className="flex items-end justify-center gap-2">
          {orderedSpenders.map((spender, index) => {
            const config = podiumConfig[index];
            const isEmpty = !spender;
            // ดึง rank จริงๆ ที่คำนวณไว้มาใช้ (ถ้าไม่มีคน ให้ default เป็น 0 ไปก่อน)
            const actualRank = spender ? spender.rank : 0; 
            
            return (
              <motion.div
                key={spender?.userId || spender?.name || `empty-podium-slot-${index}`}
                className="flex flex-col items-center"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: config.delay, duration: 0.5 }}
              >
                {/* 1. Header Section (Avatar + Info) */}
                <div className="flex flex-col items-center min-h-[88px] justify-end">
                  {!isEmpty ? (
                    <>
                      <motion.div
                        className={cn(
                          "relative mb-2 flex h-12 w-12 items-center justify-center overflow-hidden rounded-full",
                          "bg-secondary text-secondary-foreground ring-2 ring-secondary ring-offset-2 ring-offset-card" // 🌟 ใส่ styling ของแชมป์ให้ทุกคนที่มีข้อมูล
                        )}
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ delay: config.delay + 0.2, type: "spring" }}
                      >
                        {spender.avatarUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={spender.avatarUrl} alt={spender.name} className="h-full w-full object-cover" />
                        ) : (
                          <span className="text-sm font-bold text-white">
                            {spender.name ? spender.name.charAt(0).toUpperCase() : "?"}
                          </span>
                        )}
                        
                        {/* 🌟 แสดงมงกุฎให้ทุกคนบน Podium */}
                        <motion.div
                          className="absolute -top-2 -right-1 z-10"
                          initial={{ rotate: -30, scale: 0 }}
                          animate={{ rotate: 0, scale: 1 }}
                          transition={{ delay: 0.6, type: "spring" }}
                        >
                          <Crown className="h-4 w-4 fill-secondary text-secondary drop-shadow-md" />
                        </motion.div>
                      </motion.div>

                      <p className="mb-1 max-w-[80px] truncate text-center text-xs font-medium text-foreground">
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
                    config.height,
                    isEmpty ? "bg-muted/40" : config.bgColor
                  )}
                  initial={{ height: 0 }}
                  animate={{ height: "auto" }}
                  transition={{ delay: config.delay + 0.1, duration: 0.4 }}
                >
                  <div className="flex flex-col items-center">
                    <Medal className={cn("h-5 w-5", isEmpty ? "text-muted-foreground/30" : config.iconColor)} />
                    <span className={cn("text-sm font-bold", isEmpty ? "text-muted-foreground/50" : "text-white")}>
                      {/* 🌟 โชว์ Rank จริงๆ ที่คำนวณมา (ถ้าทุกคนเป็นที่ 1 ก็จะขึ้นเลข 1 ทั้ง 3 แท่น) */}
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