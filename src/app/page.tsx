// src/app/page.tsx
"use client";

import { useState, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Header } from "@/src/components/header";
import { FilterPanel } from "@/src/components/filter-panel";
import { MagicWheel } from "@/src/components/magic-wheel";
import { ResultBanner } from "@/src/components/result-banner";
import { DonatorMarquee } from "@/src/components/donator-marquee";
import { TopSpendersPodium } from "@/src/components/top-spenders-podium";
import { LiveStatsBar } from "@/src/components/live-stats-bar";
import { SpinHistoryFeed } from "@/src/components/spin-history-feed";
import { QuickStatsCards } from "@/src/components/quick-stats-cards";
import { FunFactToast } from "@/src/components/fun-fact-toast";
import { NativeAdCard } from "@/src/components/ads/native-ad-card";
import { BannerAd } from "@/src/components/ads/banner-ad";
import { StickyFooterAd } from "@/src/components/ads/sticky-footer-ad";
import { SponsoredTip } from "@/src/components/ads/sponsored-tip";
// ❌ นำ DONATORS ที่เป็น Mock ออกไป
// import { DONATORS, getTopSpenders } from "@/src/data/donators"; 
import { useI18n } from "@/src/i18n/context";
import { useToast } from "@/hooks/use-toast";
import { useMenuStore } from "@/src/store/useMenuStore";
import { useMenuData } from "@/src/hooks/useMenuData";
import { Button } from "@/src/components/ui/button";
import { Heart, Loader2 } from "lucide-react";
import { useAuth } from "@/src/providers/auth-provider";

// 🌟 นำเข้า Store ที่เก็บข้อมูลจริงจาก Database
import { useDonationQueue } from "@/src/store/donation-queue";
import type { Donator } from "@/src/types";

