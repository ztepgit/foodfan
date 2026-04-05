"use client";

import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import type { BuffetOption } from "@/src/types";

interface BuffetFilterProps {
  value: BuffetOption;
  onChange: (value: BuffetOption) => void;
}

export function BuffetFilter({ value, onChange }: BuffetFilterProps) {
  return (
    <div className="flex flex-col gap-3">
      <Label className="text-sm font-semibold text-foreground tracking-wide">
        Dining Style
      </Label>
      <RadioGroup
        value={value}
        onValueChange={(v) => onChange(v as BuffetOption)}
        className="flex flex-col gap-2"
      >
        <div className="flex items-center gap-2">
          <RadioGroupItem value="all" id="all" />
          <Label htmlFor="all" className="cursor-pointer text-sm font-normal text-foreground">
            All
          </Label>
        </div>
        <div className="flex items-center gap-2">
          <RadioGroupItem value="buffet" id="buffet" />
          <Label htmlFor="buffet" className="cursor-pointer text-sm font-normal text-foreground">
            Buffet Only
          </Label>
        </div>
        <div className="flex items-center gap-2">
          <RadioGroupItem value="non-buffet" id="non-buffet" />
          <Label htmlFor="non-buffet" className="cursor-pointer text-sm font-normal text-foreground">
            Non-Buffet Only
          </Label>
        </div>
      </RadioGroup>
    </div>
  );
}
