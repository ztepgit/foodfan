// src/app/page.tsx
"use client";

import { useState, useMemo, useCallback, useEffect } from "react";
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
import { useToast } from "@/hooks/use-toast"; // นำเข้า useToast
import { useMenuStore } from "@/src/store/useMenuStore"; // นำเข้า Store ใหม่
import { useMenuData } from "@/src/hooks/useMenuData";

const TOP_THREE = getTopSpenders(3);

export default function HomePage() {
  const { t } = useI18n();
  const { toast } = useToast();

  // เรียกใช้ Hook เพื่อให้มันไปดึงข้อมูลจาก Supabase มายัดใส่ Zustand ให้เราอัตโนมัติ
  useMenuData();

  // 1. ดึง State และ Functions จาก Zustand
  const menus = useMenuStore((state) => state.menus);
  const filters = useMenuStore((state) => state.filters);
  const setFilters = useMenuStore((state) => state.setFilters);
  const spin = useMenuStore((state) => state.spin);
  const resultMenu = useMenuStore((state) => state.resultMenu);

  // 2. จัดการ State ของ UI (อนิเมชั่นวงล้อและ Popup)
  const [isSpinning, setIsSpinning] = useState(false);
  const [showResult, setShowResult] = useState(false);

  // 3. กรองเมนูสำหรับแสดงผลให้ UI ทราบว่าเหลือตัวเลือกกี่อัน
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

  // 4. จัดการเหตุการณ์เมื่อกดปุ่มสุ่ม
  const handleSpinStart = useCallback(() => {
    spin(); // เรียกฟังก์ชันสุ่มจาก Zustand (ซิงค์ทันที)

    // ดึงค่าล่าสุดจาก Store ทันทีหลังจากสั่ง spin
    const currentResult = useMenuStore.getState().resultMenu;

    // เช็คกรณีที่ไม่มีเมนูผ่านเงื่อนไข (ตามที่คุณปิ๊กเพิ่มไว้ใน Zustand)

    // ควรเปลี่ยนเป็น (สมมติว่าคุณเพิ่ม Key ใน i18n แล้ว)
    toast({
      title: t("error.noMatchTitle"),
      description: t("error.noMatchDescription"),
      variant: "destructive",
    });

    {/* if (!currentResult) {
      toast({
        title: "❌ ไม่พบเมนูที่ตรงกับเงื่อนไข",
        description: "ลองปรับตัวกรองให้กว้างขึ้น เช่น เปลี่ยนช่วงราคา หรือ สัญชาติอาหาร",
        variant: "destructive",
      });
      return; // หยุดการทำงาน ไม่ต้องหมุนวงล้อ
    }
      */}

    setIsSpinning(true);
    setShowResult(false);
  }, [spin, toast]);

  // 5. เมื่อวงล้อหมุนเสร็จ (ถูกเรียกโดยคอมโพเนนต์ MagicWheel)
  const handleResult = useCallback(() => {
    setIsSpinning(false);
    setShowResult(true);
  }, []);

  const handleCloseResult = useCallback(() => {
    setShowResult(false);
  }, []);

  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto max-w-6xl px-4 pb-12">
        <Header donators={DONATORS} />

        <div className="mb-4"><LiveStatsBar /></div>
        <div className="mb-4"><DonatorMarquee donators={DONATORS} /></div>

        {/* แก้ไข Prop ให้ส่ง menus เข้าไปแทน restaurants */}
        <div className="mb-6"><QuickStatsCards menus={menus} /></div>
        <div className="mb-6"><BannerAd position="middle" /></div>

        <div className="flex flex-col items-start gap-8 lg:flex-row">
          <aside className="w-full lg:w-72 lg:sticky lg:top-6 shrink-0 space-y-6">
            <FilterPanel
              filters={filters}
              onFiltersChange={setFilters} // ส่ง setFilters จาก Zustand เข้าไปได้เลย
              matchCount={filteredMenus.length}
            />

            <TopSpendersPodium topThree={TOP_THREE} />
            <SpinHistoryFeed maxItems={5} />
            <NativeAdCard variant="sidebar" />
            <SponsoredTip />
          </aside>

          <section className="w-full flex flex-1 flex-col items-center justify-center py-4 lg:py-10 lg:sticky lg:top-6 lg:self-start">
            <MagicWheel
              menus={filteredMenus} // เปลี่ยนชื่อ prop จาก restaurants เป็น menus
              targetMenu={resultMenu} // ส่งเป้าหมายที่สุ่มได้ไปให้วงล้อรู้ว่าจะหยุดที่ไหน
              onSpinComplete={handleResult} // เปลี่ยนชื่อ prop ให้ตรงกับพฤติกรรมจริง
              isSpinning={isSpinning}
              onSpinStart={handleSpinStart}
            />

            {filteredMenus.length > 0 && (
              <p className="mt-6 text-center text-sm text-muted-foreground max-w-xs leading-relaxed">
                {/*}
                {t("wheel.helpText")}{" "}
                <span className="font-semibold text-foreground">
                  {filteredMenus.length}
                </span>{" "} */}
                ลุ้นไปกับเมนูแห่งโชคชะตา
              </p>
            )}
          </section>
        </div>
      </div>

      <ResultBanner
        menu={resultMenu} // เปลี่ยนจาก restaurant เป็น menu
        visible={showResult}
        onClose={handleCloseResult}
      />

      <FunFactToast />
      <StickyFooterAd />
    </main>
  );
}