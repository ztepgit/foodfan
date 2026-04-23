// src/components/top-spenders-podium.tsx
"use client";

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
}

interface TopSpendersPodiumProps {
  topThree: GroupedDonator[];
}

const podiumConfig = [
  {
    rank: 2,
    height: "h-20",
    bgColor: "bg-slate-400",
    iconColor: "text-slate-600",
    delay: 0.2,
  },
  {
    rank: 1,
    height: "h-28",
    bgColor: "bg-secondary",
    iconColor: "text-amber-600",
    delay: 0,
  },
  {
    rank: 3,
    height: "h-16",
    bgColor: "bg-amber-700",
    iconColor: "text-amber-800",
    delay: 0.4,
  },
];

export function TopSpendersPodium({ topThree = [] }: TopSpendersPodiumProps) {
  const { t } = useI18n();
  const { formatPrice } = useCurrency();

  // Safely pad the array so UI layout never breaks (always length 3)
  const safeTopThree = [
    topThree[0] || null,
    topThree[1] || null,
    topThree[2] || null,
  ];

  // Reorder for visual rendering: [2nd, 1st, 3rd]
  const orderedSpenders = [safeTopThree[1], safeTopThree[0], safeTopThree[2]];

  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
      <div className="mb-6 flex items-center justify-center gap-2">
        <Crown className="h-5 w-5 text-secondary" />
        <h2 className="text-lg font-semibold text-foreground">{t("topSpenders.title")}</h2>
      </div>

      {topThree.length === 0 ? (
        // Elegant Fallback when absolute zero data
        <div className="py-8 text-center text-muted-foreground flex flex-col items-center gap-2">
           <Medal className="h-8 w-8 opacity-20" />
           <p className="text-sm font-medium">ยังไม่มีผู้สนับสนุนในขณะนี้</p>
        </div>
      ) : (
        <div className="flex items-end justify-center gap-2">
          {orderedSpenders.map((spender, index) => {
            const config = podiumConfig[index];
            const isFirst = config.rank === 1;
            const isEmpty = !spender;

            return (
              <motion.div
                key={spender?.userId || `empty-podium-slot-${config.rank}`}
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
                          isFirst
                            ? "bg-secondary text-secondary-foreground ring-2 ring-secondary ring-offset-2 ring-offset-card"
                            : "bg-muted text-foreground"
                        )}
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ delay: config.delay + 0.2, type: "spring" }}
                      >
                        {spender.avatarUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={spender.avatarUrl} alt={spender.name} className="h-full w-full object-cover" />
                        ) : (
                          // Safe Avatar Fallback
                          <span className={cn("text-sm font-bold", isFirst ? "text-white" : "text-foreground")}>
                            {spender.name ? spender.name.charAt(0).toUpperCase() : "?"}
                          </span>
                        )}
                        
                        {isFirst && (
                          <motion.div
                            className="absolute -top-2 -right-1 z-10"
                            initial={{ rotate: -30, scale: 0 }}
                            animate={{ rotate: 0, scale: 1 }}
                            transition={{ delay: 0.6, type: "spring" }}
                          >
                            <Crown className="h-4 w-4 fill-secondary text-secondary drop-shadow-md" />
                          </motion.div>
                        )}
                      </motion.div>

                      <p className="mb-1 max-w-[80px] truncate text-center text-xs font-medium text-foreground">
                        {spender.name ? spender.name.split(" ")[0] : "Anonymous"}
                      </p>
                      
                      {/* CRITICAL FIX: Use totalAmount strictly */}
                      <p className="mb-2 text-xs text-muted-foreground font-semibold">
                        {formatPrice(spender.totalAmount || 0)}
                      </p>
                    </>
                  ) : (
                    // Elegant Empty Placeholder for Rank 2 or 3 if they don't exist yet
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
                      {config.rank}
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