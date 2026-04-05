"use client";

import { motion } from "framer-motion";
import { Lightbulb, ChevronRight } from "lucide-react";
import { useI18n } from "@/src/i18n/context";

const TIPS_EN = [
  {
    tip: "Pro tip: Try filtering by buffet for all-you-can-eat options!",
    sponsor: "BuffetKing",
    link: "Find buffets near you",
  },
  {
    tip: "Did you know? Thai food is the most popular choice on weekends.",
    sponsor: "ThaiFusion",
    link: "Explore Thai cuisine",
  },
  {
    tip: "Feeling adventurous? Spin with all filters off for a surprise!",
    sponsor: "FoodieAdventures",
    link: "Take the challenge",
  },
];

const TIPS_TH = [
  {
    tip: "เคล็ดลับ: ลองกรองเฉพาะบุฟเฟ่ต์เพื่อหาร้านกินไม่อั้น!",
    sponsor: "BuffetKing",
    link: "ค้นหาบุฟเฟ่ต์ใกล้คุณ",
  },
  {
    tip: "รู้หรือไม่? อาหารไทยเป็นตัวเลือกยอดนิยมในวันหยุดสุดสัปดาห์",
    sponsor: "ThaiFusion",
    link: "สำรวจอาหารไทย",
  },
  {
    tip: "รู้สึกอยากผจญภัย? หมุนโดยไม่ใช้ตัวกรองเพื่อความเซอร์ไพรส์!",
    sponsor: "FoodieAdventures",
    link: "รับความท้าทาย",
  },
];

export function SponsoredTip() {
  const { language, t } = useI18n();
  const TIPS = language === "th" ? TIPS_TH : TIPS_EN;
  const tipIndex = Math.floor(Date.now() / 90000) % TIPS.length;
  const currentTip = TIPS[tipIndex];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 0.5 }}
      className="relative"
    >
      <div className="flex items-start gap-3 p-3 rounded-lg bg-secondary/10 border border-secondary/20">
        {/* Icon */}
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary/20">
          <Lightbulb className="h-4 w-4 text-secondary-foreground" />
        </div>
        
        {/* Content */}
        <div className="flex-1 min-w-0">
          <p className="text-sm text-foreground leading-relaxed">
            {currentTip.tip}
          </p>
          
          <a 
            href="#"
            className="inline-flex items-center gap-1 mt-1.5 text-xs font-medium text-secondary-foreground hover:underline"
            onClick={(e) => e.preventDefault()}
          >
            {currentTip.link}
            <ChevronRight className="h-3 w-3" />
          </a>
          
          {/* Sponsor label */}
          <div className="mt-2 pt-2 border-t border-secondary/20">
            <span className="text-[9px] uppercase tracking-wider text-muted-foreground/60">
              {t("ad.sponsored")} - {currentTip.sponsor}
            </span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
