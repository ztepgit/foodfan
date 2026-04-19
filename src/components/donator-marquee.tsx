// src/components/donator-marquee.tsx
"use client";

import { motion } from "framer-motion";
import { Heart } from "lucide-react";
import { useI18n } from "@/src/i18n/context";
import { useCurrency } from "@/src/hooks/use-currency";
import { useDonationQueue } from "@/src/store/donation-queue";
import { useDonationsRealtime } from "@/src/hooks/use-donations-realtime";

const MAX_VISIBLE = 12; // โชว์แค่ 12 คนล่าสุดในป้ายไฟวิ่ง

// ❌ ลบ props { donators } ออก เพราะเราดึงจาก Store โดยตรง
export function DonatorMarquee() {
  const { t } = useI18n();
  const { formatPrice } = useCurrency();

  // 🌟 เรียก Hook ปลุกชีพทั้ง Initial Fetch และ Realtime!
  useDonationsRealtime();

  // 🌟 ดึงคิวจาก Zustand (Single Source of Truth)
  const queue = useDonationQueue((s) => s.queue);

  // ตัดเอาแค่คนที่มองเห็น + สร้างลูปต่อเนื่อง
  const visible = queue.slice(0, MAX_VISIBLE);
  
  // ถ้าไม่มีข้อมูล ให้หยุดรอ หรือแสดงข้อความว่างๆ (ดีกว่าโชว์ป้ายเปล่า)
  if (visible.length === 0) return null; 

  // Copy ตัวเองให้ป้ายไฟวิ่งวนได้ไม่สะดุด
  const items = [...visible, ...visible];

  // คำนวณความเร็วตามจำนวนคน (ยิ่งคนเยอะ ยิ่งต้องวิ่งนานขึ้น)
  const duration = Math.max(visible.length * 3, 10); 

  return (
    <div className="relative w-full overflow-hidden bg-gradient-to-r from-primary/5 via-secondary/5 to-primary/5 py-3 rounded-xl border border-border/50">
      <div className="pointer-events-none absolute left-0 top-0 z-10 h-full w-16 bg-gradient-to-r from-background to-transparent" />
      <div className="pointer-events-none absolute right-0 top-0 z-10 h-full w-16 bg-gradient-to-l from-background to-transparent" />

      <div className="absolute left-4 top-1/2 z-20 -translate-y-1/2 flex items-center gap-1.5 bg-background/90 backdrop-blur-sm px-2 py-1 rounded-full border border-border/50">
        <Heart className="h-3.5 w-3.5 text-primary fill-primary animate-pulse" />
        <span className="text-xs font-medium text-muted-foreground">{t("marquee.supporters")}</span>
      </div>

      <motion.div
        className="flex items-center gap-6 pl-32"
        animate={{
          x: [0, -200 * visible.length], // ปรับระยะเลื่อนให้สัมพันธ์กับความกว้างไอเทม
        }}
        transition={{
          x: {
            duration: duration,
            repeat: Infinity,
            ease: "linear",
          },
        }}
      >
        {items.map((donator, index) => (
          <div
            // ใช้ index ช่วยกัน key ซ้ำในจังหวะ copy ลูป
            key={`marquee-${donator.id}-${index}`} 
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
                {formatPrice(donator.amount)}
              </span>
            )}
          </div>
        ))}
      </motion.div>
    </div>
  );
}