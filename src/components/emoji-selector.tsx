// src/components/emoji-selector.tsx
"use client";

import { useEmojiSystem } from "@/src/hooks/use-emoji";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { Skeleton } from "@/src/components/ui/skeleton";
import { TIERS } from "@/src/lib/emoji-utils";

export function EmojiSelector() {
  const { stats, isLoading, updateEmoji, isUpdating } = useEmojiSystem();

  if (isLoading || !stats) {
    return <Skeleton className="w-full h-32 rounded-xl" />;
  }

  const handleSelect = (emoji: string | null) => {
    if (stats.currentEmoji === emoji) return;

    // อนุญาตให้ลบป้าย (null) ได้เสมอ หรือถ้าเลือกป้าย ต้องอยู่ในลิสต์ที่ปลดล็อคแล้ว
    if (emoji === null || stats.availableEmojis.includes(emoji)) {
      updateEmoji(emoji);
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
          variant={stats.currentEmoji === null ? "default" : "outline"}
          onClick={() => handleSelect(null)}
          disabled={isUpdating}
          className="rounded-full"
        >
          🚫 ไม่ใส่ป้าย
        </Button>

        {/* Option: ป้ายตาม Tier */}
        {TIERS.filter(t => t.emoji !== null).map((tier) => {
          const isUnlocked = stats.availableEmojis.includes(tier.emoji as string);
          const isSelected = stats.currentEmoji === tier.emoji;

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

      {/* Helper Text: Next Tier */}
      {stats.nextTier && (
        <div className="mt-4 text-sm text-primary/80 font-medium bg-primary/10 py-2 px-3 rounded-lg w-max">
          อีก ฿{(stats.nextTier.min - stats.total).toLocaleString()} → ปลดล็อคป้าย {stats.nextTier.emoji} ({stats.nextTier.label})
        </div>
      )}
    </div>
  );
}