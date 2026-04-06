"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/src/components/ui/card";
import { Separator } from "@/src/components/ui/separator";
import { PriceRangeFilter } from "@/src/components/price-range-filter";
import { NationFilter } from "@/src/components/nation-filter";
import { BuffetFilter } from "@/src/components/buffet-filter";
import { useI18n } from "@/src/i18n/context";
import type { FilterState } from "@/src/types";
import { SlidersHorizontal } from "lucide-react";

interface FilterPanelProps {
  filters: FilterState;
  onFiltersChange: (filters: FilterState) => void;
  matchCount: number;
}

export function FilterPanel({
  filters,
  onFiltersChange,
  matchCount,
}: FilterPanelProps) {
  const { t } = useI18n();

  return (
    <Card className="border-border bg-card shadow-lg">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-lg font-semibold text-foreground">
          <SlidersHorizontal className="h-5 w-5 text-primary" />
          {t("filter.title")}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <PriceRangeFilter
          value={filters.priceRange}
          onChange={(priceRange) =>
            onFiltersChange({ ...filters, priceRange })
          }
        />
        <Separator />
        <NationFilter
          value={filters.nation}
          onChange={(nation) => onFiltersChange({ ...filters, nation })}
        />
        <Separator />
        <BuffetFilter
          value={filters.buffet}
          onChange={(buffet) => onFiltersChange({ ...filters, buffet })}
        />
        <Separator />
        <div className="rounded-lg bg-muted px-4 py-3 text-center">
          <p className="text-sm text-muted-foreground">
            <span className="font-semibold text-primary text-lg">
              {matchCount}
            </span>{" "}
            {t("filter.matchCount")}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
