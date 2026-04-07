// src/components/quick-stats-cards.tsx
"use client";

import { motion } from "framer-motion";
import { UtensilsCrossed, Globe2, Coins } from "lucide-react"; 
import { useI18n } from "@/src/i18n/context";
import type { Menu } from "@/src/types";
import { FOOD_NATIONS } from "@/src/data/restaurants";
import { useCurrency } from "@/src/hooks/use-currency"; 

interface QuickStatsCardsProps {
  menus: Menu[];
}

// 🌟 1. สร้าง Type สำหรับแต่ละ Stat Card
type StatCardData = {
  icon: any; // รับ component ของ lucide-react (หรือ null)
  flag?: string; // Optional: มีธงหรือไม่
  label: string;
  value: string | number;
  subValue?: string; // Optional: มีข้อความรองหรือไม่
  color: string;
  bgColor: string;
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
  
  const avgPrice = totalMenus > 0 
    ? Math.round(menus.reduce((sum, m) => sum + (m.priceMin + m.priceMax) / 2, 0) / totalMenus)
    : 0;

  // 🌟 2. กำหนด Type ให้กับ Array stats
  const stats: StatCardData[] = [
    {
      icon: UtensilsCrossed,
      label: "จำนวนเมนู",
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
      flag: popularNation?.flag, 
      label: t("stats.trending"),
      value: popularNation ? getCuisineName(popularNation.value) : "-", 
      color: "text-secondary",
      bgColor: "bg-secondary/10",
    },
    {
      icon: Coins,
      label: "ราคาเฉลี่ย",
      value: formatPrice(avgPrice), 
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
          {/* จัดการ Icon หรือ Flag */}
          <div className={`flex shrink-0 items-center justify-center h-8 w-8 rounded-lg ${stat.bgColor}`}>
            {stat.flag ? (
              // โชว์แค่ Emoji ธงชาติ
              <span className="text-lg leading-none" dangerouslySetInnerHTML={{__html: stat.flag.toString().replace(/<[^>]*>?/gm, '')}} />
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