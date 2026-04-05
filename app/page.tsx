"use client";

import { useState, useMemo, useCallback } from "react";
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
import { RESTAURANTS } from "@/src/data/restaurants";
import { DONATORS, getTopSpenders } from "@/src/data/donators";
import { useI18n } from "@/src/i18n/context";
import type { FilterState, Restaurant } from "@/src/types";

const TOP_THREE = getTopSpenders(3);

export default function HomePage() {
  const { t } = useI18n();
  const [filters, setFilters] = useState<FilterState>({
    priceRange: { min: 0, max: 1500 },
    nation: "all",
    buffet: "all",
  });

  const [isSpinning, setIsSpinning] = useState(false);
  const [result, setResult] = useState<Restaurant | null>(null);
  const [showResult, setShowResult] = useState(false);

  const filteredRestaurants = useMemo(() => {
    return RESTAURANTS.filter((r) => {
      // Price range: restaurant's range must overlap with filter range
      if (
        r.priceMax < filters.priceRange.min ||
        r.priceMin > filters.priceRange.max
      )
        return false;

      // Nation filter
      if (filters.nation !== "all" && r.nation !== filters.nation) return false;

      // Buffet filter
      if (filters.buffet === "buffet" && !r.isBuffet) return false;
      if (filters.buffet === "non-buffet" && r.isBuffet) return false;

      return true;
    });
  }, [filters]);

  const handleResult = useCallback((restaurant: Restaurant) => {
    setResult(restaurant);
    setShowResult(true);
    setIsSpinning(false);
  }, []);

  const handleCloseResult = useCallback(() => {
    setShowResult(false);
  }, []);

  const handleSpinStart = useCallback(() => {
    setIsSpinning(true);
    setShowResult(false);
  }, []);

  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto max-w-6xl px-4 pb-12">
        <Header donators={DONATORS} />

        {/* Live stats bar - social proof */}
        <div className="mb-4">
          <LiveStatsBar />
        </div>

        {/* Donator appreciation marquee */}
        <div className="mb-4">
          <DonatorMarquee donators={DONATORS} />
        </div>

        {/* Quick stats cards */}
        <div className="mb-6">
          <QuickStatsCards restaurants={RESTAURANTS} />
        </div>

        {/* Banner ad - between stats and main content */}
        <div className="mb-6">
          <BannerAd position="middle" />
        </div>

        <div className="flex flex-col items-start gap-8 lg:flex-row">
          {/* Filter sidebar */}
          <aside className="w-full lg:w-72 lg:sticky lg:top-6 shrink-0 space-y-6">
            <FilterPanel
              filters={filters}
              onFiltersChange={setFilters}
              matchCount={filteredRestaurants.length}
            />

            {/* Top 3 Spenders Podium */}
            <TopSpendersPodium topThree={TOP_THREE} />

            {/* Recent Wins Feed */}
            <SpinHistoryFeed maxItems={5} />

            {/* Native ad - blends with sidebar content */}
            <NativeAdCard variant="sidebar" />

            {/* Sponsored tip */}
            <SponsoredTip />
          </aside>

          {/* Wheel area - sticky on desktop */}
          <section className="w-full flex flex-1 flex-col items-center justify-center py-4 lg:py-10 lg:sticky lg:top-6 lg:self-start">
            <MagicWheel
              restaurants={filteredRestaurants}
              onResult={handleResult}
              isSpinning={isSpinning}
              onSpinStart={handleSpinStart}
            />

            {filteredRestaurants.length > 0 && (
              <p className="mt-6 text-center text-sm text-muted-foreground max-w-xs leading-relaxed">
                {t("wheel.helpText")}{" "}
                <span className="font-semibold text-foreground">
                  {filteredRestaurants.length}
                </span>{" "}
                {t("wheel.matchingRestaurants")}
              </p>
            )}
          </section>
        </div>
      </div>

      {/* Result overlay */}
      <ResultBanner
        restaurant={result}
        visible={showResult}
        onClose={handleCloseResult}
      />

      {/* Fun fact toast - periodic engagement */}
      <FunFactToast />

      {/* Sticky footer ad - appears after 5 seconds, dismissible */}
      <StickyFooterAd />
    </main>
  );
}
