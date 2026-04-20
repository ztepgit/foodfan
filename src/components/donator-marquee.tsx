// src/components/donator-marquee.tsx
"use client";

import { useEffect } from "react";
import { motion } from "framer-motion";
import { Heart, Loader2 } from "lucide-react";
import { useI18n } from "@/src/i18n/context";
import { useCurrency } from "@/src/hooks/use-currency";
import { useDonationQueue } from "@/src/store/donation-queue";
import { useDonationsRealtime } from "@/src/hooks/use-donations-realtime";
import { cn } from "@/lib/utils"; // 🌟 ใช้ cn เพื่อความสะดวก

const MAX_VISIBLE = 12;

const EMPTY_ITEMS = [
  { id: "empty-1", name: "ยังไม่มีคนใจดี...", amount: undefined },
  { id: "empty-2", name: "มาเป็นคนแรกสิ ❤️", amount: undefined },
  { id: "empty-3", name: "หมุนวงล้อรอได้เลย!", amount: undefined },
];

export function DonatorMarquee() {
  const { t } = useI18n();
  const { formatPrice } = useCurrency();

  // 🌟 1. รับสถานะ Loading มา
  const { isLoading } = useDonationsRealtime();
  
  const queue = useDonationQueue((s) => s.queue);
  const clearHighlights = useDonationQueue((s) => s.clearHighlights);

  // 🌟 8. Auto-remove highlight after short duration (3 seconds)
  useEffect(() => {
    const timer = setInterval(() => {
      clearHighlights();
    }, 3000);
    return () => clearInterval(timer);
  }, [clearHighlights]);

  // 🌟 5. Compute visible list
  let visible = queue.slice(0, MAX_VISIBLE);
  if (visible.length === 0) {
    visible = EMPTY_ITEMS as any;
  }

  // 🌟 6. Keep marquee running ALWAYS
  const items = [...visible, ...visible];
  const duration = Math.max(visible.length * 3, 10);

  return (
    // กำหนด h-[48px] หรือ py-3 คงที่ เพื่อป้องกัน Layout Shift (ข้อ 🎯 REQUIREMENTS)
    <div className="relative w-full h-[52px] overflow-hidden bg-gradient-to-r from-primary/5 via-secondary/5 to-primary/5 rounded-xl border border-border/50 flex items-center">
      
      {/* Gradient fade edges */}
      <div className="pointer-events-none absolute left-0 top-0 z-10 h-full w-16 bg-gradient-to-r from-background to-transparent" />
      <div className="pointer-events-none absolute right-0 top-0 z-10 h-full w-16 bg-gradient-to-l from-background to-transparent" />

      {/* Header label */}
      <div className="absolute left-4 top-1/2 z-20 -translate-y-1/2 flex items-center gap-1.5 bg-background/90 backdrop-blur-sm px-2 py-1 rounded-full border border-border/50">
        <Heart className="h-3.5 w-3.5 text-primary fill-primary animate-pulse" />
        <span className="text-xs font-medium text-muted-foreground">{t("marquee.supporters")}</span>
      </div>

      {/* 🌟 9. Render loading overlay (DO NOT block UI) */}
      {isLoading && (
        <div className="absolute right-4 top-1/2 z-20 -translate-y-1/2 flex items-center gap-2 text-xs font-semibold text-muted-foreground bg-background/80 px-2 py-0.5 rounded-md">
          <Loader2 className="w-3 h-3 animate-spin" /> โหลดข้อมูล...
        </div>
      )}

      {/* Scrolling content */}
      <motion.div
        className="flex items-center gap-6 pl-36"
        animate={{ x: [0, -200 * visible.length] }}
        transition={{
          x: { duration: duration, repeat: Infinity, ease: "linear" },
        }}
      >
        {items.map((donator, index) => (
          <div
            key={`${donator.id}-${index}`}
            // 🌟 7. Pulse highlight ONLY for self
            className={cn(
              "flex shrink-0 items-center gap-2 rounded-full px-3 py-1.5 border shadow-sm transition-all duration-500",
              donator.isSelf 
                ? "bg-yellow-100 dark:bg-yellow-900/30 border-yellow-400 scale-105 animate-pulse ring-2 ring-yellow-400/50 shadow-lg" 
                : "bg-card border-border/40"
            )}
          >
            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-primary/20 to-secondary/20">
              <span className="text-xs font-semibold text-primary">
                {donator.name.charAt(0).toUpperCase()}
              </span>
            </div>
            <span className="text-sm font-medium text-foreground whitespace-nowrap">
              {donator.name}
            </span>
            {donator.amount && (
              <span className="text-xs text-muted-foreground">
                {formatPrice(donator.amount)}
              </span>
            )}
          </div>
        ))}
      </motion.div>
    </div>
  );
}