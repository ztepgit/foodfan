"use client";

import { Slider } from "@/src/components/ui/slider";
import { Label } from "@/src/components/ui/label";
import { useI18n } from "@/src/i18n/context";
import type { PriceRange } from "@/src/types";

interface PriceRangeFilterProps {
  value: PriceRange;
  onChange: (value: PriceRange) => void;
}

export function PriceRangeFilter({ value, onChange }: PriceRangeFilterProps) {
  const { t } = useI18n();

  return (
    <div className="flex flex-col gap-3">
      <Label className="text-sm font-semibold text-foreground tracking-wide">
        {t("filter.priceRange")}
      </Label>
      <div className="flex items-center justify-between text-xs font-mono text-muted-foreground">
        <span className="rounded-md bg-muted px-2 py-1">
          {"$"}{value.min}
        </span>
        <span className="rounded-md bg-muted px-2 py-1">
          {"$"}{value.max}
        </span>
      </div>
      <Slider
        min={0}
        max={1500}
        step={50}
        value={[value.min, value.max]}
        onValueChange={(vals: number[]) =>
          onChange({ min: vals[0], max: vals[1] })
        }
        className="w-full"
      />
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>{"$0"}</span>
        <span>{"$1,500"}</span>
      </div>
    </div>
  );
}
