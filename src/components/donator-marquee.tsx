// src/components/donator-marquee.tsx
"use client";

import { motion } from "framer-motion";
import { Heart } from "lucide-react";
import { useI18n } from "@/src/i18n/context";
import type { Donator } from "@/src/types";
import { useCurrency } from "@/src/hooks/use-currency"; // 👈 1. นำเข้า useCurrency

interface DonatorMarqueeProps {
  donators: Donator[];
}

export function DonatorMarquee({ donators }: DonatorMarqueeProps) {
  const { t } = useI18n();
  const { formatPrice } = useCurrency(); // 👈 2. เรียกใช้งาน Hook

  // Take last 10 donators
  const lastTen = donators.slice(-10);
  
  // Duplicate for seamless loop
  const items = [...lastTen, ...lastTen];

  return (
    <div className="relative w-full overflow-hidden bg-gradient-to-r from-primary/5 via-secondary/5 to-primary/5 py-3 rounded-xl border border-border/50">
      {/* Gradient fade edges */}
      <div className="pointer-events-none absolute left-0 top-0 z-10 h-full w-16 bg-gradient-to-r from-background to-transparent" />
      <div className="pointer-events-none absolute right-0 top-0 z-10 h-full w-16 bg-gradient-to-l from-background to-transparent" />

      {/* Header label */}
      <div className="absolute left-4 top-1/2 z-20 -translate-y-1/2 flex items-center gap-1.5 bg-background/90 backdrop-blur-sm px-2 py-1 rounded-full border border-border/50">
        <Heart className="h-3.5 w-3.5 text-primary fill-primary" />
        <span className="text-xs font-medium text-muted-foreground">{t("marquee.supporters")}</span>
      </div>

      {/* Scrolling content */}
      <motion.div
        className="flex items-center gap-6 pl-32"
        animate={{
          x: [0, -50 * lastTen.length],
        }}
        transition={{
          x: {
            duration: 20,
            repeat: Infinity,
            ease: "linear",
          },
        }}
      >
        {items.map((donator, index) => (
          <div
            key={`${donator.id}-${index}`}
            className="flex shrink-0 items-center gap-2 rounded-full bg-card px-3 py-1.5 border border-border/40 shadow-sm"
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
                {/* 👇 3. ใช้ formatPrice แทนการพิมพ์ $ ตรงๆ */}
                {formatPrice(donator.amount)}
              </span>
            )}
          </div>
        ))}
      </motion.div>
    </div>
  );
}