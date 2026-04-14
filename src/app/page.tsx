// src/app/page.tsx
"use client";

import { useState, useMemo, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr"; // 🌟 Import Browser Client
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
import { DONATORS, getTopSpenders } from "@/src/data/donators";
import { useI18n } from "@/src/i18n/context";
import { useToast } from "@/hooks/use-toast"; 
import { useMenuStore } from "@/src/store/useMenuStore"; 
import { useMenuData } from "@/src/hooks/useMenuData";
import { Button } from "@/src/components/ui/button"; // 🌟 Import Button
import { Heart, LogIn } from "lucide-react"; // 🌟 Import Icons
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog"; // 🌟 Import Dialog

const TOP_THREE = getTopSpenders(3);

export default function HomePage() {
  const { t } = useI18n();
  const { toast } = useToast();
  const router = useRouter(); // 🌟 ใช้งาน Router สำหรับ Redirect

  useMenuData();

  const menus = useMenuStore((state) => state.menus);
  const filters = useMenuStore((state) => state.filters);
  const setFilters = useMenuStore((state) => state.setFilters);
  const spin = useMenuStore((state) => state.spin);
  const resultMenu = useMenuStore((state) => state.resultMenu);

  const [isSpinning, setIsSpinning] = useState(false);
  const [showResult, setShowResult] = useState(false);
  
  // 🌟 State สำหรับระบบ Login Check
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(false);

  // สร้าง Supabase Client สำหรับฝั่ง Browser
  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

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

  // 🌟 ฟังก์ชันจัดการปุ่ม "โดเนทขึ้นจอ"
  const handleDonateClick = async () => {
    setIsCheckingAuth(true);
    
    // 1. เช็คว่ามี Session ในบราวเซอร์หรือไม่
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      // กรณียังไม่ Login ให้เปิด Modal
      setIsCheckingAuth(false);
      setShowLoginModal(true);
      return;
    }

    // 2. ถ้า Login แล้ว ให้เช็คว่าตั้งชื่อโปรไฟล์หรือยังในตาราง users
    const { data: profile } = await supabase
      .from('users')
      .select('name')
      .eq('id', user.id)
      .single();

    setIsCheckingAuth(false);

    if (!profile?.name) {
      // กรณี Login แล้วแต่ยังไม่ได้ตั้งชื่อ
      router.push('/profile/setup');
    } else {
      // กรณี Login แล้วและตั้งชื่อแล้ว พาไปหน้าโดเนทได้เลย
      router.push('/donate');
    }
  };

  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto max-w-6xl px-4 pb-12">
        <Header donators={DONATORS} />

        <div className="mb-4"><LiveStatsBar /></div>
        <div className="mb-4"><DonatorMarquee donators={DONATORS} /></div>

        <div className="mb-6"><QuickStatsCards menus={menus} /></div>
        <div className="mb-6"><BannerAd position="middle" /></div>

        <div className="flex flex-col items-start gap-8 lg:flex-row">
          <aside className="w-full lg:w-72 lg:sticky lg:top-6 shrink-0 space-y-6">
            <FilterPanel
              filters={filters}
              onFiltersChange={setFilters} 
              matchCount={filteredMenus.length}
            />

            {/* 🌟 ปุ่ม โดเนทขึ้นจอ */}
            <Button 
              onClick={handleDonateClick}
              disabled={isCheckingAuth}
              className="w-full h-14 bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white font-bold text-lg shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2 rounded-xl"
            >
              <Heart className="w-5 h-5 fill-white animate-pulse" />
              {isCheckingAuth ? "กำลังตรวจสอบ..." : "โดเนทขึ้นจอ!"}
            </Button>

            <TopSpendersPodium topThree={TOP_THREE} />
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

      {/* 🌟 Modal แจ้งเตือนให้เข้าสู่ระบบ */}
      <Dialog open={showLoginModal} onOpenChange={setShowLoginModal}>
        <DialogContent className="sm:max-w-md text-center">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold flex items-center justify-center gap-2">
              <Heart className="w-6 h-6 text-red-500 fill-red-500" /> สนับสนุนนักพัฒนา
            </DialogTitle>
            <DialogDescription className="text-base pt-2">
              กรุณาเข้าสู่ระบบก่อนโดเนท เพื่อบันทึกรายชื่อของคุณขึ้นบน
              <span className="font-bold text-orange-500 ml-1">Hall of Fame</span>!
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3 mt-4">
            <Button 
              onClick={() => router.push('/login?next=/donate')} // 🌟 เพิ่ม ?next=/donate
              className="w-full h-12 text-base font-semibold"
            >
              <LogIn className="w-5 h-5 mr-2" /> ไปหน้าเข้าสู่ระบบ
            </Button>
            <Button 
              variant="outline" 
              onClick={() => setShowLoginModal(false)}
              className="w-full h-12 text-base"
            >
              ไว้คราวหลัง
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <FunFactToast />
      <StickyFooterAd />
    </main>
  );
}