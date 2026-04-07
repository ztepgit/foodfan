"use client";

import { motion } from "framer-motion";
import { Crown, Medal } from "lucide-react";
import { useI18n } from "@/src/i18n/context";
import type { Donator } from "@/src/types";
import { useCurrency } from "@/src/hooks/use-currency"; // 👈 นำเข้า hook

interface TopSpendersPodiumProps {
  topThree: Donator[];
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

export function TopSpendersPodium({ topThree }: TopSpendersPodiumProps) {
  const { t } = useI18n();
  const { formatPrice } = useCurrency(); // 👈 เรียกใช้งาน hook

  if (topThree.length < 3) return null;

  // Reorder to: 2nd, 1st, 3rd for podium display
  const orderedSpenders = [topThree[1], topThree[0], topThree[2]];

  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
      <div className="mb-6 flex items-center justify-center gap-2">
        <Crown className="h-5 w-5 text-secondary" />
        <h2 className="text-lg font-semibold text-foreground">{t("topSpenders.title")}</h2>
      </div>

      <div className="flex items-end justify-center gap-2">
        {orderedSpenders.map((spender, index) => {
          const config = podiumConfig[index];
          const isFirst = config.rank === 1;

          return (
            <motion.div
              key={spender.id}
              className="flex flex-col items-center"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: config.delay, duration: 0.5 }}
            >
              {/* Avatar and name */}
              <motion.div
                className={`relative mb-2 flex h-12 w-12 items-center justify-center rounded-full ${isFirst
                    ? "bg-secondary text-secondary-foreground ring-2 ring-secondary ring-offset-2 ring-offset-card"
                    : "bg-muted text-foreground"
                  }`}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: config.delay + 0.2, type: "spring" }}
              >
                <span className="text-sm font-bold">
                  {spender.name.charAt(0)}
                </span>
                {isFirst && (
                  <motion.div
                    className="absolute -top-2 -right-1"
                    initial={{ rotate: -30, scale: 0 }}
                    animate={{ rotate: 0, scale: 1 }}
                    transition={{ delay: 0.6, type: "spring" }}
                  >
                    <Crown className="h-4 w-4 fill-secondary text-secondary" />
                  </motion.div>
                )}
              </motion.div>

              <p className="mb-1 max-w-[80px] truncate text-center text-xs font-medium text-foreground">
                {spender.name.split(" ")[0]}
              </p>
              <p className="mb-2 text-xs text-muted-foreground">
                {/* 👇 เปลี่ยนจาก ${spender.amount} เป็นการเรียกใช้ formatPrice */}
                {spender.amount ? formatPrice(spender.amount) : formatPrice(0)}
              </p>

              {/* Podium block */}
              <motion.div
                className={`flex w-20 items-center justify-center rounded-t-lg ${config.height} ${config.bgColor}`}
                initial={{ height: 0 }}
                animate={{ height: "auto" }}
                transition={{ delay: config.delay + 0.1, duration: 0.4 }}
              >
                <div className="flex flex-col items-center">
                  <Medal className={`h-5 w-5 ${config.iconColor}`} />
                  <span className="text-sm font-bold text-white">
                    {config.rank}
                  </span>
                </div>
              </motion.div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}