"use client";

import { motion } from "framer-motion";
import { UtensilsCrossed, Globe2, Flame, Star } from "lucide-react";
import { useI18n } from "@/src/i18n/context";
import type { Restaurant } from "@/src/types";
import { FOOD_NATIONS } from "@/src/data/restaurants";

interface QuickStatsCardsProps {
  restaurants: Restaurant[];
}

export function QuickStatsCards({ restaurants }: QuickStatsCardsProps) {
  const { t, getCuisineName } = useI18n();

  // Calculate stats
  const totalRestaurants = restaurants.length;
  const uniqueCuisines = new Set(restaurants.map((r) => r.nation)).size;
  
  // Find most popular cuisine (most restaurants)
  const cuisineCounts = restaurants.reduce((acc, r) => {
    acc[r.nation] = (acc[r.nation] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  
  const popularCuisine = Object.entries(cuisineCounts).sort((a, b) => b[1] - a[1])[0];
  const popularNation = FOOD_NATIONS.find((n) => n.value === popularCuisine?.[0]);
  
  // Calculate average rating
  const avgRating = (restaurants.reduce((sum, r) => sum + r.rating, 0) / totalRestaurants).toFixed(1);

  const stats = [
    {
      icon: UtensilsCrossed,
      label: t("stats.restaurants"),
      value: totalRestaurants.toString(),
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
      value: popularNation?.flag || "",
      subValue: popularNation ? getCuisineName(popularNation.value) : undefined,
      color: "text-secondary",
      bgColor: "bg-secondary/10",
    },
    {
      icon: Star,
      label: t("stats.avgRating"),
      value: avgRating,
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
