// src/components/filter-panel.tsx
"use client";

import { SlidersHorizontal, Flame, Zap, Utensils,Coffee,IceCreamBowl } from "lucide-react";
import { NationFilter } from "@/src/components/nation-filter";
import { PriceRangeFilter } from "@/src/components/price-range-filter";
import { BuffetFilter } from "@/src/components/buffet-filter";
import { useI18n } from "@/src/i18n/context";
import { RadioGroup, RadioGroupItem } from "@/src/components/ui/radio-group";
import { Label } from "@/src/components/ui/label";
import type { FilterState } from "@/src/types";

interface FilterPanelProps {
  filters: FilterState;
  onFiltersChange: (filters: Partial<FilterState>) => void;
  matchCount: number;
}

export function FilterPanel({
  filters,
  onFiltersChange,
  matchCount,
}: FilterPanelProps) {
  const { t } = useI18n();

  return (
    <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-sm space-y-8">
      <div className="flex items-center justify-between border-b border-border/50 pb-4">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-5 w-5 text-primary" />
          <h2 className="text-lg font-bold tracking-tight text-foreground">
            {t("filter.title")}
          </h2>
        </div>
        <div className="flex h-7 items-center justify-center rounded-full bg-primary/10 px-3 text-xs font-semibold text-primary">
          {matchCount} {t("filter.matches")}
        </div>
      </div>

      <div className="space-y-8">
        <NationFilter
          value={filters.nation}
          onChange={(val) => onFiltersChange({ nation: val })}
        />

        <PriceRangeFilter
          value={filters.priceRange}
          onChange={(val) => onFiltersChange({ priceRange: val })}
          matchCount={matchCount}
        />

        <BuffetFilter
          value={filters.buffet}
          onChange={(val) => onFiltersChange({ buffet: val })}
        />

        {/* 🌟 ใหม่: หมวดหมู่ย่อย (ของว่าง) */}
        <div className="space-y-3">
          <Label className="text-sm font-semibold text-foreground tracking-wide flex items-center gap-2">
            <Coffee className="h-4 w-4 text-amber-600" />
            หมวดหมู่ (ของว่าง)
          </Label>
          <RadioGroup 
            value={filters.snack} 
            onValueChange={(val: any) => onFiltersChange({ snack: val })}
            className="flex flex-col gap-2"
          >
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="all" id="snack-all" />
              <Label htmlFor="snack-all" className="text-sm text-muted-foreground font-medium cursor-pointer">ทั้งหมด</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="main" id="snack-main" />
              <Label htmlFor="snack-main" className="text-sm text-muted-foreground font-medium cursor-pointer">จริงจัง (จานหลัก)</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="snack" id="snack-only" />
              <Label htmlFor="snack-only" className="text-sm text-muted-foreground font-medium cursor-pointer">กินเล่น (ของว่าง)</Label>
            </div>
          </RadioGroup>
        </div>

        {/* 🌟 ใหม่: ประเภทอาหาร (คาว/หวาน) */}
        <div className="space-y-3">
          <Label className="text-sm font-semibold text-foreground tracking-wide flex items-center gap-2">
            <IceCreamBowl className="h-4 w-4 text-pink-500" />
            ประเภทอาหาร (คาว/หวาน)
          </Label>
          <RadioGroup 
            value={filters.dessert} 
            onValueChange={(val: any) => onFiltersChange({ dessert: val })}
            className="flex flex-col gap-2"
          >
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="all" id="dessert-all" />
              <Label htmlFor="dessert-all" className="text-sm text-muted-foreground font-medium cursor-pointer">ทั้งหมด</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="savory" id="dessert-savory" />
              <Label htmlFor="dessert-savory" className="text-sm text-muted-foreground font-medium cursor-pointer">ของคาว</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="dessert" id="dessert-only" />
              <Label htmlFor="dessert-only" className="text-sm text-muted-foreground font-medium cursor-pointer">ของหวาน</Label>
            </div>
          </RadioGroup>
        </div>

        {/* 🌶️ หมวดหมู่: ความเผ็ด (Spicy) */}
        <div className="space-y-3">
          <Label className="text-sm font-semibold text-foreground tracking-wide flex items-center gap-2">
            <Flame className="h-4 w-4 text-red-500" />
            ระดับความเผ็ด
          </Label>
          <RadioGroup 
            value={filters.spicy} 
            onValueChange={(val: any) => onFiltersChange({ spicy: val })}
            className="flex flex-col gap-2"
          >
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="all" id="spicy-all" />
              <Label htmlFor="spicy-all" className="text-sm text-muted-foreground font-medium cursor-pointer">ทั้งหมด</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="spicy" id="spicy-yes" />
              <Label htmlFor="spicy-yes" className="text-sm text-muted-foreground font-medium cursor-pointer">รสจัดจ้าน (เผ็ด)</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="not_spicy" id="spicy-no" />
              <Label htmlFor="spicy-no" className="text-sm text-muted-foreground font-medium cursor-pointer">ไม่เผ็ด</Label>
            </div>
          </RadioGroup>
        </div>

        {/* ⚡ หมวดหมู่: ความรวดเร็ว (Fast) */}
        <div className="space-y-3">
          <Label className="text-sm font-semibold text-foreground tracking-wide flex items-center gap-2">
            <Zap className="h-4 w-4 text-amber-500" />
            ความเร็วในการเสิร์ฟ
          </Label>
          <RadioGroup 
            value={filters.speed} 
            onValueChange={(val: any) => onFiltersChange({ speed: val })}
            className="flex flex-col gap-2"
          >
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="all" id="speed-all" />
              <Label htmlFor="speed-all" className="text-sm text-muted-foreground font-medium cursor-pointer">ทั้งหมด</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="fast" id="speed-fast" />
              <Label htmlFor="speed-fast" className="text-sm text-muted-foreground font-medium cursor-pointer">จานด่วน (ได้เร็ว)</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="slow" id="speed-slow" />
              <Label htmlFor="speed-slow" className="text-sm text-muted-foreground font-medium cursor-pointer">รอได้ ไม่รีบ</Label>
            </div>
          </RadioGroup>
        </div>

        {/* 🍽️ หมวดหมู่: ประเภทอาหาร (Type) */}
        <div className="space-y-3">
          <Label className="text-sm font-semibold text-foreground tracking-wide flex items-center gap-2">
            <Utensils className="h-4 w-4 text-blue-500" />
            รูปแบบการทาน
          </Label>
          <RadioGroup 
            value={filters.type} 
            onValueChange={(val: any) => onFiltersChange({ type: val })}
            className="flex flex-col gap-2"
          >
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="all" id="type-all" />
              <Label htmlFor="type-all" className="text-sm text-muted-foreground font-medium cursor-pointer">ทั้งหมด</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="single_dish" id="type-single" />
              <Label htmlFor="type-single" className="text-sm text-muted-foreground font-medium cursor-pointer">อาหารจานเดียว</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="shared" id="type-shared" />
              <Label htmlFor="type-shared" className="text-sm text-muted-foreground font-medium cursor-pointer">กินเป็นกับข้าว (แชร์กัน)</Label>
            </div>
          </RadioGroup>
        </div>

      </div>
    </div>
  );
}