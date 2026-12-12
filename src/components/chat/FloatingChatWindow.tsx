// src/components/chat/FloatingChatWindow.tsx
"use client";

import React, { useRef, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useChat } from "./ChatProvider";
import {
  useChatMessages,
  usePartnerLastReadAt,
} from "@/hooks/use-chat-queries";
import { useI18n } from "@/src/i18n/context";
import { useAuth } from "@/src/providers/auth-provider";
import { useToast } from "@/hooks/use-toast";
import { Loader2, MessageSquare, AlertCircle } from "lucide-react";

const BANGKOK_TIMEZONE = "Asia/Bangkok";
const THAI_SHORT_WEEKDAYS = [
  "อา.",
  "จ.",
  "อ.",
  "พ.",
  "พฤ.",
  "ศ.",
  "ส.",
] as const;

function getBangkokDateParts(date: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: BANGKOK_TIMEZONE,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    weekday: "short",
  }).formatToParts(date);

  const year = Number(parts.find((p) => p.type === "year")?.value ?? 0);
  const month = Number(parts.find((p) => p.type === "month")?.value ?? 0);
  const day = Number(parts.find((p) => p.type === "day")?.value ?? 0);
  const weekdayShort = parts.find((p) => p.type === "weekday")?.value ?? "Sun";

  const weekdayIndexMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };

  return {
    year,
    month,
    day,
    weekdayIndex: weekdayIndexMap[weekdayShort] ?? 0,
    dayKey: `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
  };
}

function formatDateSeparator(
  isoOrDate: string | Date,
  language: string,
): string {
  const date = new Date(isoOrDate);
  if (Number.isNaN(date.getTime())) return "";

  const msgParts = getBangkokDateParts(date);
  const nowParts = getBangkokDateParts(new Date());
  const isSameYear = msgParts.year === nowParts.year;

  if (language === "th") {
    const weekday = THAI_SHORT_WEEKDAYS[msgParts.weekdayIndex];
    const monthShort = new Intl.DateTimeFormat("th-TH", {
      timeZone: BANGKOK_TIMEZONE,
      month: "short",
    }).format(date);

    if (isSameYear) {
      return `${weekday} ${msgParts.day} ${monthShort}`;
    }

    const yearTh = new Intl.DateTimeFormat("th-TH", {
      timeZone: BANGKOK_TIMEZONE,
      year: "numeric",
    }).format(date);

    return `${weekday} ${msgParts.day} ${monthShort} ${yearTh}`;
  }

  return new Intl.DateTimeFormat("en-US", {
    timeZone: BANGKOK_TIMEZONE,
    weekday: "short",
    day: "numeric",
    month: "short",
    ...(isSameYear ? {} : { year: "numeric" }),
  }).format(date);
}

function formatMessageTime(isoOrDate: string | Date | undefined): string {
  if (!isoOrDate) return "";
  const date = new Date(isoOrDate);
  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat("en-GB", {
    timeZone: BANGKOK_TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
}

export function FloatingChatWindow() {
  const {
    isChatOpen,
    activeRoom,
    currentUserId,
    isOpeningRoom,
    minimizeChat,
    restoreChat,
    closeChat,
    sendMessage,
  } = useChat();

  const { t, language } = useI18n();
  const { supabase } = useAuth();
  const { toast } = useToast();
  const router = useRouter();

  const [inputText, setInputText] = useState("");
  const [isCheckingProfile, setIsCheckingProfile] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // 🌟 ใช้ TanStack Query ดึงข้อความ
  const {
    data: chatMessages = [],
    isLoading,
    isError,
    refetch,
  } = useChatMessages(activeRoom?.id);
  const { data: partnerLastReadAt } = usePartnerLastReadAt(activeRoom?.id);
  const partnerLastReadTime = partnerLastReadAt
    ? new Date(partnerLastReadAt).getTime()
    : null;

  useEffect(() => {
    setInputText("");
  }, [activeRoom?.id]);

  useEffect(() => {
    if (isChatOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [chatMessages, isChatOpen]);

  const isInputDisabled =
    isOpeningRoom || isLoading || isError || !activeRoom?.id;
  const partnerAvatarUrl = activeRoom?.partnerAvatar?.trim() || null;

  const handleOpenPartnerProfile = async () => {
    const partnerId = activeRoom?.partnerId;
    if (!partnerId || isOpeningRoom || isCheckingProfile) return;

    setIsCheckingProfile(true);
    try {
      const { data, error } = await supabase
        .from("user_profiles")
        .select("foodfan_id")
        .eq("user_id", partnerId)
        .maybeSingle();

      if (error) {
        throw error;
      }

      const foodfanId = data?.foodfan_id?.trim();
      if (foodfanId) {
        minimizeChat();
        router.push(`/profile/${encodeURIComponent(foodfanId)}`);
      } else {
        toast({
          title: "บัญชีนี้ยังไม่ได้สร้างโปรไฟล์สาธารณะ",
          variant: "destructive",
        });
      }
    } catch (err) {
      console.error("Error fetching partner foodfan_id:", err);
      toast({
        title: "บัญชีนี้ยังไม่ได้สร้างโปรไฟล์สาธารณะ",
        variant: "destructive",
      });
    } finally {
      setIsCheckingProfile(false);
    }
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || isInputDisabled) return;
    sendMessage(inputText);
    setInputText("");
  };

  // ไม่มีห้องแชทให้ทำงานเลย
  if (!isChatOpen && !activeRoom && !isOpeningRoom) return null;

  return (
    <>
      {/* State: ย่อส่วนเป็นปุ่ม (Minimized) */}
      {!isChatOpen && activeRoom && (
        <button
          onClick={restoreChat}
          className="fixed bottom-4 right-4 bg-primary text-primary-foreground rounded-full p-4 shadow-lg hover:brightness-110 transition z-50 flex items-center gap-3"
        >
          <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center font-bold overflow-hidden shrink-0">
            {partnerAvatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={partnerAvatarUrl}
                alt={activeRoom.partnerName}
                className="w-full h-full object-cover"
              />
            ) : (
              activeRoom.partnerName.charAt(0).toUpperCase()
            )}
          </div>
          <span className="font-semibold pr-2">Chat</span>
        </button>
      )}

      {/* State: เปิดหน้าต่างแชท (Maximized) */}
      {isChatOpen && (
        <div className="fixed bottom-4 right-4 w-full max-w-[350px] h-[500px] max-h-[80vh] bg-card border border-border rounded-xl shadow-2xl flex flex-col z-50 overflow-hidden">
          {/* Header */}
          <div className="p-3 bg-primary text-primary-foreground flex justify-between items-center shadow-sm z-10 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              {/* Avatar: กดเพื่อไปหน้าโปรไฟล์สาธารณะของคู่สนทนา */}
              <button
                type="button"
                onClick={handleOpenPartnerProfile}
                disabled={
                  isOpeningRoom || !activeRoom?.partnerId || isCheckingProfile
                }
                title="ดูโปรไฟล์สาธารณะ"
                aria-label={`ดูโปรไฟล์ของ ${activeRoom?.partnerName || "คู่สนทนา"}`}
                className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center font-bold shrink-0 overflow-hidden cursor-pointer hover:ring-2 hover:ring-white/60 transition disabled:cursor-default disabled:hover:ring-0"
              >
                {partnerAvatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={partnerAvatarUrl}
                    alt={activeRoom?.partnerName || "Partner avatar"}
                    className="w-full h-full object-cover"
                  />
                ) : activeRoom?.partnerName ? (
                  activeRoom.partnerName.charAt(0).toUpperCase()
                ) : (
                  "?"
                )}
              </button>

              {/* ชื่อคู่สนทนา: กดเพื่อไปหน้าโปรไฟล์สาธารณะ */}
              {isOpeningRoom ? (
                <h3 className="font-semibold truncate">Starting chat...</h3>
              ) : (
                <button
                  type="button"
                  onClick={handleOpenPartnerProfile}
                  disabled={!activeRoom?.partnerId || isCheckingProfile}
                  title="ดูโปรไฟล์สาธารณะ"
                  className="min-w-0 text-left font-semibold truncate cursor-pointer hover:underline disabled:cursor-default disabled:no-underline"
                >
                  {activeRoom?.partnerName}
                </button>
              )}
            </div>

            <div className="flex gap-1 shrink-0 ml-2">
              <button
                onClick={minimizeChat}
                className="hover:bg-white/10 rounded px-2 py-1 transition"
                title="Minimize"
              >
                —
              </button>
              <button
                onClick={closeChat}
                className="hover:bg-white/10 rounded px-2 py-1 transition"
                title="Close"
              >
                ✕
              </button>
            </div>
          </div>

          {/* Body: Area */}
          <div className="flex-1 overflow-y-auto p-4 flex flex-col bg-muted/30">
            {/* สถานะ 1: กำลังสร้างห้อง */}
            {isOpeningRoom && (
              <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground gap-2">
                <Loader2 className="w-6 h-6 animate-spin" />
                <p className="text-sm">Preparing room...</p>
              </div>
            )}

            {/* สถานะ 2: สร้างห้องสำเร็จ แต่กำลังโหลดข้อความเก่า */}
            {!isOpeningRoom && activeRoom && isLoading && (
              <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground gap-2">
                <Loader2 className="w-6 h-6 animate-spin" />
                <p className="text-sm">Loading history...</p>
              </div>
            )}

            {/* สถานะ 3: โหลดข้อมูลล้มเหลว */}
            {!isOpeningRoom && activeRoom && isError && (
              <div className="flex-1 flex flex-col items-center justify-center text-destructive gap-3 text-center p-4">
                <AlertCircle className="w-8 h-8 opacity-80" />
                <p className="text-sm font-medium">Failed to load messages</p>
                <button
                  onClick={() => refetch()}
                  className="mt-2 text-xs bg-secondary text-secondary-foreground px-3 py-1.5 rounded-full hover:brightness-110"
                >
                  Try Again
                </button>
              </div>
            )}

            {/* สถานะ 4: โหลดสำเร็จ แสดงข้อความ */}
            {!isOpeningRoom && activeRoom && !isLoading && !isError && (
              <div className="flex flex-col gap-3 min-h-full justify-end">
                {chatMessages.length === 0 ? (
                  <div className="flex flex-col items-center text-muted-foreground my-auto opacity-70">
                    <MessageSquare className="w-10 h-10 mb-2" />
                    <p className="text-sm">
                      Say hello to {activeRoom.partnerName}!
                    </p>
                  </div>
                ) : (
                  chatMessages.map((msg, idx) => {
                    const isMe = msg.senderId === currentUserId;
                    const msgDate = msg.createdAt
                      ? new Date(msg.createdAt)
                      : null;
                    const isValidDate = Boolean(
                      msgDate && !Number.isNaN(msgDate.getTime()),
                    );

                    const currentDayKey =
                      isValidDate && msgDate
                        ? getBangkokDateParts(msgDate).dayKey
                        : null;
                    const prevMsg = idx > 0 ? chatMessages[idx - 1] : null;
                    const prevDate = prevMsg?.createdAt
                      ? new Date(prevMsg.createdAt)
                      : null;
                    const prevDayKey =
                      prevDate && !Number.isNaN(prevDate.getTime())
                        ? getBangkokDateParts(prevDate).dayKey
                        : null;

                    const showDateSeparator =
                      Boolean(currentDayKey) && currentDayKey !== prevDayKey;
                    const messageTimeText = formatMessageTime(msg.createdAt);
                    const isRead = Boolean(
                      isMe &&
                        isValidDate &&
                        msgDate &&
                        partnerLastReadTime !== null &&
                        !Number.isNaN(partnerLastReadTime) &&
                        msgDate.getTime() <= partnerLastReadTime,
                    );
                    return (
                      <React.Fragment key={msg.id}>
                        {showDateSeparator && msg.createdAt && (
                          <div className="self-center my-1 px-3 py-0.5 rounded-full bg-muted text-[11px] font-medium text-muted-foreground">
                            {formatDateSeparator(msg.createdAt, language)}
                          </div>
                        )}

                        <div
                          className={`flex flex-col max-w-[85%] ${
                            isMe
                              ? "self-end items-end"
                              : "self-start items-start"
                          }`}
                        >
                          <div
                            className={`rounded-2xl px-3.5 py-2 text-sm ${
                              isMe
                                ? "bg-primary text-primary-foreground rounded-br-sm"
                                : "bg-card border border-border/50 text-foreground rounded-bl-sm shadow-sm"
                            }`}
                          >
                            <p className="break-words leading-relaxed whitespace-pre-wrap">
                              {msg.content}
                            </p>
                          </div>

                          {(messageTimeText || isRead) && (
                            <div className="flex items-center gap-1.5 mt-1 px-1 text-[10px] text-muted-foreground">
                              {isMe && isRead && (
                                <span className="font-medium text-primary">
                                  {t("chat.read")}
                                </span>
                              )}
                              {messageTimeText && (
                                <span>{messageTimeText}</span>
                              )}
                            </div>
                          )}
                        </div>
                      </React.Fragment>
                    );
                  })
                )}
                <div ref={messagesEndRef} className="h-px w-full" />
              </div>
            )}
          </div>

          {/* Input Area */}
          <div className="p-3 bg-card border-t border-border shrink-0">
            <form onSubmit={handleSend} className="flex gap-2 relative">
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                disabled={isInputDisabled}
                className="flex-1 bg-muted border border-border/50 rounded-full pl-4 pr-16 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary focus:bg-card transition-colors disabled:opacity-50"
                placeholder="Message..."
                autoComplete="off"
              />
              <button
                type="submit"
                disabled={!inputText.trim() || isInputDisabled}
                className="absolute right-1 top-1 bottom-1 bg-primary text-primary-foreground px-4 rounded-full text-xs font-semibold hover:brightness-110 transition disabled:opacity-50"
              >
                Send
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}