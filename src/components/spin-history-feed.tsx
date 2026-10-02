//src/components/spin-history-feed.tsx 
"use client";

import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Clock, User } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/src/components/ui/card";
import { Badge } from "@/src/components/ui/badge";
import { useI18n } from "@/src/i18n/context";
import { FOOD_NATIONS } from "@/src/data/nations";
import { useQuery } from "@tanstack/react-query";
import { fetchSpinHistory } from "@/src/services/spin-history";
import type { SpinHistoryItem } from "@/src/types";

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

// 🔥 delay render 3 วิ
const DISPLAY_DELAY = 3000;

function useTimeAgo() {
  const { t } = useI18n();
  
  return useCallback((dateString: string | Date): string => {
    let date: Date;

    if (typeof dateString === 'string') {
      // 🌟 ท่าไม้ตายแก้ Timezone บังคับเป็น UTC (Z) เพื่อให้ Browser คำนวณเวลาท้องถิ่นให้ถูกต้อง
      let cleanStr = dateString;
      if (cleanStr.includes('+')) cleanStr = cleanStr.split('+')[0];
      if (cleanStr.includes('-') && cleanStr.split('-').length > 3) cleanStr = cleanStr.substring(0, cleanStr.lastIndexOf('-'));
      
      const finalStr = cleanStr.endsWith('Z') ? cleanStr : `${cleanStr}Z`;
      date = new Date(finalStr);
    } else {
      date = dateString;
    }
    
    if (isNaN(date.getTime())) return t("spinHistory.justNow");

    const now = new Date();
    const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    
    if (seconds <= 0 || seconds < 60) return t("spinHistory.justNow");
    
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes} ${t("spinHistory.minutesAgo")}`;
    
    return `${Math.floor(minutes / 60)} ${t("spinHistory.hoursAgo")}`;
  }, [t]);
}

interface SpinHistoryFeedProps {
  maxItems?: number;
}

export function SpinHistoryFeed({ maxItems = 5 }: SpinHistoryFeedProps) {
  const { t } = useI18n();
  const timeAgo = useTimeAgo();

  // 🔥 force re-render ทุก 1 วิ เพื่อให้ delay ทำงานและอัปเดตเวลาแบบ Realtime
  const [, forceTick] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      forceTick((v) => v + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const { data: history = [], isLoading } = useQuery({
    queryKey: ["spin-history"],
    queryFn: () => fetchSpinHistory(maxItems),
    refetchInterval: 5000,
    staleTime: 4000,
    refetchOnWindowFocus: true,
  });

  // 🔥 filter เฉพาะ item ที่เกิน 8 วิ
  const now = Date.now();

  const filteredHistory = history.filter((item) => {
    // ใช้เทคนิคเดียวกับการจัด Format เพื่อหา Timestamp ที่แม่นยำ
    let cleanStr = String(item.timestamp);
    if (cleanStr.includes('+')) cleanStr = cleanStr.split('+')[0];
    if (cleanStr.includes('-') && cleanStr.split('-').length > 3) cleanStr = cleanStr.substring(0, cleanStr.lastIndexOf('-'));
    const finalStr = cleanStr.endsWith('Z') ? cleanStr : `${cleanStr}Z`;
    
    const ts = new Date(finalStr).getTime();
    return now - ts >= DISPLAY_DELAY;
  });

  if (isLoading && filteredHistory.length === 0) {
    return (
      <Card className="bg-card/80 backdrop-blur-sm border-border/50">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base font-semibold">
            <Sparkles className="h-4 w-4 text-secondary" />
            {t("spinHistory.title")}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {Array.from({ length: maxItems }).map((_, i) => (
            <div key={i} className="h-12 bg-muted/50 rounded-lg animate-pulse" />
          ))}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-card/80 backdrop-blur-sm border-border/50 overflow-hidden">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base font-semibold">
          <Sparkles className="h-4 w-4 text-secondary" />
          {t("spinHistory.title")}
          <Badge variant="secondary" className="ml-auto text-xs animate-pulse">
            {t("spinHistory.live")}
          </Badge>
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-2">
        <AnimatePresence mode="popLayout" initial={false}>
          {filteredHistory.length === 0 ? (
            <div className="py-6 text-center text-sm text-muted-foreground">
              {t("spinHistory.noHistory")} {/* 🌟 แทนที่ภาษาไทย */}
            </div>
          ) : (
            filteredHistory.map((item: SpinHistoryItem) => (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, y: -20, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.3, ease: "easeOut" }}
                className="flex items-center gap-3 rounded-lg bg-muted/30 px-3 py-2 border border-border/20"
              >
                <div 
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white shadow-sm overflow-hidden bg-muted"
                  style={!item.avatarUrl ? { backgroundColor: FOOD_NATIONS.find(n => n.value === item.nation)?.color || "#888" } : {}}
                >
                  {item.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.avatarUrl} alt={item.userName || "User"} className="h-full w-full object-cover" />
                  ) : (
                    item.userName ? item.userName.slice(0, 1).toUpperCase() : <User className="h-4 w-4" />
                  )}
                </div>
                
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate flex items-center gap-1.5">
                    <span className="text-foreground max-w-[100px] truncate">{item.userName || t("spinHistory.anonymous")}</span> {/* 🌟 แทนที่ภาษาไทย */}
                    <span className="text-muted-foreground shrink-0"> {t("spinHistory.got")} </span>
                    <span className="text-primary font-semibold truncate">{item.menuName}</span> 
                  </p>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                    {FLAG_MAP[item.nation] && (
                      <span className={`fi fi-${FLAG_MAP[item.nation]} text-sm rounded-[2px] opacity-80`} />
                    )}
                    <span className="flex items-center gap-1" suppressHydrationWarning>
                      <Clock className="h-3 w-3" />
                      {timeAgo(item.timestamp)}
                    </span>
                  </div>
                </div>
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </CardContent>
    </Card>
  );
}