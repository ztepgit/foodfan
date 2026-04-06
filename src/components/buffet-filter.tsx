"use client";

import { RadioGroup, RadioGroupItem } from "@/src/components/ui/radio-group";
import { Label } from "@/src/components/ui/label";
import { useI18n } from "@/src/i18n/context";
import type { BuffetOption } from "@/src/types";

interface BuffetFilterProps {
  value: BuffetOption;
  onChange: (value: BuffetOption) => void;
}

export function BuffetFilter({ value, onChange }: BuffetFilterProps) {
  const { t } = useI18n();

  return (
    <div className="flex flex-col gap-3">
      <Label className="text-sm font-semibold text-foreground tracking-wide">
        {t("filter.diningStyle")}
      </Label>
      <RadioGroup
        value={value}
        onValueChange={(v) => onChange(v as BuffetOption)}
        className="flex flex-col gap-2"
      >
        <div className="flex items-center gap-2">
          <RadioGroupItem value="all" id="all" />
          <Label htmlFor="all" className="cursor-pointer text-sm font-normal text-foreground">
            {t("filter.all")}
          </Label>
        </div>
        <div className="flex items-center gap-2">
          <RadioGroupItem value="buffet" id="buffet" />
          <Label htmlFor="buffet" className="cursor-pointer text-sm font-normal text-foreground">
            {t("filter.buffetOnly")}
          </Label>
        </div>
        <div className="flex items-center gap-2">
          <RadioGroupItem value="non-buffet" id="non-buffet" />
          <Label htmlFor="non-buffet" className="cursor-pointer text-sm font-normal text-foreground">
            {t("filter.nonBuffetOnly")}
          </Label>
        </div>
      </RadioGroup>
    </div>
  );
}
