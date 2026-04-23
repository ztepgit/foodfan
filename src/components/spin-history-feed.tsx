// src/components/spin-history-feed.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Clock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/src/components/ui/card";
import { Badge } from "@/src/components/ui/badge";
import { useI18n } from "@/src/i18n/context";
import { FOOD_NATIONS } from "@/src/data/nations";
import { useAuth } from "@/src/providers/auth-provider";

export interface SpinHistoryItem {
  id: string;
  menuName: string;
  nation: string;
  timestamp: string; // ISO string
}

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

// Hook แปลงเวลาให้เป็นแบบ Relative (X นาทีที่แล้ว) รับค่าเป็น ISO String
function useTimeAgo() {
  const { t } = useI18n();
  
  return (dateString: string): string => {
    const date = new Date(dateString);
    // ป้องกัน Invalid Date
    if (isNaN(date.getTime())) return t("spinHistory.justNow");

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
  const { supabase } = useAuth();
  
  const [history, setHistory] = useState<SpinHistoryItem[]>([]);
  const [mounted, setMounted] = useState(false);

  // 1. FETCH LOGIC (ดึงจาก DB พร้อม JOIN ตาราง Menu)
  const fetchLatestSpins = useCallback(async () => {
    const { data, error } = await supabase
      .from("spin_logs")
      .select(`
        id,
        created_at,
        menus (
          name,
          nation
        )
      `)
      .order("created_at", { ascending: false })
      .limit(maxItems);

    if (error) {
      console.error("Failed to fetch spin history:", error);
      return;
    }

    if (data) {
      const formatted: SpinHistoryItem[] = data.map((row: any) => ({
        id: row.id,
        menuName: row.menus?.name || "Secret Menu",
        nation: row.menus?.nation || "all",
        timestamp: row.created_at,
      }));
      setHistory(formatted);
    }
  }, [supabase, maxItems]);

  // 2. INITIAL FETCH
  useEffect(() => {
    fetchLatestSpins().then(() => setMounted(true));
  }, [fetchLatestSpins]);

  // 3. REALTIME SUBSCRIPTION
  useEffect(() => {
    if (!mounted) return;

    const channel = supabase
      .channel("public:spin_logs")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "spin_logs" },
        () => {
          // รีเฟรชข้อมูลใหม่ทั้งหมดทันที เพื่อให้เรียงลำดับถูกและได้ Join Data (Single Source of Truth)
          fetchLatestSpins();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, mounted, fetchLatestSpins]);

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
          {history.length === 0 ? (
            <div className="py-6 text-center text-sm text-muted-foreground">
              ยังไม่มีประวัติการสุ่ม
            </div>
          ) : (
            history.map((item) => (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, y: -20, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.3, ease: "easeOut" }}
                className="flex items-center gap-3 rounded-lg bg-muted/30 px-3 py-2 border border-border/20"
              >
                {/* ใช้อักษร 2 ตัวแรกจาก ID เป็นเสมือนตัวแทน User ลึกลับที่สุ่ม */}
                <div 
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white shadow-sm"
                  style={{ backgroundColor: FOOD_NATIONS.find(n => n.value === item.nation)?.color || "#888" }}
                >
                  {item.id.slice(0, 2).toUpperCase()}
                </div>
                
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">
                    <span className="text-foreground">ผู้ใช้#{item.id.slice(0, 4)}</span>
                    <span className="text-muted-foreground"> {t("spinHistory.got")} </span>
                    <span className="text-primary font-semibold">{item.menuName}</span> 
                  </p>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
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
            ))
          )}
        </AnimatePresence>
      </CardContent>
    </Card>
  );
}