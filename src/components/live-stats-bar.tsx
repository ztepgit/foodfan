// src/components/live-stats-bar.tsx
"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Eye, Zap, Users, TrendingUp } from "lucide-react";
import { getLiveStats } from "@/src/app/actions/stats";
import { useI18n } from "@/src/i18n/context";
import { useHeartbeat } from "@/src/hooks/useHeartbeat"; // 🌟 1. นำเข้า useHeartbeat

// 🌟 Format Helper (หลักล้านใช้ "M", นอกนั้นใช้ลูกน้ำ ห้ามใช้ "K")
const formatStat = (val: number) => {
  if (val >= 1_000_000) {
    return (val / 1_000_000).toFixed(1).replace(/\.0$/, "") + "M";
  }
  return new Intl.NumberFormat("en-US").format(val);
};

// 🌟 Visual Animation Only (ไม่แก้ State หลัก แค่ทำ Transition ให้นุ่มตาตอน Data เปลี่ยน)
function AnimatedNumber({ value, duration = 1000 }: { value: number; duration?: number }) {
  const [displayValue, setDisplayValue] = useState(value);

  useEffect(() => {
    let startTimestamp: number | null = null;
    let animationFrame: number;
    const startValue = displayValue;
    const endValue = value;

    if (startValue === endValue) return;

    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      
      const easeProgress = 1 - Math.pow(1 - progress, 3); // Easing ให้ค่อยๆ ช้าลงตอนจบ
      
      setDisplayValue(Math.floor(startValue + (endValue - startValue) * easeProgress));

      if (progress < 1) {
        animationFrame = requestAnimationFrame(step);
      } else {
        setDisplayValue(endValue);
      }
    };

    animationFrame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(animationFrame);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, duration]);

  return <span>{formatStat(displayValue)}</span>;
}

interface StatItemProps {
  icon: React.ReactNode;
  label: string;
  value: number;
  suffix?: string;
  pulse?: boolean;
}

function StatItem({ icon, label, value, suffix, pulse }: StatItemProps) {
  return (
    <div className="flex items-center gap-2">
      <div className={`text-primary ${pulse ? "animate-pulse" : ""}`}>
        {icon}
      </div>
      <div className="flex flex-col">
        <span className="text-xs text-muted-foreground leading-none mb-1">{label}</span>
        <span className="text-sm font-semibold text-foreground leading-tight">
          <AnimatedNumber value={value} />
          {suffix}
        </span>
      </div>
    </div>
  );
}

export function LiveStatsBar() {
  const { t } = useI18n();
  const { onlineCount } = useHeartbeat(); // 🌟 2. เรียกใช้งาน onlineCount

  // 🔥 Single Source of Truth ผ่าน TanStack Query (Polling)
  const { data: stats, isLoading } = useQuery({
    queryKey: ["live-stats"],
    queryFn: () => getLiveStats(),
    refetchInterval: 30000, //ของเดิม 10000
    staleTime: 25000, //ของเดิม 8000
    // 🌟 เอา initialData ออก เพื่อให้ isLoading เป็น true ชัวร์ๆ ตอนโหลดเว็บครั้งแรก
  });

  // 🌟 โชว์ Skeleton ทันทีถ้าระบบยังโหลดข้อมูลไม่เสร็จ หรือยังไม่มี stats
  if (isLoading || !stats) {
    return (
      <div className="h-[66px] w-full rounded-xl border border-border/50 bg-card/50 backdrop-blur-sm animate-pulse flex items-center px-4">
          <div className="flex w-full items-center justify-between">
            <div className="h-4 w-16 bg-muted rounded"></div>
            <div className="flex gap-6 md:gap-8">
              <div className="h-8 w-16 bg-muted rounded"></div>
              <div className="h-8 w-16 bg-muted rounded"></div>
              <div className="hidden sm:block h-8 w-16 bg-muted rounded"></div>
              <div className="h-8 w-16 bg-muted rounded"></div>
            </div>
          </div>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-xl border border-border/50 bg-card/50 backdrop-blur-sm shadow-sm transition-all">
      <div className="absolute inset-0 bg-gradient-to-r from-primary/5 via-secondary/5 to-accent/5 opacity-50" />
      
      <div className="relative flex items-center justify-between px-4 py-3">
        {/* จุดไฟ LIVE กระพริบ (ของเก่า) */}
        <div className="flex items-center gap-2">
          <div className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-green-500" />
          </div>
          <span className="text-xs font-medium text-green-600">{t("stats.live")}</span>
        </div>

        {/* แถบสถิติแนวนอน (ของเก่า) เชื่อมกับ Data ฐานข้อมูล (ของใหม่) */}
        <div className="flex items-center gap-6 md:gap-8">
          <StatItem
            icon={<Eye className="h-4 w-4" />}
            label={t("stats.totalVisits")}
            value={stats.totalVisits}
          />
          <StatItem
            icon={<Zap className="h-4 w-4" />}
            label={t("stats.totalSpins")}
            value={stats.totalSpins}
          />
          <div className="hidden sm:block">
            <StatItem
              icon={<TrendingUp className="h-4 w-4" />}
              label={t("stats.today")}
              value={stats.todaySpins}
              suffix={` ${t("stats.spins")}`}
            />
          </div>
          <StatItem
            icon={<Users className="h-4 w-4" />}
            label={t("stats.onlineNow")}
            value={onlineCount} // 🌟 3. เปลี่ยนจาก stats.activeUsers มาใช้ onlineCount แบบ Realtime แทน
            pulse
          />
        </div>
      </div>
    </div>
  );
}