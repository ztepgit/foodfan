"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { FOOD_NATIONS } from "@/src/data/restaurants";
import type { FoodNation } from "@/src/types";

interface NationFilterProps {
  value: FoodNation;
  onChange: (value: FoodNation) => void;
}

export function NationFilter({ value, onChange }: NationFilterProps) {
  return (
    <div className="flex flex-col gap-3">
      <Label className="text-sm font-semibold text-foreground tracking-wide">
        Cuisine
      </Label>
      <Select value={value} onValueChange={(v) => onChange(v as FoodNation)}>
        <SelectTrigger className="w-full bg-card border-border">
          <SelectValue placeholder="Select cuisine" />
        </SelectTrigger>
        <SelectContent>
          {FOOD_NATIONS.map((nation) => (
            <SelectItem key={nation.value} value={nation.value}>
              {nation.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
