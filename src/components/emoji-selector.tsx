// src/components/emoji-selector.tsx
"use client";

import { useEmojiSystem } from "@/hooks/use-emoji";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { Skeleton } from "@/src/components/ui/skeleton";
import { TIERS, resolveBadgeImageSrc } from "@/lib/emoji-utils";
import { UserBadgeIcon } from "@/src/components/user-badge-icon";
import { cn } from "@/lib/utils";

interface EmojiSelectorProps {
  value: string | null;
  onChange: (emoji: string | null) => void;
}

export function EmojiSelector({ value, onChange }: EmojiSelectorProps) {
  const { stats, isLoading } = useEmojiSystem();

  if (isLoading || !stats) {
    return <Skeleton className="w-full h-32 rounded-xl" />;
  }

  const normalizedValue = resolveBadgeImageSrc(value);

  const handleSelect = (emoji: string | null) => {
    if (emoji === null || stats.availableEmojis.includes(emoji)) {
      onChange(emoji);
    }
  };

  return (
    <div className="p-5 border border-border rounded-xl bg-card space-y-4">
      <div className="flex justify-between items-start gap-3">
        <div>
          <h3 className="text-lg font-bold">ป้ายประจำตัว (Badge)</h3>
          <p className="text-sm text-muted-foreground mt-1">
            คุณสามารถเลือกป้ายใดก็ได้ที่คุณปลดล็อคแล้ว
          </p>
        </div>
        <div className="text-right shrink-0">
          <p className="text-sm font-medium">
            ยอดเปย์: ฿{stats.total.toLocaleString()}
          </p>
          <Badge variant="secondary" className="mt-1">
            {stats.currentTier.label}
          </Badge>
        </div>
      </div>

      <div className="flex flex-wrap gap-2.5 pt-2">
        <Button
          type="button"
          variant={normalizedValue === null ? "default" : "outline"}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            handleSelect(null);
          }}
          className="rounded-full h-11 px-4 gap-2"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/prohibited-sign.webp"
            alt="ไม่ใส่ป้าย"
            className="h-5 w-5 object-contain shrink-0 select-none"
          />
          <span>ไม่ใส่ป้าย</span>
        </Button>

        {TIERS.filter((t) => t.emoji !== null).map((tier) => {
          const badgeSrc = tier.emoji as string;
          const isUnlocked = stats.availableEmojis.includes(badgeSrc);
          const isSelected = normalizedValue === badgeSrc;

          return (
            <Button
              key={tier.label}
              type="button"
              variant={isSelected ? "default" : "outline"}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                handleSelect(badgeSrc);
              }}
              disabled={!isUnlocked}
              className={cn(
                "rounded-full h-11 px-3.5 gap-2",
                isUnlocked
                  ? "transition-transform hover:scale-105"
                  : "disabled:opacity-100 bg-muted/80 border-border text-muted-foreground/60 shadow-none",
              )}
              title={
                isUnlocked
                  ? `${tier.label} (฿${tier.min.toLocaleString()})`
                  : `ปลดล็อคที่ ฿${tier.min.toLocaleString()}`
              }
            >
              <UserBadgeIcon
                badge={badgeSrc}
                alt={tier.label}
                className="h-6 w-auto opacity-100"
              />
              <span
                className={cn(
                  "text-xs font-semibold",
                  !isUnlocked && "text-muted-foreground/60",
                )}
              >
                ฿{tier.min.toLocaleString()}
              </span>
            </Button>
          );
        })}
      </div>

      {stats.nextTier && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-border mt-4">
          <div className="flex-1 min-w-0">
            <div className="inline-flex flex-wrap items-center gap-1.5 text-sm text-primary/90 font-medium bg-primary/10 py-1.5 px-3 rounded-lg max-w-full break-words">
              <span>
                อีก ฿{(stats.nextTier.min - stats.total).toLocaleString()} →
                ปลดล็อคป้าย
              </span>
              <UserBadgeIcon
                badge={stats.nextTier.emoji}
                alt={stats.nextTier.label}
                className="h-5 w-auto"
              />
              <span>({stats.nextTier.label})</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}