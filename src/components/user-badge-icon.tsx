// src/components/user-badge-icon.tsx
import { cn } from "@/lib/utils";
import { getBadgeLabel, resolveBadgeImageSrc } from "@/lib/emoji-utils";

interface UserBadgeIconProps {
  badge: string | null | undefined;
  alt?: string;
  className?: string;
}

export function UserBadgeIcon({ badge, alt, className }: UserBadgeIconProps) {
  const src = resolveBadgeImageSrc(badge);
  if (!src) return null;

  const label = alt || getBadgeLabel(src);

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={label}
      title={label}
      loading="lazy"
      decoding="async"
      className={cn(
        "inline-block h-6 w-auto object-contain shrink-0 select-none align-middle drop-shadow-[0_1px_2px_rgba(0,0,0,0.22)]",
        className,
      )}
    />
  );
}