// src/components/spin-history-feed.tsx
"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Clock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/src/components/ui/card";
import { Badge } from "@/src/components/ui/badge";
import { useI18n } from "@/src/i18n/context";
import type { SpinHistoryItem, FoodNation } from "@/src/types";
import { FOOD_NATIONS } from "@/src/data/nations";

// Mapping ธง SVG แบบเดียวกับ QuickStatsCards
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

const USERNAMES = [
  "FoodieKing", "HungryPanda", "TasteExplorer", "NomNomNinja", 
  "SpicyLover", "SushiMaster", "BurgerBoss", "PastaQueen",
  "CurryFan", "TacoTime", "PhoLover", "DimSumDude",
  "RamenRider", "PizzaPal", "WokStar", "GrillGuru"
];

// เปลี่ยน Mock Data จากรายชื่อร้านเป็นรายชื่อเมนู
const MENU_NAMES: Record<FoodNation, string[]> = {
  all: [],
  thai: ["ผัดกะเพรา", "ส้มตำ", "ต้มยำกุ้ง"],
  japanese: ["ซูชิเซ็ต", "ราเมง", "ทาโกะยากิ"],
  chinese: ["ติ่มซำ", "เป็ดย่าง", "หม่าล่า"],
  italian: ["พิซซ่าเตาถ่าน", "พาสต้าคาโบนาร่า", "ลาซานญ่า"],
  korean: ["หมูย่างเกาหลี", "ต๊อกบกกี", "ข้าวยำบิบิมบับ"],
  indian: ["แกงกะหรี่ไก่", "โรตี", "ไก่ทันดูรี"],
  mexican: ["ทาโก้เนื้อ", "เบอร์ริโต้", "นาโช่"],
  american: ["เบอร์เกอร์", "สเต็กเนื้อ", "ซี่โครงบาร์บีคิว"],
  french: ["สเต็กเนื้อ", "ซุปหัวหอม", "ครัวซองต์"],
  vietnamese: ["เฝอเนื้อ", "ปอเปี๊ยะสด", "บั๋นหมี่"],
};

function generateRandomHistory(): SpinHistoryItem {
  const nations = Object.keys(MENU_NAMES).filter(n => n !== "all") as FoodNation[];
  const nation = nations[Math.floor(Math.random() * nations.length)];
  const menus = MENU_NAMES[nation];
  
  return {
    id: Math.random().toString(36).substring(7),
    userName: USERNAMES[Math.floor(Math.random() * USERNAMES.length)],
    menuName: menus[Math.floor(Math.random() * menus.length)], // 👈 เปลี่ยนเป็น menuName
    nation,
    timestamp: new Date(Date.now() - Math.random() * 300000), 
  };
}

function generateInitialHistory(): SpinHistoryItem[] {
  const items: SpinHistoryItem[] = [];
  for (let i = 0; i < 5; i++) {
    const nations = Object.keys(MENU_NAMES).filter(n => n !== "all") as FoodNation[];
    const nation = nations[i % nations.length];
    const menus = MENU_NAMES[nation];
    items.push({
      id: `initial-${i}`,
      userName: USERNAMES[i],
      menuName: menus[i % menus.length], // 👈 เปลี่ยนเป็น menuName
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
    if (minutes < 60) return `${minutes} ${t("spinHistory.minutesAgo")}`;
    return `${Math.floor(minutes / 60)} ${t("spinHistory.hoursAgo")}`;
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

  useEffect(() => {
    setHistory(generateInitialHistory());
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    
    const interval = setInterval(() => {
      setHistory((prev) => {
        const newItem = generateRandomHistory();
        return [newItem, ...prev].slice(0, maxItems);
      });
    }, 8000 + Math.random() * 4000);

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
                  {/* 👈 เปลี่ยนการอ้างอิงเป็น menuName */}
                  <span className="text-primary font-semibold">{item.menuName}</span> 
                </p>
                <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                  {/* 👈 แสดงรูปธงด้วย flag-icons แทน emoji */}
                  {FLAG_MAP[item.nation] && (
                    <span className={`fi fi-${FLAG_MAP[item.nation]} text-sm rounded-[2px] opacity-80`} />
                  )}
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