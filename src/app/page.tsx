// src/app/page.tsx
"use client";

import { useState, useCallback, useEffect, useRef, useMemo } from "react";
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
import { useI18n } from "@/src/i18n/context";
import { useToast } from "@/hooks/use-toast";
import { useMenuStore } from "@/src/store/useMenuStore";
import { useMenuData } from "@/src/hooks/useMenuData";
import { Button } from "@/src/components/ui/button";
import { Heart, Loader2 } from "lucide-react";
import { useAuth } from "@/src/providers/auth-provider";
import { useLeaderboardStore } from "@/src/store/donation-queue";
import { useQueryClient } from "@tanstack/react-query";
import { logSpin } from "@/src/app/actions/spin";
import { incrementVisit } from "@/src/app/actions/stats";
import { useDonationsHybrid } from "@/src/hooks/use-donations-realtime"; // 🌟 เพิ่ม import นี้

export default function HomePage() {
  const { t } = useI18n();
  const { toast } = useToast();
  const router = useRouter();
  const queryClient = useQueryClient(); // 🌟 สำหรับ Optimistic Update

  useMenuData();
  useDonationsHybrid(); // 🌟 1. เรียกใช้ Hook นี้เพื่อดึงข้อมูลโดเนทและเปิดระบบ Realtime

  const menus = useMenuStore((state) => state.menus);
  const filters = useMenuStore((state) => state.filters);
  const setFilters = useMenuStore((state) => state.setFilters);
  const spin = useMenuStore((state) => state.spin);
  const resultMenu = useMenuStore((state) => state.resultMenu);

  const [isSpinning, setIsSpinning] = useState(false);
  const [showResult, setShowResult] = useState(false);

  // 🌟 สร้าง Ref และ State สำหรับ spinId คอยนับรอบ (แก้ปัญหาวงล้อสะบัด)
  const spinIdRef = useRef(0);
  const [currentSpinId, setCurrentSpinId] = useState(0);

  const { user, isLoading: isAuthLoading } = useAuth();
  const [isNavigating, setIsNavigating] = useState(false);

  // 🌟 1. ดึงจาก Store กลางที่เป็น Single Source of Truth
  const leaderboard = useLeaderboardStore((state) => state.leaderboard);
  const topThreeSpenders = leaderboard.slice(0, 3); // สะอาดสุดๆ ไม่ต้องมี useMemo คำนวณเองอีก

  // 💡 Filter Logic ใช้ useMemo เพื่อป้องกันการคำนวณใหม่โดยไม่จำเป็นเมื่อ state อื่นเปลี่ยน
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
      
      // 🌟 ใหม่: กรองของว่าง (Snack) โดยเช็คจาก Category
      if (filters.snack === 'snack' && m.category !== 'ของว่าง') return false;
      if (filters.snack === 'main' && m.category === 'ของว่าง') return false;

      // 🌟 ใหม่: กรองของหวาน (Dessert) โดยเช็คจาก Category
      if (filters.dessert === 'dessert' && m.category !== 'ของหวาน') return false;
      if (filters.dessert === 'savory' && m.category === 'ของหวาน') return false;

      // 🌟 อาหารคลีน วีแกน มังสวิรัติ เจ
      if (filters.clean === 'clean' && !m.isClean) return false;
      if (filters.clean === 'not_clean' && m.isClean) return false;
      if (filters.vegetarian === 'vegetarian' && !m.isVegetarian) return false;
      if (filters.vegetarian === 'not_vegetarian' && m.isVegetarian) return false;
      if (filters.vegan === 'vegan' && !m.isVegan) return false;
      if (filters.vegan === 'not_vegan' && m.isVegan) return false;
      if (filters.veganJ === 'vegan_j' && !m.isVeganJ) return false;
      if (filters.veganJ === 'not_vegan_j' && m.isVeganJ) return false;

      return true;
    });
  }, [menus, filters]); // อัปเดตก็ต่อเมื่อเมนูตั้งต้นหรือฟิลเตอร์เปลี่ยนเท่านั้น

  useEffect(() => {
    // กันไม่ให้บวกรัวๆ ถ้ารีเฟรชหน้าบ่อยๆ ให้บวกแค่ครั้งเดียวต่อ 1 session
    const hasVisited = sessionStorage.getItem("has_visited");
    if (!hasVisited) {
      incrementVisit().catch(console.error);
      sessionStorage.setItem("has_visited", "true");
    }
  }, []);

  const handleSpinStart = useCallback(() => {
    // 🌟 อัปเดต spinId ใหม่ทุกครั้งที่กด เพื่อป้องกัน Animation re-trigger ฝั่งวงล้อ
    spinIdRef.current += 1;
    setCurrentSpinId(spinIdRef.current);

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

    // 🔥 OPTIMISTIC UPDATE: อัปเดต Feed ทันที 0ms ไม่ต้องรอ Server
    const optimisticItem = {
      id: "temp-" + Date.now(), 
      userName: user?.user_metadata?.name || "คุณ (You)", // Local override
      avatarUrl: user?.user_metadata?.avatar_url || null,
      menuName: currentResult.name,
      nation: currentResult.nation,
      timestamp: new Date().toISOString(),
    };

    queryClient.setQueryData(["spin-history"], (old: any[] = []) => {
      return [optimisticItem, ...old].slice(0, 5); 
    });

    // 🚀 BACKGROUND SYNC: ยิงขึ้น Database แบบเงียบๆ
    logSpin(currentResult.id, currentResult.name, currentResult.nation)
      .then(() => {
        // อัปเดตเสร็จให้ดึงของจริงกลับมาแทนที่ตัว Fake
        queryClient.invalidateQueries({ queryKey: ["spin-history"] });
      })
      .catch(console.error);

  }, [spin, toast, t, queryClient, user]);

  const handleResult = useCallback(() => {
    setIsSpinning(false);
    setShowResult(true);
  }, []);

  const handleCloseResult = useCallback(() => {
    setShowResult(false);
  }, []);

  const handleDonateClick = () => {
    if (isAuthLoading) return;
    
    setIsNavigating(true); 

    if (!user) {
      router.push('/login?next=/donate');
    } else {
      router.push('/donate');
    }
  };

  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto max-w-6xl px-4 pb-12">
        {/* ส่ง Leaderboard ไป Hall of Fame */}
        <Header donators={leaderboard} /> 

        <div className="mb-4"><LiveStatsBar /></div>
        
        {/* ป้ายไฟดึง recentQueue ของตัวเองมาจาก Store แล้ว */}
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
              disabled={isAuthLoading || isNavigating} 
              className="w-full h-14 bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white font-bold text-lg shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2 rounded-xl disabled:opacity-70"
            >
              {isAuthLoading || isNavigating ? (
                <Loader2 className="w-5 h-5 animate-spin" /> 
              ) : (
                <Heart className="w-5 h-5 fill-white animate-pulse" />
              )}
              {isAuthLoading ? "กำลังเช็คสถานะ..." : isNavigating ? "กำลังพาท่านไป..." : "โดเนทขึ้นจอ!"}
            </Button>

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
              spinId={currentSpinId} // 🌟 โยน Props นี้ไปให้ MagicWheel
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