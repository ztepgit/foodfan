// src/components/donator-marquee.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Heart, Loader2, Sparkles } from "lucide-react";
import { useI18n } from "@/src/i18n/context";
import { useCurrency } from "@/src/hooks/use-currency";
import { useLeaderboardStore } from "@/src/store/donation-queue"; 
import { useDonationsHybrid } from "@/src/hooks/use-donations-realtime";
import { cn } from "@/lib/utils";

const MAX_VISIBLE = 12;

const EMPTY_ITEMS = [
  { id: "empty-1", name: "ยังไม่มีคนใจดี...", amount: undefined, avatarUrl: undefined },
  { id: "empty-2", name: "มาเป็นคนแรกสิ ❤️", amount: undefined, avatarUrl: undefined },
  { id: "empty-3", name: "หมุนวงล้อรอได้เลย!", amount: undefined, avatarUrl: undefined },
];

export function DonatorMarquee() {
  const { t } = useI18n();
  const { formatPrice } = useCurrency();
  const { isLoading } = useDonationsHybrid();

  const [mounted, setMounted] = useState(false);
  const [containerWidth, setContainerWidth] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  const rawQueue = useLeaderboardStore((s) => s.recentQueue);
  const queue = mounted ? (rawQueue ?? []) : [];

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;

    if (containerRef.current) {
      setContainerWidth(containerRef.current.offsetWidth);
    }
    
    const handleResize = () => {
      if (containerRef.current) setContainerWidth(containerRef.current.offsetWidth);
    };
    
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [mounted]);

  if (!mounted) {
    return (
      <div className="relative w-full h-[52px] overflow-hidden bg-gradient-to-r from-primary/5 via-secondary/5 to-primary/5 rounded-xl border border-border/50 flex items-center">
        <div className="pointer-events-none absolute left-0 top-0 z-10 h-full w-16 bg-gradient-to-r from-background to-transparent" />
        <div className="pointer-events-none absolute right-0 top-0 z-10 h-full w-16 bg-gradient-to-l from-background to-transparent" />
        <div className="absolute left-4 top-1/2 z-20 -translate-y-1/2 flex items-center gap-1.5 bg-background/90 backdrop-blur-sm px-2 py-1 rounded-full border border-border/50">
          <Heart className="h-3.5 w-3.5 text-primary fill-primary" />
          <span className="text-xs font-medium text-muted-foreground" suppressHydrationWarning>
            {t("marquee.supporters")}
          </span>
        </div>
      </div>
    );
  }

  let visible = queue.slice(0, MAX_VISIBLE);
  if (visible.length === 0) {
    visible = EMPTY_ITEMS as any;
  }

  const items = [...visible, ...visible, ...visible, ...visible]; 
  const duration = Math.max(visible.length * 3, 15);

  return (
    <div 
      ref={containerRef}
      className="relative w-full h-[52px] overflow-hidden bg-gradient-to-r from-primary/5 via-secondary/5 to-primary/5 rounded-xl border border-border/50 flex items-center"
    >
      <div className="pointer-events-none absolute left-0 top-0 z-10 h-full w-16 bg-gradient-to-r from-background to-transparent" />
      <div className="pointer-events-none absolute right-0 top-0 z-10 h-full w-16 bg-gradient-to-l from-background to-transparent" />

      <div className="absolute left-4 top-1/2 z-20 -translate-y-1/2 flex items-center gap-1.5 bg-background/90 backdrop-blur-sm px-2 py-1 rounded-full border border-border/50">
        <Heart className="h-3.5 w-3.5 text-primary fill-primary animate-pulse" />
        <span className="text-xs font-medium text-muted-foreground" suppressHydrationWarning>
          {t("marquee.supporters")}
        </span>
      </div>

      {isLoading && (
        <div className="absolute right-4 top-1/2 z-20 -translate-y-1/2 flex items-center gap-2 text-xs font-semibold text-muted-foreground bg-background/80 px-2 py-0.5 rounded-md">
          <Loader2 className="w-3 h-3 animate-spin" /> โหลดข้อมูล...
        </div>
      )}

      <motion.div
        className="flex items-center gap-6 pl-40 w-max" 
        animate={
          containerWidth > 0 
            ? { x: [0, -((containerWidth * visible.length) / 3)] } 
            : { x: [0, -1000] } 
        }
        transition={{
          x: { duration: duration, repeat: Infinity, ease: "linear" },
        }}
      >
        {items.map((donator, index) => (
          <motion.div
            key={`${donator.id}-${index}`}
            initial={donator.highlight ? { scale: 0.6, opacity: 0 } : false}
            animate={donator.highlight ? { scale: 1.25, opacity: 1 } : false}
            transition={donator.highlight ? { type: "spring", stiffness: 300, damping: 15 } : undefined}
            className={cn(
              "relative flex shrink-0 items-center gap-2 rounded-full px-3 py-1.5 border transition-all duration-500",
              donator.highlight
                ? "bg-[linear-gradient(270deg,#ff0000,#ff9900,#33ff00,#00ccff,#6633ff,#ff00cc,#ff0000)] bg-[length:400%_400%] animate-[rainbow_3s_linear_infinite] text-white shadow-[0_0_20px_rgba(255,255,255,0.8)] z-50 overflow-visible"
                : "bg-card border-border/40 z-10"
            )}
          >
            {/* Glow Pulse Effect */}
            {donator.highlight && (
              <div className="absolute inset-0 rounded-full bg-white/30 blur-md animate-pulse -z-10" />
            )}

            <div className={cn(
              "flex h-6 w-6 items-center justify-center overflow-hidden rounded-full bg-white/10",
              donator.highlight ? "ring-2 ring-white/80 shadow-inner" : "bg-gradient-to-br from-primary/20 to-secondary/20"
            )}>
              {donator.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={donator.avatarUrl}
                  alt={donator.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className={cn("text-xs font-bold", donator.highlight ? "text-white" : "text-primary")} suppressHydrationWarning>
                  {donator.name ? donator.name.charAt(0).toUpperCase() : "?"}
                </span>
              )}
            </div>

            <span className={cn(
              "text-sm whitespace-nowrap flex items-center gap-1.5", 
              donator.highlight ? "text-white font-extrabold tracking-wide drop-shadow-md" : "text-foreground font-medium"
            )} suppressHydrationWarning>
              {donator.highlight && <Sparkles className="h-4 w-4 text-white animate-pulse drop-shadow-lg" />}
              {donator.name || "Anonymous"}
            </span>
            
            {donator.amount !== undefined && (
              <span className={cn(
                "text-xs", 
                donator.highlight ? "text-white bg-black/30 px-2 py-0.5 rounded-full font-bold backdrop-blur-sm" : "text-muted-foreground"
              )} suppressHydrationWarning>
                {formatPrice(donator.amount)}
              </span>
            )}
          </motion.div>
        ))}
      </motion.div>
    </div>
  );
}