// src/components/price-range-filter.tsx
"use client";

import { Slider } from "@/src/components/ui/slider";
import { Label } from "@/src/components/ui/label";
import { useI18n } from "@/src/i18n/context";
import { useCurrency } from "@/src/hooks/use-currency"; 
import type { FilterState } from "@/src/types";

interface PriceRangeFilterProps {
  value: FilterState['priceRange'];
  onChange: (value: FilterState['priceRange']) => void;
  matchCount: number; // 👈 1. เพิ่ม prop matchCount
}

export function PriceRangeFilter({ value, onChange, matchCount }: PriceRangeFilterProps) {
  const { t } = useI18n();
  const { formatPrice } = useCurrency(); 

  return (
    <div className="flex flex-col gap-3">
      {/* 🌟 2. ปรับ Layout จัดให้อยู่บรรทัดเดียวกัน และเพิ่ม Badge ตัวเลข */}
      <div className="flex items-center justify-between">
        <Label className="text-sm font-semibold text-foreground tracking-wide">
          {t("filter.priceRange")}
        </Label>
        <span className="text-xs bg-primary/15 text-primary px-2.5 py-0.5 rounded-full font-semibold transition-all">
          {matchCount} เมนู
        </span>
      </div>
      
      <div className="flex items-center justify-between text-xs font-mono text-muted-foreground mt-1">
        <span className="rounded-md bg-muted px-2 py-1">
          {formatPrice(value.min)}
        </span>
        <span className="rounded-md bg-muted px-2 py-1">
          {formatPrice(value.max)}
        </span>
      </div>
      
      <Slider
        min={0}
        max={2000}
        step={50}
        value={[value.min, value.max]}
        onValueChange={(vals: number[]) =>
          onChange({ min: vals[0], max: vals[1] })
        }
        className="w-full my-1"
      />
      
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>{formatPrice(0)}</span>
        <span>{formatPrice(2000)}</span>
      </div>
    </div>
  );
}