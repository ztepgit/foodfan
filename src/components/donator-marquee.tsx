//src/components/donator-marquee.tsx
"use client";

import { useEffect, useRef, useState, useMemo } from "react";
import { motion } from "framer-motion";
import { Heart, Loader2, Sparkles } from "lucide-react";
import { useI18n } from "@/src/i18n/context";
import { useCurrency } from "@/src/hooks/use-currency";
import { useLeaderboardStore } from "@/src/store/donation-queue";
import { useDonationsHybrid } from "@/src/hooks/use-donations-realtime";
import { cn } from "@/lib/utils";
// 🌟 นำเข้า Hook ของระบบแชท
import { useChat } from "@/src/components/chat/ChatProvider";

const MAX_VISIBLE = 12;

export function DonatorMarquee() {
  const { t } = useI18n();
  const { formatPrice } = useCurrency();
  // 🌟 เรียกใช้ฟังก์ชันเปิดแชทจาก Hook
  const { openChatWith } = useChat();

  const { isLoading } = useDonationsHybrid();

  const queue = useLeaderboardStore((s) => s.recentQueue);
  console.log("MARQUEE QUEUE:", queue);

  const [containerWidth, setContainerWidth] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  
  // 🌟 1. เพิ่ม mounted state
  const [mounted, setMounted] = useState(false);

  // 🌟 นำ EMPTY_ITEMS มาสร้างใน Component เพื่อให้ดึง t() ได้
  const emptyItems = useMemo(() => [
    { id: "empty-1", name: t("marquee.empty1"), amount: undefined, avatarUrl: undefined },
    { id: "empty-2", name: t("marquee.empty2"), amount: undefined, avatarUrl: undefined },
    { id: "empty-3", name: t("marquee.empty3"), amount: undefined, avatarUrl: undefined },
  ], [t]);

  useEffect(() => {
    // 🌟 2. Set mounted = true หลังจาก First Client Render
    setMounted(true);

    if (containerRef.current) {
      setContainerWidth(containerRef.current.offsetWidth);
    }

    const handleResize = () => {
      if (containerRef.current) setContainerWidth(containerRef.current.offsetWidth);
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // 🌟 3. Safe Hydration Logic: 
  // หากยังไม่ Mount ให้บังคับใช้ emptyItems เพื่อให้ HTML ฝั่ง Client กับ SSR ตรงกัน 100%
  const visible = (
    mounted && queue?.length > 0 
      ? queue.slice(0, MAX_VISIBLE) 
      : emptyItems
  ) as typeof queue;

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
        <span className="text-xs font-medium text-muted-foreground">{t("marquee.supporters")}</span>
      </div>

      {isLoading && (
        <div className="absolute right-4 top-1/2 z-20 -translate-y-1/2 flex items-center gap-2 text-xs font-semibold text-muted-foreground bg-background/80 px-2 py-0.5 rounded-md">
          <Loader2 className="w-3 h-3 animate-spin" /> {t("marquee.loading")}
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
        {items.map((donator, index) => {
          // เช็คว่ากดได้ไหม (มี ID จริง ไม่ใช่ Empty)
          const isClickable = donator.id && !donator.id.toString().startsWith("empty");

          return (
            <motion.div
              key={`${donator.id}-${index}`}
              // 🌟 เมื่อคลิก ถ้ามี userId จริง ให้เปิดห้องแชท
              onClick={() => {
                if (isClickable && donator.userId) {
                  openChatWith(donator.userId, donator.name || "Anonymous");
                }
              }}
              initial={donator.highlight ? { scale: 0.6, opacity: 0 } : false}
              animate={donator.highlight ? { scale: 1.15, opacity: 1 } : false}
              transition={donator.highlight ? { type: "spring", stiffness: 300, damping: 15 } : undefined}
              className={cn(
                "relative flex shrink-0 items-center gap-2 rounded-full px-3 py-1.5 border transition-all duration-500",
                donator.highlight
                  ? "bg-gradient-to-r from-purple-600 via-pink-600 to-purple-600 bg-[length:200%_auto] animate-gradient-fast text-white shadow-[0_0_15px_rgba(168,85,247,0.5)] z-50 border-white/30"
                  : "bg-card border-border/40 z-10",
                // 🌟 เพิ่มคลาส cursor และ hover ถ้าสามารถกดคลิกได้
                isClickable && donator.userId && "cursor-pointer hover:border-primary/50 group"
              )}
            >
              {/* 🔥 Glow Pulse Effect */}
              {donator.highlight && (
                <div className="absolute inset-0 rounded-full bg-white/20 blur-md animate-pulse -z-10" />
              )}

              <div className={cn(
                "flex h-6 w-6 items-center justify-center overflow-hidden rounded-full bg-white/10 transition-transform",
                donator.highlight ? "ring-2 ring-white/80 shadow-inner" : "bg-gradient-to-br from-primary/20 to-secondary/20",
                // 🌟 เอฟเฟกต์ Avatar ขยายเมื่อ hover ถ้ากดได้
                isClickable && donator.userId && "group-hover:scale-110"
              )}>
                {donator.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={donator.avatarUrl}
                    alt={donator.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className={cn("text-xs font-bold", donator.highlight ? "text-white" : "text-primary")}>
                    {donator.name ? donator.name.charAt(0).toUpperCase() : "?"}
                  </span>
                )}
              </div>

              <span className={cn(
                "text-sm whitespace-nowrap flex items-center gap-1.5 transition-colors",
                donator.highlight ? "text-white font-extrabold tracking-wide drop-shadow-md" : "text-foreground font-medium",
                // 🌟 เอฟเฟกต์ สี Text เปลื่ยนเมื่อ hover ถ้ากดได้
                isClickable && donator.userId && !donator.highlight && "group-hover:text-primary"
              )} suppressHydrationWarning>
                {donator.highlight && <Sparkles className="h-4 w-4 text-white animate-pulse drop-shadow-lg" />}
                {donator.name || "Anonymous"}
                {donator.emoji && (
                  <span className="inline-block">
                    {donator.emoji}
                  </span>
                )}
              </span>

              {donator.amount !== undefined && (
                <span className={cn(
                  "text-xs",
                  donator.highlight ? "text-white bg-black/30 px-2 py-0.5 rounded-full font-bold backdrop-blur-sm" : "text-muted-foreground"
                )}>
                  {formatPrice(donator.amount)}
                </span>
              )}
            </motion.div>
          );
        })}
      </motion.div>
    </div>
  );
}