// src/components/emoji-selector.tsx
"use client";

import { useState, useEffect } from "react";
import { useEmojiSystem } from "@/src/hooks/use-emoji";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { Skeleton } from "@/src/components/ui/skeleton";
import { TIERS } from "@/src/lib/emoji-utils";
import { Loader2 } from "lucide-react";

export function EmojiSelector() {
  const { stats, isLoading, updateEmoji, isUpdating } = useEmojiSystem();

  const [selectedEmoji, setSelectedEmoji] = useState<string | null>(null);

  useEffect(() => {
    if (stats?.currentEmoji !== undefined) {
      setSelectedEmoji(stats.currentEmoji);
    }
  }, [stats?.currentEmoji]);

  if (isLoading || !stats) {
    return <Skeleton className="w-full h-32 rounded-xl" />;
  }

  const handleSelect = (emoji: string | null) => {
    if (emoji === null || stats.availableEmojis.includes(emoji)) {
      setSelectedEmoji(emoji);
    }
  };

  const handleSubmit = async () => {
    if (selectedEmoji === stats.currentEmoji) return;
    await updateEmoji(selectedEmoji);
  };

  const hasChanged = selectedEmoji !== stats.currentEmoji;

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
          type="button" // 🌟 บังคับไม่ให้เป็น submit
          variant={selectedEmoji === null ? "default" : "outline"}
          onClick={(e) => {
            e.preventDefault(); // 🌟 กันไม่ให้ยิง submit
            e.stopPropagation(); // 🌟 กันไม่ให้ event เด้งไปหา form ตัวแม่
            handleSelect(null);
          }}
          disabled={isUpdating}
          className="rounded-full"
        >
          🚫 ไม่ใส่ป้าย
        </Button>

        {/* Option: ป้ายตาม Tier */}
        {TIERS.filter(t => t.emoji !== null).map((tier) => {
          const isUnlocked = stats.availableEmojis.includes(tier.emoji as string);
          const isSelected = selectedEmoji === tier.emoji;

          return (
            <Button
              key={tier.label}
              type="button" // 🌟 บังคับไม่ให้เป็น submit
              variant={isSelected ? "default" : "outline"}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                handleSelect(tier.emoji);
              }}
              disabled={!isUnlocked || isUpdating}
              className={`rounded-full text-lg ${!isUnlocked ? "opacity-40 grayscale" : ""}`}
              title={isUnlocked ? tier.label : `ปลดล็อคที่ ฿${tier.min}`}
            >
              {tier.emoji}
            </Button>
          );
        })}
      </div>

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-4 border-t border-border mt-4">
        {/* Helper Text: Next Tier */}
        <div>
          {stats.nextTier && (
            <div className="text-sm text-primary/80 font-medium bg-primary/10 py-2 px-3 rounded-lg w-max">
              อีก ฿{(stats.nextTier.min - stats.total).toLocaleString()} → ปลดล็อคป้าย {stats.nextTier.emoji} ({stats.nextTier.label})
            </div>
          )}
        </div>

        {/* Option: ปุ่มบันทึก */}
        <Button
          type="button" // 🌟 บังคับไม่ให้เป็น submit
          onClick={async (e) => {
            e.preventDefault();
            e.stopPropagation();
            await handleSubmit(); // อัปเดต DB ตรงนี้จุดเดียว
          }}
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