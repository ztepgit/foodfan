// src/components/filter-panel.tsx
"use client";

import {
  SlidersHorizontal,
  Flame,
  Zap,
  Utensils,
  Coffee,
  IceCreamBowl,
  Leaf,
  Carrot,
  Sprout,
  Soup
} from "lucide-react";
import { NationFilter } from "@/src/components/nation-filter";
import { PriceRangeFilter } from "@/src/components/price-range-filter";
import { BuffetFilter } from "@/src/components/buffet-filter";
import { useI18n } from "@/src/i18n/context";
import { RadioGroup, RadioGroupItem } from "@/src/components/ui/radio-group";
import { Label } from "@/src/components/ui/label";
import type { FilterState } from "@/src/types";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/src/components/ui/tooltip";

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

        {/* 🌟 หมวดหมู่ย่อย (ของว่าง) */}
        <div className="space-y-3">
          <Label className="text-sm font-semibold text-foreground tracking-wide flex items-center gap-2">
            <Coffee className="h-4 w-4 text-amber-600" />
            หมวดหมู่ (จริงจัง/ของว่าง)
          </Label>
          <RadioGroup
            value={filters.snack || 'all'}
            onValueChange={(val: any) => onFiltersChange({ snack: val })}
            className="flex flex-col gap-2"
          >
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="all" id="snack-all" />
              <Label htmlFor="snack-all" className="text-sm text-muted-foreground font-medium cursor-pointer">ทั้งหมด</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="main" id="snack-main" />
              <Label htmlFor="snack-main" className="text-sm text-muted-foreground font-medium cursor-pointer">จริงจัง</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="snack" id="snack-only" />
              <Label htmlFor="snack-only" className="text-sm text-muted-foreground font-medium cursor-pointer">ของว่าง</Label>
            </div>
          </RadioGroup>
        </div>

        {/* 🌟 ประเภทอาหาร (คาว/หวาน) */}
        <div className="space-y-3">
          <Label className="text-sm font-semibold text-foreground tracking-wide flex items-center gap-2">
            <IceCreamBowl className="h-4 w-4 text-pink-500" />
            ประเภทอาหาร (คาว/หวาน)
          </Label>
          <RadioGroup
            value={filters.dessert || 'all'}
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

        {/* 🍜 หมวดหมู่: ก๋วยเตี๋ยว */}
        <div className="space-y-3">
          <Label className="text-sm font-semibold text-foreground tracking-wide flex items-center gap-2">
            <Soup className="h-4 w-4 text-orange-400" />
            ก๋วยเตี๋ยว
          </Label>
          <RadioGroup
            value={filters.noodle || 'all'}
            onValueChange={(val: any) => onFiltersChange({ noodle: val })}
            className="flex flex-col gap-2"
          >
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="all" id="noodle-all" />
              <Label htmlFor="noodle-all" className="text-sm text-muted-foreground font-medium cursor-pointer">ทั้งหมด</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="noodle" id="noodle-yes" />
              <Label htmlFor="noodle-yes" className="text-sm text-muted-foreground font-medium cursor-pointer">กินเส้น</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="not_noodle" id="noodle-no" />
              <Label htmlFor="noodle-no" className="text-sm text-muted-foreground font-medium cursor-pointer">ไม่กินเส้น</Label>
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
            value={filters.spicy || 'all'}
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
            value={filters.speed || 'all'}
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
            value={filters.type || 'all'}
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

        {/* 🥗 ใหม่: อาหารคลีน */}
        <div className="space-y-3 border-t border-border/50 pt-6 mt-6">
          <Label className="text-sm font-semibold text-foreground tracking-wide flex items-center gap-2">
            <Leaf className="h-4 w-4 text-emerald-500" />
            อาหารคลีน
          </Label>
          <RadioGroup
            value={filters.clean || 'all'}
            onValueChange={(val: any) => onFiltersChange({ clean: val })}
            className="flex flex-col gap-2"
          >
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="all" id="clean-all" />
              <Label htmlFor="clean-all" className="text-sm text-muted-foreground font-medium cursor-pointer">ทั้งหมด</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="clean" id="clean-yes" />
              <Label htmlFor="clean-yes" className="text-sm text-muted-foreground font-medium cursor-pointer">คลีน</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="not_clean" id="clean-no" />
              <Label htmlFor="clean-no" className="text-sm text-muted-foreground font-medium cursor-pointer">ไม่คลีน</Label>
            </div>
          </RadioGroup>
        </div>

        {/* 🥕 ใหม่: อาหารมังสวิรัติ */}
        <div className="space-y-3">
          <Label className="text-sm font-semibold text-foreground tracking-wide flex items-center gap-2">
            <Carrot className="h-4 w-4 text-orange-500" />
            อาหารมังสวิรัติ
          </Label>
          <RadioGroup
            value={filters.vegetarian || 'all'}
            onValueChange={(val: any) => onFiltersChange({ vegetarian: val })}
            className="flex flex-col gap-2"
          >
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="all" id="veg-all" />
              <Label htmlFor="veg-all" className="text-sm text-muted-foreground font-medium cursor-pointer">ทั้งหมด</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="vegetarian" id="veg-yes" />
              <Label htmlFor="vegetarian-yes" className="text-sm text-muted-foreground font-medium cursor-pointer">มังสวิรัติ</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="not_vegetarian" id="veg-no" />
              <Label htmlFor="veg-no" className="text-sm text-muted-foreground font-medium cursor-pointer">ไม่มังสวิรัติ</Label>
            </div>
          </RadioGroup>
        </div>

        {/* 🌱 ใหม่: วีแกน */}
        <div className="space-y-3">
          <Label className="text-sm font-semibold text-foreground tracking-wide flex items-center gap-2">
            <Sprout className="h-4 w-4 text-green-600" />
            วีแกน
          </Label>
          <RadioGroup
            value={filters.vegan || 'all'}
            onValueChange={(val: any) => onFiltersChange({ vegan: val })}
            className="flex flex-col gap-2"
          >
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="all" id="vegan-all" />
              <Label htmlFor="vegan-all" className="text-sm text-muted-foreground font-medium cursor-pointer">ทั้งหมด</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="vegan" id="vegan-yes" />
              <Label htmlFor="vegan-yes" className="text-sm text-muted-foreground font-medium cursor-pointer">วีแกน</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="not_vegan" id="vegan-no" />
              <Label htmlFor="vegan-no" className="text-sm text-muted-foreground font-medium cursor-pointer">ไม่วีแกน</Label>
            </div>
          </RadioGroup>
        </div>

        {/* 🧘 ใหม่: อาหารเจ */}
        <div className="space-y-3">
          <Label className="text-sm font-semibold text-foreground tracking-wide flex items-center gap-2">
            <Sprout className="h-4 w-4 text-yellow-600" />
            อาหารเจ
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="text-xs font-normal text-muted-foreground ml-1 cursor-help border-muted-foreground/50">
                    (ไม่ใส่ผักฉุน 5 อย่าง)
                  </span>
                </TooltipTrigger>
                <TooltipContent side="top" className="text-sm p-3">
                  <p className="font-semibold mb-1">ผักฉุน 5 อย่าง:</p>
                  <div className="space-y-1">
                    <p>• กระเทียม</p>
                    <p>• หอมทุกชนิด</p>
                    <p>• หลักเกียว (กระเทียมรูปร่างคล้ายต้นหอม)</p>
                    <p>• กุยช่าย</p>
                    <p>• ยาสูบ</p>
                  </div>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </Label>
          <RadioGroup
            value={filters.veganJ || 'all'}
            onValueChange={(val: any) => onFiltersChange({ veganJ: val })}
            className="flex flex-col gap-2"
          >
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="all" id="veganj-all" />
              <Label htmlFor="veganj-all" className="text-sm text-muted-foreground font-medium cursor-pointer">ทั้งหมด</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="vegan_j" id="veganj-yes" />
              <Label htmlFor="veganj-yes" className="text-sm text-muted-foreground font-medium cursor-pointer">เจ</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="not_vegan_j" id="veganj-no" />
              <Label htmlFor="veganj-no" className="text-sm text-muted-foreground font-medium cursor-pointer">ไม่เจ</Label>
            </div>
          </RadioGroup>
        </div>

      </div>
    </div>
  );
}