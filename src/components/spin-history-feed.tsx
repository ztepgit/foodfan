"use client";

import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Clock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/src/components/ui/card";
import { Badge } from "@/src/components/ui/badge";
import { useI18n } from "@/src/i18n/context";
import type { SpinHistoryItem, FoodNation } from "@/src/types";
import { FOOD_NATIONS } from "@/src/data/restaurants";

// Simulated usernames for demo
const USERNAMES = [
  "FoodieKing", "HungryPanda", "TasteExplorer", "NomNomNinja", 
  "SpicyLover", "SushiMaster", "BurgerBoss", "PastaQueen",
  "CurryFan", "TacoTime", "PhoLover", "DimSumDude",
  "RamenRider", "PizzaPal", "WokStar", "GrillGuru"
];

const RESTAURANT_NAMES: Record<FoodNation, string[]> = {
  all: [],
  thai: ["Pad Thai Palace", "Bangkok Kitchen", "Thai Orchid"],
  japanese: ["Sakura Sushi", "Tokyo Ramen", "Zen Garden"],
  chinese: ["Dragon Palace", "Golden Wok", "Dim Sum House"],
  italian: ["La Bella Italia", "Pasta Paradise", "Trattoria Roma"],
  korean: ["Seoul Kitchen", "K-BBQ House", "Kimchi Corner"],
  indian: ["Taj Mahal", "Curry House", "Spice Route"],
  mexican: ["Casa Mexico", "Taco Fiesta", "El Mariachi"],
  american: ["The Grill House", "Burger Joint", "BBQ Pit"],
  french: ["Le Petit Bistro", "Cafe Paris", "Maison Rouge"],
  vietnamese: ["Pho 99", "Saigon Kitchen", "Banh Mi Shop"],
};

function generateRandomHistory(): SpinHistoryItem {
  const nations = Object.keys(RESTAURANT_NAMES).filter(n => n !== "all") as FoodNation[];
  const nation = nations[Math.floor(Math.random() * nations.length)];
  const restaurants = RESTAURANT_NAMES[nation];
  
  return {
    id: Math.random().toString(36).substring(7),
    userName: USERNAMES[Math.floor(Math.random() * USERNAMES.length)],
    restaurantName: restaurants[Math.floor(Math.random() * restaurants.length)],
    nation,
    timestamp: new Date(Date.now() - Math.random() * 300000), // Within last 5 mins
  };
}

// Generate initial history with deterministic seed
function generateInitialHistory(): SpinHistoryItem[] {
  const items: SpinHistoryItem[] = [];
  for (let i = 0; i < 5; i++) {
    const nations = Object.keys(RESTAURANT_NAMES).filter(n => n !== "all") as FoodNation[];
    const nation = nations[i % nations.length];
    const restaurants = RESTAURANT_NAMES[nation];
    items.push({
      id: `initial-${i}`,
      userName: USERNAMES[i],
      restaurantName: restaurants[i % restaurants.length],
      nation,
      timestamp: new Date(Date.now() - (i + 1) * 60000),
    });
  }
  return items;
}

function useTimeAgo() {
  const { t } = useI18n();
  
  return (date: Date): string => {
    const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
    if (seconds < 60) return t("spinHistory.justNow");
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}${t("spinHistory.minutesAgo")}`;
    return `${Math.floor(minutes / 60)}${t("spinHistory.hoursAgo")}`;
  };
}

interface SpinHistoryFeedProps {
  maxItems?: number;
}

export function SpinHistoryFeed({ maxItems = 5 }: SpinHistoryFeedProps) {
  const { t } = useI18n();
  const timeAgo = useTimeAgo();
  const [history, setHistory] = useState<SpinHistoryItem[]>([]);
  const [mounted, setMounted] = useState(false);

  // Initialize on mount to avoid hydration mismatch
  useEffect(() => {
    setHistory(generateInitialHistory());
    setMounted(true);
  }, []);

  // Add new random entries periodically
  useEffect(() => {
    if (!mounted) return;
    
    const interval = setInterval(() => {
      setHistory((prev) => {
        const newItem = generateRandomHistory();
        return [newItem, ...prev].slice(0, maxItems);
      });
    }, 8000 + Math.random() * 4000); // Random 8-12 second interval

    return () => clearInterval(interval);
  }, [mounted, maxItems]);

  if (!mounted) {
    return (
      <Card className="bg-card/80 backdrop-blur-sm border-border/50">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base font-semibold">
            <Sparkles className="h-4 w-4 text-secondary" />
            {t("spinHistory.title")}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {[1,2,3,4,5].map((i) => (
            <div key={i} className="h-12 bg-muted/50 rounded-lg animate-pulse" />
          ))}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-card/80 backdrop-blur-sm border-border/50">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base font-semibold">
          <Sparkles className="h-4 w-4 text-secondary" />
          {t("spinHistory.title")}
          <Badge variant="secondary" className="ml-auto text-xs">
            {t("spinHistory.live")}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <AnimatePresence mode="popLayout" initial={false}>
          {history.map((item) => (
            <motion.div
              key={item.id}
              layout
              initial={{ opacity: 0, y: -20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
              className="flex items-center gap-3 rounded-lg bg-muted/30 px-3 py-2"
            >
              {/* User avatar */}
              <div 
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                style={{ backgroundColor: FOOD_NATIONS.find(n => n.value === item.nation)?.color || "#888" }}
              >
                {item.userName.slice(0, 2).toUpperCase()}
              </div>
              
              {/* Content */}
              <div className="flex-1 min-w-0">
<p className="text-sm font-medium truncate">
                    <span className="text-foreground">{item.userName}</span>
                    <span className="text-muted-foreground"> {t("spinHistory.got")} </span>
                    <span className="text-primary font-semibold">{item.restaurantName}</span>
                  </p>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span>{FOOD_NATIONS.find(n => n.value === item.nation)?.flag}</span>
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {timeAgo(item.timestamp)}
                  </span>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </CardContent>
    </Card>
  );
}
