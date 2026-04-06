"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/src/components/ui/select";
import { Label } from "@/src/components/ui/label";
import { FOOD_NATIONS } from "@/src/data/restaurants";
import { useI18n } from "@/src/i18n/context";
import type { FoodNation } from "@/src/types";

interface NationFilterProps {
  value: FoodNation;
  onChange: (value: FoodNation) => void;
}

export function NationFilter({ value, onChange }: NationFilterProps) {
  const { t, getCuisineName } = useI18n();

  return (
    <div className="flex flex-col gap-3">
      <Label className="text-sm font-semibold text-foreground tracking-wide">
        {t("filter.cuisine")}
      </Label>
      <Select value={value} onValueChange={(v) => onChange(v as FoodNation)}>
        <SelectTrigger className="w-full bg-card border-border">
          <SelectValue placeholder={t("filter.selectCuisine")} />
        </SelectTrigger>
        <SelectContent>
          {FOOD_NATIONS.map((nation) => (
            <SelectItem key={nation.value} value={nation.value}>
              {getCuisineName(nation.value)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
