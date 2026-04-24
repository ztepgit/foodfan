"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Clock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/src/components/ui/card";
import { Badge } from "@/src/components/ui/badge";
import { useI18n } from "@/src/i18n/context";
import { FOOD_NATIONS } from "@/src/data/nations";
import { useQuery } from "@tanstack/react-query";
import { fetchSpinHistory } from "@/src/services/spin-history";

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

// Hook แปลงเวลา
function useTimeAgo() {
  const { t } = useI18n();

  return (dateString: string): string => {
    // 🔥 แก้ปัญหา 7 ชั่วโมง: ตรวจสอบและบังคับให้ Date ตีความว่าเป็น UTC
    // ปกติ dateString จาก DB ถ้าลงท้ายด้วย 'Z' คือ UTC อยู่แล้ว แต่กันเหนียว
    const date = new Date(dateString.endsWith('Z') ? dateString : `${dateString}Z`);

    if (isNaN(date.getTime())) return t("spinHistory.justNow");

    const now = new Date();
    const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    // 🔥 เผื่อกรณีเวลาติดลบ (เช่น Clock บนเครื่อง Client เดินเร็วกว่า Server นิดหน่อย)
    if (seconds <= 0 || seconds < 60) return t("spinHistory.justNow");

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

  // 🔥 HYBRID POLLING CORE (No Websocket)
  const { data: history = [], isLoading } = useQuery({
    queryKey: ["spin-history"],
    queryFn: () => fetchSpinHistory(maxItems),
    refetchInterval: 5000, // Background poll every 5s
    staleTime: 4000,
    refetchOnWindowFocus: true,
  });

  if (isLoading && history.length === 0) {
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