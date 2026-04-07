// src/components/quick-stats-cards.tsx
"use client";

import { motion } from "framer-motion";
import { UtensilsCrossed, Globe2, Flame, Coins } from "lucide-react"; 
import { useI18n } from "@/src/i18n/context";
import type { Menu } from "@/src/types";
import { FOOD_NATIONS } from "@/src/data/restaurants";
import { useCurrency } from "@/src/hooks/use-currency"; // 👈 1. นำเข้า useCurrency

interface QuickStatsCardsProps {
  menus: Menu[];
}

export function QuickStatsCards({ menus }: QuickStatsCardsProps) {
  const { t, getCuisineName } = useI18n();
  const { formatPrice } = useCurrency(); // 👈 2. เรียกใช้งาน Hook

  // 1. เปลี่ยนการนับจาก restaurants เป็น menus
  const totalMenus = menus.length;
  const uniqueCuisines = new Set(menus.map((m) => m.nation)).size;
  
  // 2. หาหมวดหมู่สัญชาติที่มีเมนูเยอะที่สุด
  const cuisineCounts = menus.reduce((acc, m) => {
    acc[m.nation] = (acc[m.nation] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  
  const popularCuisine = Object.entries(cuisineCounts).sort((a, b) => b[1] - a[1])[0];
  const popularNation = FOOD_NATIONS.find((n) => n.value === popularCuisine?.[0]);
  
  // 3. คำนวณราคาเฉลี่ย
  const avgPrice = totalMenus > 0 
    ? Math.round(menus.reduce((sum, m) => sum + (m.priceMin + m.priceMax) / 2, 0) / totalMenus)
    : 0;

  const stats = [
    {
      icon: UtensilsCrossed,
      label: "จำนวนเมนู", // หมายเหตุ: ถ้ามีคำแปลในระบบสามารถใช้ t("stats.menus") ได้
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
      icon: Flame,
      label: t("stats.trending"),
      value: popularNation?.flag || "🔥",
      subValue: popularNation ? getCuisineName(popularNation.value) : "หลากหลาย",
      color: "text-secondary",
      bgColor: "bg-secondary/10",
    },
    {
      icon: Coins,
      label: "ราคาเฉลี่ย", // หมายเหตุ: ถ้ามีคำแปลในระบบสามารถใช้ t("stats.avgPrice") ได้
      value: formatPrice(avgPrice), // 👈 3. ใช้ formatPrice ครอบตัวเลข จะแปลงค่าเงินและใส่ ฿ หรือ $ ให้เอง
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
          className="flex items-center gap-3 rounded-xl border border-border/50 bg-card/50 backdrop-blur-sm px-4 py-3"
        >
          <div className={`rounded-lg ${stat.bgColor} p-2`}>
            <stat.icon className={`h-4 w-4 ${stat.color}`} />
          </div>
          <div className="flex flex-col">
            <span className="text-xs text-muted-foreground">{stat.label}</span>
            <div className="flex items-baseline gap-1">
              <span className="text-lg font-bold text-foreground">{stat.value}</span>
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