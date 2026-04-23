// src/components/donator-marquee.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Heart, Loader2, Sparkles } from "lucide-react";
import { useI18n } from "@/src/i18n/context";
import { useCurrency } from "@/src/hooks/use-currency";
import { useDonationQueue } from "@/src/store/donation-queue";
import { useDonationsRealtime } from "@/src/hooks/use-donations-realtime";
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

  const { isLoading } = useDonationsRealtime();

  const queue = useDonationQueue((s) => s.queue);
  const clearHighlights = useDonationQueue((s) => s.clearHighlights);

  // 🌟 State เก็บความกว้างของหน้าจอเพื่อคำนวณการวิ่ง (Responsive)
  const [containerWidth, setContainerWidth] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (containerRef.current) {
      setContainerWidth(containerRef.current.offsetWidth);
    }
    
    // อัปเดตความกว้างเมื่อมีการย่อขยายหน้าจอ
    const handleResize = () => {
      if (containerRef.current) setContainerWidth(containerRef.current.offsetWidth);
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    if (queue.length > 0 && queue[0].isSelf) {
      const timer = setTimeout(() => {
        clearHighlights();
      }, 4000);

      return () => clearTimeout(timer);
    }
  }, [queue, clearHighlights]);

  let visible = queue.slice(0, MAX_VISIBLE);
  if (visible.length === 0) {
    visible = EMPTY_ITEMS as any;
  }

  // 🌟 สร้างคิวที่ยาวพอที่จะล้นจอแน่นอน (ทำซ้ำ 3-4 ชุด)
  const items = [...visible, ...visible, ...visible, ...visible]; 
  
  // 🌟 คำนวณความเร็ว (ยิ่งคนเยอะ ยิ่งวิ่งนานขึ้นนิดนึง)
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
        <span className="text-xs font-medium text-muted-foreground">{t("marquee.supporters")}</span>
      </div>

      {isLoading && (
        <div className="absolute right-4 top-1/2 z-20 -translate-y-1/2 flex items-center gap-2 text-xs font-semibold text-muted-foreground bg-background/80 px-2 py-0.5 rounded-md">
          <Loader2 className="w-3 h-3 animate-spin" /> โหลดข้อมูล...
        </div>
      )}

      {/* 🌟 ปรับปรุงการคำนวณ Animate ให้เนียนขึ้น */}
      <motion.div
        className="flex items-center gap-6 pl-40 w-max" // เพิ่ม w-max เพื่อไม่ให้โดนบีบ
        animate={
          containerWidth > 0 
            // เลื่อนไปทางซ้ายเท่ากับความกว้างของ 1 ชุด (เพื่อความต่อเนื่อง)
            ? { x: [0, -((containerWidth * visible.length) / 3)] } // ปรับสูตรการเลื่อน
            : { x: [0, -1000] } // ค่าเริ่มต้นระหว่างรอวัดความกว้าง
        }
        transition={{
          x: { duration: duration, repeat: Infinity, ease: "linear" },
        }}
      >
        {items.map((donator, index) => (
          <motion.div
            key={`${donator.id}-${index}`}
            initial={donator.isSelf ? { scale: 0.6, opacity: 0 } : false}
            animate={donator.isSelf ? { scale: 1.25, opacity: 1 } : false}
            transition={donator.isSelf ? { type: "spring", stiffness: 300, damping: 15 } : undefined}
            className={cn(
              "relative flex shrink-0 items-center gap-2 rounded-full px-3 py-1.5 border shadow-sm transition-all duration-500",
              donator.isSelf
                ? "bg-gradient-to-r from-yellow-400 via-amber-500 to-orange-500 text-white border-white/40 shadow-[0_0_25px_rgba(245,158,11,0.9)] z-50 overflow-visible"
                : "bg-card border-border/40 z-10"
            )}
          >
            {/* Absolute Attention Layer for isSelf */}
            {donator.isSelf && (
              <div className="absolute inset-0 -z-10 rounded-full bg-orange-400/40 animate-ping opacity-75" />
            )}

            <div className={cn(
              "flex h-6 w-6 items-center justify-center overflow-hidden rounded-full",
              donator.isSelf ? "ring-2 ring-white/80 shadow-inner" : "bg-gradient-to-br from-primary/20 to-secondary/20"
            )}>
              {donator.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={donator.avatarUrl}
                  alt={donator.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className={cn("text-xs font-semibold", donator.isSelf ? "text-orange-700" : "text-primary")}>
                  {donator.name.charAt(0).toUpperCase()}
                </span>
              )}
            </div>

            <span className={cn(
              "text-sm whitespace-nowrap flex items-center gap-1.5", 
              donator.isSelf ? "text-white font-extrabold tracking-wide drop-shadow-md" : "text-foreground font-medium"
            )}>
              {donator.isSelf && <Sparkles className="h-4 w-4 text-yellow-200 animate-pulse drop-shadow-lg" />}
              {donator.name}
            </span>
            
            {donator.amount && (
              <span className={cn(
                "text-xs", 
                donator.isSelf ? "text-yellow-100 bg-black/20 px-2 py-0.5 rounded-full font-bold backdrop-blur-sm" : "text-muted-foreground"
              )}>
                {formatPrice(donator.amount)}
              </span>
            )}
          </motion.div>
        ))}
      </motion.div>
    </div>
  );
}