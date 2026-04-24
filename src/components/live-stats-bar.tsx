"use client";

import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Eye, Zap, Users, TrendingUp } from "lucide-react";
import { useI18n } from "@/src/i18n/context";

// ฟังก์ชันดึงข้อมูลจาก API Route
async function fetchStats() {
  const res = await fetch("/api/stats");
  if (!res.ok) throw new Error("Failed to fetch stats");
  return res.json();
}

// 🌟 AnimatedNumber เดิม (ปรับให้รองรับการเลื่อนตัวเลขเวลาข้อมูลอัปเดต)
function AnimatedNumber({ value, duration = 1000 }: { value: number; duration?: number }) {
  const [displayValue, setDisplayValue] = useState(value);

  useEffect(() => {
    let startTime: number;
    let animationFrame: number;
    const startValue = displayValue;
    const targetValue = value;

    if (startValue === targetValue) return;

    const animate = (currentTime: number) => {
      if (!startTime) startTime = currentTime;
      const progress = Math.min((currentTime - startTime) / duration, 1);
      
      const easeOut = 1 - Math.pow(1 - progress, 3);
      const currentVal = startValue + (targetValue - startValue) * easeOut;
      
      setDisplayValue(Math.floor(currentVal));

      if (progress < 1) {
        animationFrame = requestAnimationFrame(animate);
      }
    };

    animationFrame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationFrame);
  }, [value, duration]);

  return <span>{displayValue.toLocaleString()}</span>;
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

  // 🔥 HYBRID: ดึงของจริงทุกๆ 10 วินาที
  const { data, isLoading } = useQuery({
    queryKey: ["live-stats"],
    queryFn: fetchStats,
    refetchInterval: 10000, 
    staleTime: 8000,
  });

  // State สำหรับแสดงผล (ผสมผสานระหว่างของจริง กับ Micro-increment)
  const [display, setDisplay] = useState({
    totalVisits: 124892, // ค่าตั้งต้นกัน Layout สะดุ้ง
    totalSpins: 89431,
    todaySpins: 1284,
    activeUsers: 47,
  });

  // 🔥 HYBRID FAKE SMOOTH ANIMATION
  useEffect(() => {
    if (data) {
      // เมื่อดึงข้อมูลจริงสำเร็จ ให้ Sync เป็นเลขจริงทันที
      setDisplay(data); 
    }

    // แอบบวกตัวเลขหลอกๆ ทุกๆ 3 วินาที เพื่อให้ดูลื่นไหลเหมือน Realtime
    const interval = setInterval(() => {
      setDisplay((prev) => ({
        totalVisits: prev.totalVisits + Math.floor(Math.random() * 3),
        totalSpins: prev.totalSpins + Math.floor(Math.random() * 2),
        todaySpins: prev.todaySpins + Math.floor(Math.random() * 2),
        activeUsers: Math.max(1, prev.activeUsers + Math.floor(Math.random() * 3) - 1),
      }));
    }, 3000); 

    return () => clearInterval(interval);
  }, [data]);

  // แสดง Skeleton ตอนโหลดครั้งแรกสุด
  if (isLoading && !data) {
    return (
      <div className="h-[66px] rounded-xl border border-border/50 bg-card/50 backdrop-blur-sm animate-pulse" />
    );
  }

  return (
    <div className="relative overflow-hidden rounded-xl border border-border/50 bg-card/50 backdrop-blur-sm shadow-sm transition-all">
      <div className="absolute inset-0 bg-gradient-to-r from-primary/5 via-secondary/5 to-accent/5 opacity-50" />
      
      <div className="relative flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-green-500" />
          </div>
          <span className="text-xs font-medium text-green-600">{t("stats.live")}</span>
        </div>

        <div className="flex items-center gap-6 md:gap-8">
          <StatItem
            icon={<Eye className="h-4 w-4" />}
            label={t("stats.totalVisits")}
            value={display.totalVisits}
          />
          <StatItem
            icon={<Zap className="h-4 w-4" />}
            label={t("stats.totalSpins")}
            value={display.totalSpins}
          />
          <div className="hidden sm:block">
            <StatItem
              icon={<TrendingUp className="h-4 w-4" />}
              label={t("stats.today")}
              value={display.todaySpins}
              suffix={` ${t("stats.spins")}`}
            />
          </div>
          <StatItem
            icon={<Users className="h-4 w-4" />}
            label={t("stats.onlineNow")}
            value={display.activeUsers}
            pulse
          />
        </div>
      </div>
    </div>
  );
}