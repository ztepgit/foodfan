// src/components/custom-wheel-input.tsx
"use client";

import { useWheelModeStore } from "@/src/store/useWheelModeStore";
import { Input } from "@/src/components/ui/input";
import { Button } from "@/src/components/ui/button";
import { Label } from "@/src/components/ui/label";
import { Sparkles, Plus, X, ListTodo } from "lucide-react";
import { useI18n } from "@/src/i18n/context"; // 🌟 นำเข้า useI18n
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/src/components/ui/tooltip";

interface CustomWheelInputProps {
  disabled: boolean;
}

export function CustomWheelInput({ disabled }: CustomWheelInputProps) {
  const { t } = useI18n(); // 🌟 เรียกใช้ t function
  const { customItems, draftInput, setDraftInput, addCustomItem, removeCustomItem } = useWheelModeStore();

  const handleAdd = () => {
    if (draftInput.trim() && customItems.length < 30) {
      addCustomItem(draftInput.trim());
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAdd();
    }
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-sm space-y-6">
      {/* 🌟 Header Section */}
      <div className="flex flex-col gap-1 border-b border-border/50 pb-4">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-blue-500" />
          <h2 className="text-lg font-bold tracking-tight text-foreground">
            {t("customWheel.title")}
          </h2>
        </div>
        <p className="text-xs text-muted-foreground font-medium">
          {t("customWheel.subtitle")}
        </p>
      </div>

      <div className="space-y-5">
        {/* 🌟 Input Section */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label className="text-sm font-semibold">{t("customWheel.inputLabel")}</Label>
            <span className="text-xs font-medium text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
              {customItems.length} / 100
            </span>
          </div>
          <div className="flex gap-2">
            <TooltipProvider>
              <Tooltip delayDuration={300}>
                <TooltipTrigger asChild>
                  {/* ย้าย flex-1 มาใส่ที่ div ครอบเพื่อให้ layout gap-2 ทำงานได้ถูกต้องเหมือนเดิม */}
                  <div className="flex-1">
                    <Input
                      value={draftInput}
                      onChange={(e) => setDraftInput(e.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder={t("customWheel.placeholder")}
                      disabled={disabled || customItems.length >= 30}
                      className="w-full border-border/80 focus-visible:ring-blue-500"
                    />
                  </div>
                </TooltipTrigger>
                <TooltipContent>
                  <p>{t("customWheel.placeholder")}</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
            <Button 
              onClick={handleAdd} 
              disabled={!draftInput.trim() || disabled || customItems.length >= 30}
              size="icon"
              className="bg-blue-600 hover:bg-blue-700 text-white shadow-sm"
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* 🌟 List Section */}
        <div className="space-y-2.5 max-h-[320px] overflow-y-auto pr-2 custom-scrollbar">
          {customItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-dashed border-border">
              <ListTodo className="h-8 w-8 text-muted-foreground/50 mb-2" />
              <p className="text-sm text-muted-foreground font-medium">{t("customWheel.emptyList")}</p>
              <p className="text-xs text-muted-foreground/70 mt-1">{t("customWheel.emptyHint")}</p>
            </div>
          ) : (
            customItems.map((item, index) => (
              <div 
                key={index} 
                className="flex items-center justify-between bg-card p-2.5 px-3 rounded-xl border border-border shadow-sm transition-all hover:border-blue-500/30 group"
              >
                <div className="flex items-center gap-3 overflow-hidden">
                  <span className="flex items-center justify-center bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 text-xs font-bold w-6 h-6 rounded-full shrink-0">
                    {index + 1}
                  </span>
                  <span className="text-sm truncate font-medium text-foreground">
                    {item}
                  </span>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-muted-foreground hover:bg-red-100 hover:text-red-600 dark:hover:bg-red-900/30 shrink-0 transition-colors rounded-full"
                  onClick={() => removeCustomItem(index)}
                  disabled={disabled}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}