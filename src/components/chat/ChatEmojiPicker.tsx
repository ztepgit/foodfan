// src/components/chat/ChatEmojiPicker.tsx
"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import { createPortal } from "react-dom";
import { Smile, Loader2 } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { cn } from "@/lib/utils";

interface EmojiMartSelectEvent {
  native?: string;
}

export interface TextSelectionRange {
  start: number;
  end: number;
}

interface ChatEmojiPickerProps {
  onEmojiSelect: (emoji: string) => void;
  onBeforeOpen?: () => void;
  disabled?: boolean;
  className?: string;
}

interface PopoverLayout {
  top: number;
  left: number;
  maxHeight: number;
  maxWidth: number;
}

/**
 * แทรก Unicode Emoji ณ ตำแหน่ง Cursor หรือแทนที่ข้อความที่เลือกไว้
 * รองรับ Multi-code-unit Emoji (Skin Tone, ZWJ, Flag) และคืนตำแหน่ง Cursor หลัง Emoji ที่แทรก
 */
export function insertEmojiAtCursor(
  inputEl: HTMLInputElement | HTMLTextAreaElement | null,
  currentValue: string,
  emoji: string,
  savedSelection?: TextSelectionRange | null,
): { nextValue: string; nextCursorPos: number } {
  const len = currentValue.length;

  const rawStart = savedSelection?.start ?? inputEl?.selectionStart ?? len;
  const rawEnd = savedSelection?.end ?? inputEl?.selectionEnd ?? rawStart;

  const start = Math.min(Math.max(0, rawStart), len);
  const end = Math.min(Math.max(start, rawEnd), len);

  const nextValue =
    currentValue.slice(0, start) + emoji + currentValue.slice(end);
  const nextCursorPos = start + emoji.length;

  return { nextValue, nextCursorPos };
}

