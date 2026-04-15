// src/app/page.tsx
"use client";

import { useState, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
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
import { Button } from "@/src/components/ui/button";
import { Heart, LogIn } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog";
import { useAuth } from "@/src/providers/auth-provider"; // 🌟 Import Auth Provider

const TOP_THREE = getTopSpenders(3);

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

  const [showLoginModal, setShowLoginModal] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(false);

  // 🌟 STEP 1: ดึง Auth State จาก Provider โดยตรง
  // เราไม่จำเป็นต้องเขียน useEffect subscribe ในหน้านี้แล้ว
  const { user, isLoading: isAuthLoading } = useAuth(); 

  // ใช้ Supabase เฉพาะตอนดึง Profile ในฟังก์ชัน click
  const supabase = useMemo(() => createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  ), []);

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

  // 🌟 STEP 2: Logic ปุ่มโดเนท ที่คลีนและอ่านง่าย
  const handleDonateClick = async () => {
    // 🔥 กันกดตอน Auth Provider ยังโหลดไม่เสร็จ
    if (isAuthLoading) return;

    // 🔥 ยังไม่ login → เปิด modal
    if (!user) {
      setShowLoginModal(true);
      return;
    }

    setIsCheckingAuth(true);

    try {
      // 🔥 เช็ค profile name จาก Database
      const { data: profile, error } = await supabase
        .from('users')
        .select('name')
        .eq('id', user.id)
        .single();

      if (error) {
        console.error("Error checking profile:", error);
        toast({ title: "เกิดข้อผิดพลาดในการตรวจสอบผู้ใช้", variant: "destructive" });
        setIsCheckingAuth(false);
        return;
      }

      // 🔥 route ตามสถานะ profile
      if (!profile?.name) {
        router.push('/profile/setup');
      } else {
        router.push('/donate');
      }

    } catch (err) {
      console.error(err);
    } finally {
      setIsCheckingAuth(false);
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

            <Button
              onClick={handleDonateClick}
              disabled={isAuthLoading || isCheckingAuth} // 🌟 ผูก Loading State ให้ปุ่ม
              className="w-full h-14 bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white font-bold text-lg shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2 rounded-xl disabled:opacity-70"
            >
              <Heart className="w-5 h-5 fill-white animate-pulse" />
              {isAuthLoading ? "กำลังเตรียมระบบ..." : isCheckingAuth ? "กำลังตรวจสอบ..." : "โดเนทขึ้นจอ!"}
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
              onClick={() => router.push('/login?next=/donate')}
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