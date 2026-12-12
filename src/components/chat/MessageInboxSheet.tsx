// src/components/chat/MessageInboxSheet.tsx
"use client";

import { useState, useMemo, useEffect } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/src/components/ui/sheet";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { ScrollArea } from "@/src/components/ui/scroll-area";
import { Badge } from "@/src/components/ui/badge";
import { MessageSquare, AlertCircle, X, Search, Loader2 } from "lucide-react";
import { useI18n } from "@/src/i18n/context";
import { useAuth } from "@/src/providers/auth-provider";
import {
  useConversations,
  useHideConversation,
} from "@/hooks/use-chat-queries";
import { useChat } from "@/src/components/chat/ChatProvider";
import {
  FOODFAN_SEARCH_MIN_LENGTH,
  isValidFoodfanIdSearchQuery,
  normalizeFoodfanIdSearch,
} from "@/lib/validations/foodfan-id";
import type { UserSearchResultItem } from "@/src/app/api/users/search/route";

function formatConversationTime(
  isoString: string | null,
  language: string,
): string {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";

  const now = new Date();
  const isToday =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();

  const locale = language === "th" ? "th-TH" : "en-US";
  if (isToday) {
    return date.toLocaleTimeString(locale, {
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  return date.toLocaleDateString(locale, {
    day: "numeric",
    month: "short",
  });
}

export function MessageInboxSheet() {
  const { t, language } = useI18n();
  const { user } = useAuth();
  const { openChatWith, activeRoom, closeChat } = useChat();

  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<UserSearchResultItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState(false);
  const [searchRetryNonce, setSearchRetryNonce] = useState(0);

  const {
    data: conversations = [],
    isLoading,
    isError,
    refetch,
  } = useConversations(Boolean(user));

  const { mutate: hideConversation } = useHideConversation();

  const totalUnread = useMemo(
    () => conversations.reduce((sum, item) => sum + (item.unreadCount || 0), 0),
    [conversations],
  );

  const trimmedSearch = searchQuery.trim();
  const normalizedSearch = useMemo(
    () => normalizeFoodfanIdSearch(searchQuery),
    [searchQuery],
  );
  const isSearchMode = trimmedSearch.length > 0;
  const isSearchQueryValid = isValidFoodfanIdSearchQuery(normalizedSearch);

  useEffect(() => {
    if (!user || !isSearchMode || !isSearchQueryValid) {
      setSearchResults([]);
      setIsSearching(false);
      setSearchError(false);
      return;
    }

    const controller = new AbortController();
    setIsSearching(true);
    setSearchError(false);

    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/users/search?q=${encodeURIComponent(normalizedSearch)}`,
          { signal: controller.signal },
        );
        if (!res.ok) {
          throw new Error("Search failed");
        }
        const data = (await res.json()) as { results?: UserSearchResultItem[] };
        if (!controller.signal.aborted) {
          setSearchResults(data.results ?? []);
          setIsSearching(false);
        }
      } catch (err: unknown) {
        if (controller.signal.aborted) return;
        console.error("Search people error:", err);
        setSearchError(true);
        setIsSearching(false);
      }
    }, 350);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [user, isSearchMode, isSearchQueryValid, normalizedSearch, searchRetryNonce]);

  // วางเงื่อนไข return null หลัง Hooks ทั้งหมดเสมอ
  if (!user) return null;

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="gap-2 relative"
          aria-label={t("nav.inbox")}
        >
          <MessageSquare className="h-4 w-4 text-primary" />
          <span className="hidden sm:inline">{t("nav.inbox")}</span>
          {totalUnread > 0 && (
            <Badge className="h-5 min-w-5 px-1.5 text-[11px] font-bold bg-primary text-primary-foreground rounded-full flex items-center justify-center">
              {totalUnread > 99 ? "99+" : totalUnread}
            </Badge>
          )}
        </Button>
      </SheetTrigger>

      <SheetContent
        side="right"
        className="w-full sm:max-w-md p-0 flex flex-col border-border/50"
      >
        <SheetHeader className="p-5 pb-4 border-b border-border/50 shrink-0 space-y-3">
          <SheetTitle className="flex items-center gap-2 text-xl font-bold">
            <MessageSquare className="h-5 w-5 text-primary" />
            <span>{t("inbox.title")}</span>
            {totalUnread > 0 && (
              <Badge variant="secondary" className="ml-1">
                {totalUnread}
              </Badge>
            )}
          </SheetTitle>

          {/* Search People by Foodfan ID */}
          <div className="relative">
            <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t("inbox.searchPlaceholder")}
              aria-label={t("inbox.searchPlaceholder")}
              autoComplete="off"
              className="pl-9 pr-8 h-9 text-sm bg-muted/50"
            />
            {isSearchMode && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label={t("inbox.clearSearch")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </SheetHeader>

        <ScrollArea className="flex-1">
          <div className="p-3 space-y-1">
            {isSearchMode ? (
              <>
                {normalizedSearch.length < FOODFAN_SEARCH_MIN_LENGTH && (
                  <div className="py-10 px-4 text-center text-xs text-muted-foreground">
                    {t("inbox.searchMinChars").replace(
                      "{min}",
                      String(FOODFAN_SEARCH_MIN_LENGTH),
                    )}
                  </div>
                )}

                {normalizedSearch.length >= FOODFAN_SEARCH_MIN_LENGTH &&
                  !isSearchQueryValid && (
                    <div className="py-12 px-4 flex flex-col items-center justify-center text-center text-muted-foreground gap-1.5">
                      <Search className="h-8 w-8 opacity-40 mb-1" />
                      <p className="text-sm font-medium text-foreground">
                        {t("inbox.searchEmpty")}
                      </p>
                      <p className="text-xs max-w-[260px]">
                        {t("inbox.searchEmptyHint")}
                      </p>
                    </div>
                  )}

                {isSearchQueryValid && isSearching && (
                  <div className="py-10 flex flex-col items-center justify-center text-muted-foreground gap-2">
                    <Loader2 className="h-5 w-5 animate-spin text-primary" />
                    <p className="text-xs">{t("inbox.searching")}</p>
                  </div>
                )}

                {isSearchQueryValid && !isSearching && searchError && (
                  <div className="py-10 px-4 flex flex-col items-center justify-center text-center gap-2.5 text-destructive">
                    <AlertCircle className="h-7 w-7 opacity-80" />
                    <p className="text-sm font-medium">
                      {t("inbox.searchError")}
                    </p>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setSearchRetryNonce((n) => n + 1)}
                    >
                      {t("inbox.retry")}
                    </Button>
                  </div>
                )}

                {isSearchQueryValid &&
                  !isSearching &&
                  !searchError &&
                  searchResults.length === 0 && (
                    <div className="py-12 px-4 flex flex-col items-center justify-center text-center text-muted-foreground gap-1.5">
                      <Search className="h-8 w-8 opacity-40 mb-1" />
                      <p className="text-sm font-medium text-foreground">
                        {t("inbox.searchEmpty")}
                      </p>
                      <p className="text-xs max-w-[260px]">
                        {t("inbox.searchEmptyHint")}
                      </p>
                    </div>
                  )}

                {isSearchQueryValid &&
                  !isSearching &&
                  !searchError &&
                  searchResults.map((person) => (
                    <button
                      key={person.userId}
                      type="button"
                      onClick={async () => {
                        setIsOpen(false);
                        setSearchQuery("");
                        await openChatWith(
                          person.userId,
                          person.displayName,
                          person.avatarUrl,
                        );
                      }}
                      className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-muted/60 transition-colors cursor-pointer"
                    >
                      <div className="h-11 w-11 rounded-full bg-muted flex items-center justify-center overflow-hidden shrink-0 border border-border/50 font-bold text-sm text-foreground">
                        {person.avatarUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={person.avatarUrl}
                            alt={person.displayName}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span>
                            {person.displayName.charAt(0).toUpperCase()}
                          </span>
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {person.displayName}
                        </p>
                        <p className="truncate text-xs font-mono text-orange-600 dark:text-orange-400">
                          @{person.foodfanId}
                        </p>
                      </div>
                    </button>
                  ))}
              </>
            ) : (
              <>
                {/* Loading State */}
                {isLoading && (
                  <div className="space-y-2 p-2">
                    {Array.from({ length: 4 }).map((_, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-3 rounded-xl p-3 animate-pulse"
                      >
                        <div className="h-11 w-11 rounded-full bg-muted shrink-0" />
                        <div className="flex-1 space-y-2">
                          <div className="h-4 w-1/3 rounded bg-muted" />
                          <div className="h-3 w-2/3 rounded bg-muted" />
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Error State */}
                {!isLoading && isError && (
                  <div className="py-12 px-4 flex flex-col items-center justify-center text-center gap-3 text-destructive">
                    <AlertCircle className="h-8 w-8 opacity-80" />
                    <p className="text-sm font-medium">{t("inbox.error")}</p>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => refetch()}
                    >
                      {t("inbox.retry")}
                    </Button>
                  </div>
                )}

                {/* Empty State */}
                {!isLoading && !isError && conversations.length === 0 && (
                  <div className="py-16 px-4 flex flex-col items-center justify-center text-center text-muted-foreground gap-2">
                    <MessageSquare className="h-10 w-10 opacity-40 mb-1" />
                    <p className="text-sm font-medium text-foreground">
                      {t("inbox.empty")}
                    </p>
                    <p className="text-xs max-w-[260px]">
                      {t("inbox.emptyHint")}
                    </p>
                  </div>
                )}

                {/* Conversation List */}
                {!isLoading &&
                  !isError &&
                  conversations.map((item) => {
                    const isUnread = item.unreadCount > 0;
                    const isActive = activeRoom?.id === item.roomId;

                    return (
                      <div
                        key={item.roomId}
                        className={`group w-full flex items-center gap-3 rounded-xl px-3 py-3 transition-colors ${
                          isActive
                            ? "bg-primary/10 border border-primary/20"
                            : isUnread
                              ? "bg-secondary/10 hover:bg-secondary/15"
                              : "hover:bg-muted/60"
                        }`}
                      >
                        {/* Open Conversation Button */}
                        <button
                          type="button"
                          onClick={async () => {
                            setIsOpen(false);
                            await openChatWith(
                              item.partnerId,
                              item.partnerName,
                              item.partnerAvatar,
                            );
                          }}
                          aria-label={`${t("inbox.openConversation")} ${item.partnerName || "Anonymous"}`}
                          className="flex flex-1 min-w-0 items-center gap-3 text-left cursor-pointer"
                        >
                          {/* Avatar */}
                          <div className="h-11 w-11 rounded-full bg-muted flex items-center justify-center overflow-hidden shrink-0 border border-border/50 font-bold text-sm text-foreground">
                            {item.partnerAvatar ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={item.partnerAvatar}
                                alt={item.partnerName}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <span>
                                {item.partnerName
                                  ? item.partnerName.charAt(0).toUpperCase()
                                  : "?"}
                              </span>
                            )}
                          </div>

                          {/* Content */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <p
                                className={`truncate text-sm ${
                                  isUnread
                                    ? "font-bold text-foreground"
                                    : "font-medium text-foreground"
                                }`}
                              >
                                {item.partnerName || "Anonymous"}
                              </p>

                              {item.lastMessageAt && (
                                <span
                                  className={`text-[11px] shrink-0 ${
                                    isUnread
                                      ? "font-semibold text-primary"
                                      : "text-muted-foreground"
                                  }`}
                                >
                                  {formatConversationTime(
                                    item.lastMessageAt,
                                    language,
                                  )}
                                </span>
                              )}
                            </div>

                            <div className="flex items-center justify-between gap-2 mt-0.5">
                              <p
                                className={`truncate text-xs ${
                                  isUnread
                                    ? "font-medium text-foreground"
                                    : "text-muted-foreground"
                                }`}
                              >
                                {item.lastMessage ?? t("inbox.noMessages")}
                              </p>

                              {isUnread && (
                                <Badge className="h-5 min-w-5 px-1.5 text-[11px] font-bold bg-primary text-primary-foreground rounded-full shrink-0 flex items-center justify-center">
                                  {item.unreadCount > 99
                                    ? "99+"
                                    : item.unreadCount}
                                </Badge>
                              )}
                            </div>
                          </div>
                        </button>

                        {/* Hide Conversation Button */}
                        <button
                          type="button"
                          onClick={() => {
                            if (activeRoom?.id === item.roomId) {
                              closeChat();
                            }

                            hideConversation(item.roomId);
                          }}
                          aria-label={t("inbox.closeConversation")}
                          title={t("inbox.closeConversation")}
                          className="h-7 w-7 rounded-full flex items-center justify-center shrink-0 text-muted-foreground hover:text-foreground hover:bg-muted transition-opacity opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    );
                  })}
              </>
            )}
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}