export function ChatEmojiPicker({
  onEmojiSelect,
  onBeforeOpen,
  disabled = false,
  className,
}: ChatEmojiPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoadingPicker, setIsLoadingPicker] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [layout, setLayout] = useState<PopoverLayout>({
    top: 0,
    left: 0,
    maxHeight: 380,
    maxWidth: 352,
  });

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const pickerHostRef = useRef<HTMLDivElement | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const onEmojiSelectRef = useRef(onEmojiSelect);

  useEffect(() => {
    onEmojiSelectRef.current = onEmojiSelect;
  }, [onEmojiSelect]);

  useEffect(() => {
    setMounted(true);
    return () => {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
      }
    };
  }, []);

  const updatePosition = useCallback(() => {
    const triggerEl = triggerRef.current;
    if (!triggerEl || typeof window === "undefined") return;

    const rect = triggerEl.getBoundingClientRect();
    const vv = window.visualViewport;
    const viewportWidth = vv?.width ?? window.innerWidth;
    const viewportHeight = vv?.height ?? window.innerHeight;
    const offsetLeft = vv?.offsetLeft ?? 0;
    const offsetTop = vv?.offsetTop ?? 0;
    const margin = 8;

    const maxWidth = Math.max(240, viewportWidth - margin * 2);

    // วัดความสูงจริงของเนื้อหา Emoji Picker
    const contentHeight =
      pickerHostRef.current?.scrollHeight ||
      popoverRef.current?.offsetHeight ||
      360;

    // คำนวณพื้นที่ว่างจริงด้านบนและด้านล่างของปุ่ม
    const spaceAbove = Math.max(0, rect.top - offsetTop - margin * 2);
    const spaceBelow = Math.max(
      0,
      offsetTop + viewportHeight - rect.bottom - margin * 2,
    );

    // แสดงเหนือปุ่มเป็นค่าเริ่มต้น หากพื้นที่ด้านบนไม่พอให้สลับลงด้านล่าง
    const minComfortableHeight = Math.min(contentHeight, 260);
    const placeAbove =
      spaceAbove >= minComfortableHeight || spaceAbove >= spaceBelow;

    const availableHeight = placeAbove ? spaceAbove : spaceBelow;
    const maxHeight = Math.max(
      160,
      Math.min(availableHeight, viewportHeight - margin * 2),
    );

    const effectiveHeight = Math.min(contentHeight, maxHeight);

    let top = placeAbove
      ? rect.top - effectiveHeight - margin
      : rect.bottom + margin;

    const minTop = offsetTop + margin;
    const maxTop = Math.max(
      minTop,
      offsetTop + viewportHeight - effectiveHeight - margin,
    );
    top = Math.min(Math.max(top, minTop), maxTop);

    const measuredWidth = popoverRef.current?.offsetWidth;
    const effectiveWidth =
      measuredWidth && measuredWidth > 0
        ? Math.min(measuredWidth, maxWidth)
        : Math.min(352, maxWidth);

    let left = rect.left;
    const minLeft = offsetLeft + margin;
    const maxLeft = Math.max(
      minLeft,
      offsetLeft + viewportWidth - effectiveWidth - margin,
    );
    left = Math.min(Math.max(left, minLeft), maxLeft);

    setLayout({ top, left, maxHeight, maxWidth });
  }, []);

  const schedulePositionUpdate = useCallback(() => {
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
    }
    rafIdRef.current = requestAnimationFrame(() => {
      rafIdRef.current = null;
      updatePosition();
    });
  }, [updatePosition]);

  // โหลด Emoji Mart v5.6.0 และ @emoji-mart/data v1.2.1 แบบ Dynamic เฉพาะฝั่ง Client เมื่อเปิด Picker
  useEffect(() => {
    if (!isOpen || !pickerHostRef.current) return;

    let cancelled = false;
    const host = pickerHostRef.current;
    host.replaceChildren();
    setIsLoadingPicker(true);

    void (async () => {
      try {
        const [{ Picker }, dataModule] = await Promise.all([
          import("emoji-mart"),
          import("@emoji-mart/data"),
        ]);

        if (cancelled || !pickerHostRef.current) return;

        const emojiData =
          "default" in dataModule ? dataModule.default : dataModule;

        const isDark =
          typeof document !== "undefined" &&
          document.documentElement.classList.contains("dark");

        const viewportWidth =
          window.visualViewport?.width ?? window.innerWidth;

        const picker = new Picker({
          data: emojiData,
          set: "native",
          theme: isDark ? "dark" : "light",
          previewPosition: "none",
          skinTonePosition: "search",
          maxFrequentRows: 2,
          perLine: viewportWidth < 380 ? 7 : 8,
          onEmojiSelect: (emojiDataEvent: EmojiMartSelectEvent) => {
            if (emojiDataEvent?.native) {
              onEmojiSelectRef.current(emojiDataEvent.native);
            }
            setIsOpen(false);
          },
        });

        host.replaceChildren(picker as unknown as Node);
        setIsLoadingPicker(false);
        schedulePositionUpdate();
      } catch (err) {
        console.error("Failed to load emoji picker:", err);
        if (!cancelled) {
          setIsLoadingPicker(false);
        }
      }
    })();

    return () => {
      cancelled = true;
      host.replaceChildren();
    };
  }, [isOpen, schedulePositionUpdate]);

  // จัดการ ResizeObserver, Viewport Resize/Scroll, Pointer Outside Click และ Escape
  useEffect(() => {
    if (!isOpen) return;

    updatePosition();

    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            schedulePositionUpdate();
          })
        : null;

    if (resizeObserver) {
      if (popoverRef.current) resizeObserver.observe(popoverRef.current);
      if (pickerHostRef.current) resizeObserver.observe(pickerHostRef.current);
    }

    const handlePointerDown = (event: PointerEvent) => {
      const path = event.composedPath ? event.composedPath() : [];
      const target = event.target as Node | null;

      const isInsideTrigger =
        triggerRef.current &&
        (path.includes(triggerRef.current) ||
          (target !== null && triggerRef.current.contains(target)));

      if (isInsideTrigger) return;

      const isInsidePopover =
        popoverRef.current &&
        (path.includes(popoverRef.current) ||
          (target !== null && popoverRef.current.contains(target)));

      if (isInsidePopover) return;

      setIsOpen(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        setIsOpen(false);
      }
    };

    const vv = window.visualViewport;
    window.addEventListener("resize", schedulePositionUpdate);
    window.addEventListener("scroll", schedulePositionUpdate, true);
    vv?.addEventListener("resize", schedulePositionUpdate);
    vv?.addEventListener("scroll", schedulePositionUpdate);
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      resizeObserver?.disconnect();
      window.removeEventListener("resize", schedulePositionUpdate);
      window.removeEventListener("scroll", schedulePositionUpdate, true);
      vv?.removeEventListener("resize", schedulePositionUpdate);
      vv?.removeEventListener("scroll", schedulePositionUpdate);
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, updatePosition, schedulePositionUpdate]);

  const handleToggle = () => {
    if (disabled) return;
    setIsOpen((prev) => {
      const next = !prev;
      if (next) {
        onBeforeOpen?.();
      }
      return next;
    });
  };

  return (
    <>
      <Button
        ref={triggerRef}
        type="button"
        variant="ghost"
        size="icon"
        disabled={disabled}
        onPointerDown={(e) => {
          // ป้องกันการแย่ง Focus จากช่องพิมพ์ข้อความขณะกดเปิด Picker
          e.preventDefault();
        }}
        onClick={handleToggle}
        aria-label="เลือกอิโมจิ"
        aria-expanded={isOpen}
        className={cn(
          "h-9 w-9 shrink-0 rounded-full text-muted-foreground hover:text-foreground",
          isOpen && "bg-muted text-foreground",
          className,
        )}
      >
        <Smile className="h-5 w-5" />
      </Button>

      {mounted &&
        isOpen &&
        createPortal(
          <div
            ref={popoverRef}
            role="dialog"
            aria-label="Emoji picker"
            style={{
              position: "fixed",
              top: layout.top,
              left: layout.left,
              maxHeight: layout.maxHeight,
              maxWidth: layout.maxWidth,
              zIndex: 100,
              overscrollBehavior: "contain",
            }}
            className="rounded-2xl border border-border bg-background shadow-2xl overflow-y-auto overflow-x-auto"
          >
            {isLoadingPicker && (
              <div className="flex h-[320px] w-[300px] max-w-full items-center justify-center text-muted-foreground">
                <Loader2 className="h-5 w-5 animate-spin" />
              </div>
            )}
            <div ref={pickerHostRef} />
          </div>,
          document.body,
        )}
    </>
  );
}