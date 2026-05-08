// src/components/emoji-selector.tsx
"use client";

import { useState } from "react";
import { useEmojiSystem } from "@/src/hooks/use-emoji";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { Skeleton } from "@/src/components/ui/skeleton";
import { TIERS } from "@/src/lib/emoji-utils";
import { Loader2 } from "lucide-react";

export function EmojiSelector() {
  const { stats, isLoading, updateEmoji, isUpdating } = useEmojiSystem();
  
  // 🌟 เพิ่ม Local State ไว้เก็บค่าที่ผู้ใช้กดเลือก แต่ยังไม่ได้เซฟ
  const [selectedEmoji, setSelectedEmoji] = useState<string | null | undefined>(undefined);

  if (isLoading || !stats) {
    return <Skeleton className="w-full h-32 rounded-xl" />;
  }

  // 🌟 ถ้ายูสเซอร์มีการคลิกเลือกป้ายใหม่ ให้แสดงผลป้ายนั้น แต่ถ้ายังไม่คลิก ให้ยึดตามค่าใน DB (stats.currentEmoji)
  const activeEmoji = selectedEmoji !== undefined ? selectedEmoji : stats.currentEmoji;
  
  // 🌟 เช็คว่ามีการเปลี่ยนป้ายหรือไม่ เพื่อใช้เปิด/ปิด ปุ่มบันทึก
  const hasChanged = selectedEmoji !== undefined && selectedEmoji !== stats.currentEmoji;

  const handleSelect = (emoji: string | null) => {
    // เก็บค่าลง state ธรรมดา ยังไม่ต้องยิง API
    if (emoji === null || stats.availableEmojis.includes(emoji)) {
      setSelectedEmoji(emoji);
    }
  };

  const handleSave = () => {
    if (hasChanged) {
      updateEmoji(activeEmoji);
      // รีเซ็ต Local State เพื่อให้ตัวแปรกลับไปยึดค่าหลักจาก DB อีกครั้ง
      setSelectedEmoji(undefined);
    }
  };

  return (
    <div className="p-5 border border-border rounded-xl bg-card space-y-4">
      <div className="flex justify-between items-start">
        <div>
          <h3 className="text-lg font-bold">ป้ายประจำตัว (Badge)</h3>
          <p className="text-sm text-muted-foreground mt-1">
            คุณสามารถเลือกป้ายใดก็ได้ที่คุณปลดล็อคแล้ว
          </p>
        </div>
        <div className="text-right">
          <p className="text-sm font-medium">ยอดเปย์: ฿{stats.total.toLocaleString()}</p>
          <Badge variant="secondary" className="mt-1">{stats.currentTier.label}</Badge>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 pt-2">
        {/* Option: ไม่มีป้าย */}
        <Button
          variant={activeEmoji === null ? "default" : "outline"}
          onClick={() => handleSelect(null)}
          disabled={isUpdating}
          className="rounded-full"
        >
          🚫 ไม่ใส่ป้าย
        </Button>

        {/* Option: ป้ายตาม Tier */}
        {TIERS.filter(t => t.emoji !== null).map((tier) => {
          const isUnlocked = stats.availableEmojis.includes(tier.emoji as string);
          // 🌟 ให้ UI ไฮไลท์ตามค่า activeEmoji ที่ดักไว้
          const isSelected = activeEmoji === tier.emoji;

          return (
            <Button
              key={tier.label}
              variant={isSelected ? "default" : "outline"}
              onClick={() => handleSelect(tier.emoji)}
              disabled={!isUnlocked || isUpdating}
              className={`rounded-full text-lg ${!isUnlocked ? "opacity-40 grayscale" : ""}`}
              title={isUnlocked ? tier.label : `ปลดล็อคที่ ฿${tier.min}`}
            >
              {tier.emoji}
            </Button>
          );
        })}
      </div>

      <div className="flex items-center justify-between pt-4 border-t border-border mt-4">
        {/* Helper Text: Next Tier */}
        <div>
          {stats.nextTier && (
            <div className="text-sm text-primary/80 font-medium bg-primary/10 py-1.5 px-3 rounded-lg w-max">
              อีก ฿{(stats.nextTier.min - stats.total).toLocaleString()} → ปลดล็อคป้าย {stats.nextTier.emoji}
            </div>
          )}
        </div>

        {/* 🌟 Option: ปุ่มบันทึก (จะกดได้ก็ต่อเมื่อมีการเปลี่ยนแปลงเท่านั้น) */}
        <Button 
          onClick={handleSave} 
          disabled={!hasChanged || isUpdating}
          className="min-w-[120px]"
        >
          {isUpdating ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              กำลังบันทึก...
            </>
          ) : (
            "บันทึกป้าย"
          )}
        </Button>
      </div>
    </div>
  );
}