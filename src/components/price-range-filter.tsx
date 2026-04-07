// src/components/price-range-filter.tsx
"use client";

import { Slider } from "@/src/components/ui/slider";
import { Label } from "@/src/components/ui/label";
import { useI18n } from "@/src/i18n/context";
import { useCurrency } from "@/src/hooks/use-currency"; // 👈 1. นำเข้า useCurrency
import type { FilterState } from "@/src/types";

// เปลี่ยนจาก PriceRange เป็นโครงสร้างเดียวกับใน FilterState เพื่อให้ตรงกัน
interface PriceRangeFilterProps {
  value: FilterState['priceRange'];
  onChange: (value: FilterState['priceRange']) => void;
}

export function PriceRangeFilter({ value, onChange }: PriceRangeFilterProps) {
  const { t } = useI18n();
  const { formatPrice } = useCurrency(); // 👈 2. เรียกใช้งาน Hook

  return (
    <div className="flex flex-col gap-3">
      <Label className="text-sm font-semibold text-foreground tracking-wide">
        {t("filter.priceRange")}
      </Label>
      <div className="flex items-center justify-between text-xs font-mono text-muted-foreground">
        <span className="rounded-md bg-muted px-2 py-1">
          {/* 👇 3. ใช้ formatPrice แทนการใส่ $ ตรงๆ */}
          {formatPrice(value.min)}
        </span>
        <span className="rounded-md bg-muted px-2 py-1">
          {/* 👇 3. ใช้ formatPrice แทนการใส่ $ ตรงๆ */}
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
        className="w-full"
      />
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        {/* 👇 4. แปลงเลข 0 และ 2000 ด้านล่าง Slider ด้วย */}
        <span>{formatPrice(0)}</span>
        <span>{formatPrice(2000)}</span>
      </div>
    </div>
  );
}