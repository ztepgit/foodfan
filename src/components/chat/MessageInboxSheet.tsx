// src/components/chat/MessageInboxSheet.tsx
"use client";

import { useState, useMemo, useEffect, useRef } from "react";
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
import {
  MessageSquare,
  AlertCircle,
  X,
  Search,
  Loader2,
  User,
  AtSign,
} from "lucide-react";
import { useI18n } from "@/src/i18n/context";
import { useAuth } from "@/src/providers/auth-provider";
import {
  useConversations,
  useHideConversation,
} from "@/hooks/use-chat-queries";
import { useChat } from "@/src/components/chat/ChatProvider";
import { UserBadgeIcon } from "@/src/components/user-badge-icon";
import {
  FOODFAN_SEARCH_MIN_LENGTH,
  isValidFoodfanIdSearchQuery,
  normalizeFoodfanIdSearch,
} from "@/lib/validations/foodfan-id";
import type { UserSearchResultItem } from "@/src/app/api/users/search/route";

export type FriendSearchType = "name" | "id";

interface SubmittedFriendSearch {
  query: string;
  type: FriendSearchType;
}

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
  const { user, supabase } = useAuth();
  const { openChatWith, activeRoom, closeChat } = useChat();

  const [isOpen, setIsOpen] = useState(false);
  const [searchType, setSearchType] = useState<FriendSearchType>("name");
  const [searchQuery, setSearchQuery] = useState("");
  const [submittedSearch, setSubmittedSearch] =
    useState<SubmittedFriendSearch | null>(null);
  const [searchResults, setSearchResults] = useState<UserSearchResultItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState(false);
  const [searchRetryNonce, setSearchRetryNonce] = useState(0);
  const [badgeByUserId, setBadgeByUserId] = useState<
    Record<string, string | null>
  >({});

  const fetchedBadgeIdsRef = useRef<Set<string>>(new Set());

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

  const isSearchMode = Boolean(
    submittedSearch && submittedSearch.query.length > 0,
  );

  const isSubmittedQueryTooShort = Boolean(
    submittedSearch &&
      submittedSearch.query.length < FOODFAN_SEARCH_MIN_LENGTH,
  );

  const isSubmittedQueryValid = useMemo(() => {
    if (!submittedSearch) return false;
    if (submittedSearch.query.length < FOODFAN_SEARCH_MIN_LENGTH) return false;
    if (submittedSearch.type === "id") {
      return isValidFoodfanIdSearchQuery(submittedSearch.query);
    }
    return true;
  }, [submittedSearch]);

  useEffect(() => {
    if (!isOpen || !user) return;

    const candidateIds = new Set<string>();
    for (const item of conversations) {
      const itemWithEmoji = item as typeof item & {
        partnerEmoji?: string | null;
        emoji?: string | null;
      };
      if (
        item.partnerId &&
        itemWithEmoji.partnerEmoji === undefined &&
        itemWithEmoji.emoji === undefined
      ) {
        candidateIds.add(item.partnerId);
      }
    }
    for (const person of searchResults) {
      const personWithEmoji = person as UserSearchResultItem & {
        emoji?: string | null;
      };
      if (person.userId && personWithEmoji.emoji === undefined) {
        candidateIds.add(person.userId);
      }
    }

    const idsToFetch = Array.from(candidateIds).filter(
      (id) => !fetchedBadgeIdsRef.current.has(id),
    );
    if (idsToFetch.length === 0) return;

    idsToFetch.forEach((id) => fetchedBadgeIdsRef.current.add(id));
    let isCancelled = false;

    const fetchBadges = async () => {
      const { data, error } = await supabase
        .from("users")
        .select("id, emoji")
        .in("id", idsToFetch);

      if (isCancelled) return;

      if (error) {
        idsToFetch.forEach((id) => fetchedBadgeIdsRef.current.delete(id));
        return;
      }

      if (data) {
        setBadgeByUserId((prev) => {
          const next = { ...prev };
          for (const row of data) {
            next[row.id] = row.emoji ?? null;
          }
          return next;
        });
      }
    };

    void fetchBadges();

    return () => {
      isCancelled = true;
    };
  }, [isOpen, user, supabase, conversations, searchResults]);

  useEffect(() => {
    if (!user || !submittedSearch || !isSubmittedQueryValid) {
      setSearchResults([]);
      setIsSearching(false);
      setSearchError(false);
      return;
    }

    const controller = new AbortController();
    setIsSearching(true);
    setSearchError(false);

    const fetchSearchResults = async () => {
      try {
        const params = new URLSearchParams({
          q: submittedSearch.query,
          type: submittedSearch.type,
        });
        const res = await fetch(`/api/users/search?${params.toString()}`, {
          signal: controller.signal,
        });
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
    };

    void fetchSearchResults();

    return () => {
      controller.abort();
    };
  }, [user, submittedSearch, isSubmittedQueryValid, searchRetryNonce]);

  const handleSearchSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const trimmed = searchQuery.trim();
    const normalized =
      searchType === "id" ? normalizeFoodfanIdSearch(trimmed) : trimmed;

    if (!normalized) {
      setSubmittedSearch(null);
      return;
    }

    setSubmittedSearch({
      query: normalized,
      type: searchType,
    });
  };

  const handleClearSearch = () => {
    setSearchQuery("");
    setSubmittedSearch(null);
    setSearchResults([]);
    setSearchError(false);
  };

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (!open) {
      setSearchQuery("");
      setSearchType("name");
      setSubmittedSearch(null);
      setSearchResults([]);
      setSearchError(false);
      fetchedBadgeIdsRef.current.clear();
    }
  };

  // วางเงื่อนไข return null หลัง Hooks ทั้งหมดเสมอ
  if (!user) return null;

  return (
    <Sheet open={isOpen} onOpenChange={handleOpenChange}>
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

          {/* ปุ่มเลือกประเภทการค้นหาเพื่อน */}
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              size="sm"
              variant={searchType === "name" ? "default" : "outline"}
              onClick={() => setSearchType("name")}
              className="gap-1.5 font-medium"
            >
              <User className="h-3.5 w-3.5" />
              ค้นหาด้วยชื่อ
            </Button>
            <Button
              type="button"
              size="sm"
              variant={searchType === "id" ? "default" : "outline"}
              onClick={() => setSearchType("id")}
              className="gap-1.5 font-medium"
            >
              <AtSign className="h-3.5 w-3.5" />
              ค้นหาด้วย ID
            </Button>
          </div>

          {/* ฟอร์มค้นหาเพื่อน: ต้องกด Submit จึงจะค้นหา */}
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
            <div className="relative flex-1">
              {searchType === "id" ? (
                <AtSign className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              ) : (
                <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              )}
              <Input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  searchType === "id"
                    ? "กรอก Foodfan ID เช่น boyza123"
                    : "กรอกชื่อที่ต้องการค้นหา..."
                }
                aria-label={
                  searchType === "id"
                    ? "ค้นหาด้วย Foodfan ID"
                    : "ค้นหาด้วยชื่อ"
                }
                autoComplete="off"
                className={`pl-9 h-9 text-sm bg-muted/50 ${
                  searchQuery || isSearchMode ? "pr-8" : ""
                }`}
              />
              {(searchQuery || isSearchMode) && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  aria-label={t("inbox.clearSearch")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <Button
              type="submit"
              size="sm"
              disabled={isSearching}
              className="h-9 shrink-0 gap-1.5 font-semibold"
            >
              {isSearching ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Search className="h-3.5 w-3.5" />
              )}
              ค้นหา
            </Button>
          </form>

          {/* แถบสถานะเมื่อกำลังแสดงผลการค้นหา */}
          {isSearchMode && submittedSearch && (
            <div className="flex items-center justify-between rounded-lg bg-muted/60 px-3 py-1.5 text-xs text-muted-foreground">
              <span className="truncate">
                ค้นหาด้วย{submittedSearch.type === "id" ? " ID" : "ชื่อ"}:{" "}
                <strong className="text-foreground">
                  {submittedSearch.type === "id"
                    ? `@${submittedSearch.query}`
                    : submittedSearch.query}
                </strong>
              </span>
              <button
                type="button"
                onClick={handleClearSearch}
                className="shrink-0 ml-2 font-medium text-primary hover:underline"
              >
                กลับหน้ารายการแชท
              </button>
            </div>
          )}
        </SheetHeader>

        <ScrollArea className="flex-1">
          <div className="p-3 space-y-1">
            {isSearchMode ? (
              <>
                {isSubmittedQueryTooShort && (
                  <div className="py-10 px-4 text-center text-xs text-muted-foreground">
                    {t("inbox.searchMinChars").replace(
                      "{min}",
                      String(FOODFAN_SEARCH_MIN_LENGTH),
                    )}
                  </div>
                )}

                {!isSubmittedQueryTooShort && !isSubmittedQueryValid && (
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

                {isSubmittedQueryValid && isSearching && (
                  <div className="py-10 flex flex-col items-center justify-center text-muted-foreground gap-2">
                    <Loader2 className="h-5 w-5 animate-spin text-primary" />
                    <p className="text-xs">{t("inbox.searching")}</p>
                  </div>
                )}

                {isSubmittedQueryValid && !isSearching && searchError && (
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

                {isSubmittedQueryValid &&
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

                {isSubmittedQueryValid &&
                  !isSearching &&
                  !searchError &&
                  searchResults.map((person) => {
                    const personBadge =
                      (
                        person as UserSearchResultItem & {
                          emoji?: string | null;
                        }
                      ).emoji ??
                      badgeByUserId[person.userId] ??
                      null;

                    return (
                      <button
                        key={person.userId}
                        type="button"
                        onClick={async () => {
                          setIsOpen(false);
                          handleClearSearch();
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
                          <p className="min-w-0 flex items-center gap-1.5 text-sm font-semibold text-foreground">
                            <span className="truncate">
                              {person.displayName}
                            </span>
                            <UserBadgeIcon
                              badge={personBadge}
                              className="h-5 w-auto"
                            />
                          </p>
                          {person.foodfanId && (
                            <p className="truncate text-xs font-mono text-orange-600 dark:text-orange-400">
                              @{person.foodfanId}
                            </p>
                          )}
                        </div>
                      </button>
                    );
                  })}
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
                    const partnerWithOptionalEmoji = item as typeof item & {
                      partnerEmoji?: string | null;
                      emoji?: string | null;
                    };
                    const partnerBadge =
                      partnerWithOptionalEmoji.partnerEmoji ??
                      partnerWithOptionalEmoji.emoji ??
                      badgeByUserId[item.partnerId] ??
                      null;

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
                                className={`min-w-0 flex items-center gap-1.5 text-sm ${
                                  isUnread
                                    ? "font-bold text-foreground"
                                    : "font-medium text-foreground"
                                }`}
                              >
                                <span className="truncate">
                                  {item.partnerName || "Anonymous"}
                                </span>
                                <UserBadgeIcon
                                  badge={partnerBadge}
                                  className="h-5 w-auto"
                                />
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