export default function HomePage() {
  const { t } = useI18n();
  const { toast } = useToast();
  const router = useRouter();

  useMenuData();

  const menus = useMenuStore((state) => state.menus);
  const filters = useMenuStore((state) => state.filters);
  const setFilters = useMenuStore((state) => state.setFilters);
  const spin = useMenuStore((state) => state.spin);
  const resultMenu = useMenuStore((state) => state.resultMenu);

  const [isSpinning, setIsSpinning] = useState(false);
  const [showResult, setShowResult] = useState(false);

  const { user, isLoading: isAuthLoading } = useAuth();
  const [isNavigating, setIsNavigating] = useState(false);

  // 🌟 1. ดึงข้อมูล Donator จริงจาก Zustand Store
  const realDonators = useDonationQueue((state) => state.queue);

  // 🌟 2. คำนวณหายอดรวมรายบุคคล และจัดอันดับ Top 3 สำหรับ Podium
  const topThreeSpenders = useMemo(() => {
    // Group By userId
    const grouped = realDonators.reduce((acc: Record<string, any>, donator: any) => {
      // ใช้ userId หรือ name เป็น Key (อิงตามข้อมูลที่มี)
      const keyId = donator.userId || donator.name;
      
      if (!acc[keyId]) {
        acc[keyId] = {
          id: keyId, // ใช้แสดงผลใน loop key
          userId: keyId,
          name: donator.name,
          amount: 0,
          avatarUrl: donator.avatarUrl,
        };
      }
      
      // บวกยอดรวม
      acc[keyId].amount += Number(donator.amount || 0);
      
      // อัปเดตรูปภาพให้เป็นอันล่าสุด
      if (donator.avatarUrl) {
        acc[keyId].avatarUrl = donator.avatarUrl;
        acc[keyId].name = donator.name;
      }
      
      return acc;
    }, {});

    // แปลงกลับเป็น Array, เรียงจากมากไปน้อย, และตัดเอาแค่ 3 อันดับแรก
    return Object.values(grouped)
      .sort((a: any, b: any) => b.amount - a.amount)
      .slice(0, 3) as Donator[];
  }, [realDonators]);


  const filteredMenus = useMemo(() => {
    return menus.filter((m) => {
      if (filters.nation !== 'all' && m.nation !== filters.nation) return false;
      if (filters.buffet === 'buffet' && !m.isBuffet) return false;
      if (filters.buffet === 'non-buffet' && m.isBuffet) return false;
      if (filters.spicy === 'spicy' && !m.isSpicy) return false;
      if (filters.spicy === 'not_spicy' && m.isSpicy) return false;
      if (filters.speed === 'fast' && !m.isFast) return false;
      if (filters.speed === 'slow' && m.isFast) return false;
      if (filters.type === 'single_dish' && !m.isSingleDish) return false;
      if (filters.type === 'shared' && m.isSingleDish) return false;
      if (m.priceMax < filters.priceRange.min || m.priceMin > filters.priceRange.max) return false;
      return true;
    });
  }, [menus, filters]);

  const handleSpinStart = useCallback(() => {
    spin();

    const currentResult = useMenuStore.getState().resultMenu;

    if (!currentResult) {
      toast({
        title: t("error.noMatchTitle"),
        description: t("error.noMatchDescription"),
        variant: "destructive",
      });
      return;
    }

    setIsSpinning(true);
    setShowResult(false);
  }, [spin, toast, t]);

  const handleResult = useCallback(() => {
    setIsSpinning(false);
    setShowResult(true);
  }, []);

  const handleCloseResult = useCallback(() => {
    setShowResult(false);
  }, []);

  const handleDonateClick = () => {
    // ถ้าระบบยังเช็ค Auth ไม่เสร็จ ให้หยุดรอก่อน (ป้องกันการตัดสินใจพลาด)
    if (isAuthLoading) return;
    
    setIsNavigating(true); // ป้องกันผู้ใช้กดปุ่มซ้ำรัวๆ

    // 🌟 ให้ Middleware เป็นคนตัดสินใจทุกอย่าง เราแค่ดันไปหน้าเป้าหมาย
    if (!user) {
      router.push('/login?next=/donate');
    } else {
      router.push('/donate');
    }
  };

  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto max-w-6xl px-4 pb-12">
        {/* 🌟 3. โยนข้อมูลจริงเข้า Header (ซึ่งจะส่งไปที่ Hall of Fame ต่อ) */}
        <Header donators={realDonators} />

        <div className="mb-4"><LiveStatsBar /></div>
        <div className="mb-4"><DonatorMarquee /></div>

        <div className="mb-6"><QuickStatsCards menus={menus} /></div>
        <div className="mb-6"><BannerAd position="middle" /></div>

        <div className="flex flex-col items-start gap-8 lg:flex-row">
          <aside className="w-full lg:w-72 lg:sticky lg:top-6 shrink-0 space-y-6">
            <FilterPanel
              filters={filters}
              onFiltersChange={setFilters}
              matchCount={filteredMenus.length}
            />

            <Button
              onClick={handleDonateClick}
              disabled={isAuthLoading || isNavigating} // 🌟 ล็อกปุ่มตอนโหลด Auth หรือตอนกำลังเปลี่ยนหน้า
              className="w-full h-14 bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white font-bold text-lg shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2 rounded-xl disabled:opacity-70"
            >
              {isAuthLoading || isNavigating ? (
                <Loader2 className="w-5 h-5 animate-spin" /> // 🌟 โชว์วงล้อหมุนตอนกำลังคิด
              ) : (
                <Heart className="w-5 h-5 fill-white animate-pulse" />
              )}
              {isAuthLoading ? "กำลังเช็คสถานะ..." : isNavigating ? "กำลังพาท่านไป..." : "โดเนทขึ้นจอ!"}
            </Button>

            {/* 🌟 4. โยน Top 3 ของจริงเข้า Podium */}
            <TopSpendersPodium topThree={topThreeSpenders} />
            <SpinHistoryFeed maxItems={5} />
            <NativeAdCard variant="sidebar" />
            <SponsoredTip />
          </aside>

          <section className="w-full flex flex-1 flex-col items-center justify-center py-4 lg:py-10 lg:sticky lg:top-6 lg:self-start">
            <MagicWheel
              disabled={filteredMenus.length === 0}
              targetMenu={resultMenu}
              onSpinComplete={handleResult}
              isSpinning={isSpinning}
              onSpinStart={handleSpinStart}
            />

            <p className="mt-6 text-center text-sm font-semibold text-primary max-w-xs leading-relaxed animate-pulse">
            </p>
          </section>
        </div>
      </div>

      <ResultBanner
        menu={resultMenu}
        visible={showResult}
        onClose={handleCloseResult}
      />

      <FunFactToast />
      <StickyFooterAd />
    </main>
  );
}