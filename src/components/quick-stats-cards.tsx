// src/components/quick-stats-cards.tsx
"use client";

import { motion } from "framer-motion";
import { UtensilsCrossed, Globe2, Coins } from "lucide-react"; 
import { useI18n } from "@/src/i18n/context";
import type { Menu } from "@/src/types";
import { FOOD_NATIONS } from "@/src/data/nations";
import { useCurrency } from "@/src/hooks/use-currency";
// สำคัญ: อย่าลืม import "flag-icons/css/flag-icons.min.css"; ไว้ที่ src/app/globals.css หรือ src/app/layout.tsx ด้วยนะครับ

interface QuickStatsCardsProps {
  menus: Menu[];
}

type StatCardData = {
  icon: any; 
  hasFlag?: boolean;
  label: string;
  value: string | number;
  subValue?: string; 
  color: string;
  bgColor: string;
};

const FLAG_MAP: Record<string, string> = {
  thai: "th",
  japanese: "jp",
  chinese: "cn",
  italian: "it",
  korean: "kr",
  indian: "in",
  mexican: "mx",
  american: "us",
  french: "fr",
  vietnamese: "vn",
};

export function QuickStatsCards({ menus }: QuickStatsCardsProps) {
  const { t, getCuisineName } = useI18n();
  const { formatPrice } = useCurrency();

  const totalMenus = menus.length;
  const uniqueCuisines = new Set(menus.map((m) => m.nation)).size;
  
  const cuisineCounts = menus.reduce((acc, m) => {
    acc[m.nation] = (acc[m.nation] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  
  const popularCuisine = Object.entries(cuisineCounts).sort((a, b) => b[1] - a[1])[0];
  const popularNation = FOOD_NATIONS.find((n) => n.value === popularCuisine?.[0]);
  
  // 🌟 3. ปรับสูตรคำนวณราคาเฉลี่ยใหม่ให้ดักจับ NaN จากตัวเลขที่หายไป
  const avgPrice = totalMenus > 0 
    ? Math.round(menus.reduce((sum, m) => {
        // เผื่อ fallback ไปหา key แบบเก่าเผื่อหลุดมา หรือบังคับเป็น 0 ถ้าเป็น undefined
        const min = Number(m.priceMin ?? (m as any).price_min ?? 0);
        const max = Number(m.priceMax ?? (m as any).price_max ?? 0);
        return sum + (min + max) / 2;
      }, 0) / totalMenus)
    : 0;

  const stats: StatCardData[] = [
    {
      icon: UtensilsCrossed,
      label: t("stats.menus"),
      value: totalMenus.toString(),
      color: "text-primary",
      bgColor: "bg-primary/10",
    },
    {
      icon: Globe2,
      label: t("stats.cuisines"),
      value: uniqueCuisines.toString(),
      color: "text-accent",
      bgColor: "bg-accent/10",
    },
    {
      icon: popularNation ? null : Globe2, 
      hasFlag: !!popularNation, 
      label: t("stats.trending"),
      value: popularNation ? getCuisineName(popularNation.value) : "-", 
      color: "text-secondary",
      bgColor: "bg-secondary/10",
    },
    {
      icon: Coins,
      label: t("stats.avgPrice"),
      // ป้องกันการเอาคำว่า NaN ไปโชว์ใน UI (ถ้ามีเหตุขัดข้องจะโชว์ 0 แทน)
      value: isNaN(avgPrice) ? formatPrice(0) : formatPrice(avgPrice), 
      color: "text-yellow-500",
      bgColor: "bg-yellow-500/10",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {stats.map((stat, index) => (
        <motion.div
          key={stat.label}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1, duration: 0.4 }}
          className="flex items-center gap-3 rounded-xl border border-border/50 bg-card/50 backdrop-blur-sm px-4 py-3 overflow-hidden"
        >
          <div className={`flex shrink-0 items-center justify-center h-8 w-8 rounded-lg ${stat.bgColor}`}>
            {stat.hasFlag && popularNation ? (
              <span
                className={`fi fi-${FLAG_MAP[popularNation.value]} w-5 h-4 rounded-sm shadow-sm opacity-90`}
              />
            ) : stat.icon ? (
              <stat.icon className={`h-4 w-4 ${stat.color}`} />
            ) : null}
          </div>

          <div className="flex flex-col min-w-0">
            <span className="text-xs text-muted-foreground whitespace-nowrap">{stat.label}</span>
            <div className="flex items-baseline gap-1">
              <span className="text-lg font-bold text-foreground truncate max-w-[80px] sm:max-w-[100px]">
                {stat.value}
              </span>
              {stat.subValue && (
                <span className="text-xs text-muted-foreground truncate max-w-[60px]">
                  {stat.subValue}
                </span>
              )}
            </div>
          </div>
        </motion.div>
      ))}
    </div>
  );
}