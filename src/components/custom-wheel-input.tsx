// src/components/custom-wheel-input.tsx
"use client";

import { useWheelModeStore } from "@/src/store/useWheelModeStore";
import { Input } from "@/src/components/ui/input";
import { Button } from "@/src/components/ui/button";
import { Label } from "@/src/components/ui/label";
import { PenTool, Plus, X } from "lucide-react";

interface CustomWheelInputProps {
  disabled: boolean;
}

export function CustomWheelInput({ disabled }: CustomWheelInputProps) {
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
      <div className="flex items-center gap-2 border-b border-border/50 pb-4">
        <PenTool className="h-5 w-5 text-primary" />
        <h2 className="text-lg font-bold tracking-tight text-foreground">
          กำหนดรายการเอง
        </h2>
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <Label>เพิ่มตัวเลือก ({customItems.length}/30)</Label>
          <div className="flex gap-2">
            <Input
              value={draftInput}
              onChange={(e) => setDraftInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="พิมพ์ชื่ออาหาร..."
              disabled={disabled || customItems.length >= 30}
              className="flex-1"
            />
            <Button 
              onClick={handleAdd} 
              disabled={!draftInput.trim() || disabled || customItems.length >= 30}
              size="icon"
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
          {customItems.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">ยังไม่มีตัวเลือก กรุณาเพิ่มด้านบน</p>
          ) : (
            customItems.map((item, index) => (
              <div key={index} className="flex items-center justify-between bg-muted/50 p-2 px-3 rounded-md border border-border/50">
                <span className="text-sm truncate pr-2 font-medium">{item}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 text-muted-foreground hover:text-destructive shrink-0"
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