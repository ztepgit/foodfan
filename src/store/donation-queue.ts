// src/store/donation-queue.ts
import { create } from "zustand";
import { immer } from "zustand/middleware/immer";

export interface TopSpender {
  //id: string; // The user_id
  userId: string;
  name: string;
  totalAmount: number;
  avatarUrl?: string | null;
  lastDonatedAt: string;
  rank?: number;
  emoji?: string | null;
}

export interface Donator {
  id: string;
  userId: string;
  name: string;
  amount: number;
  avatarUrl?: string | null;
  createdAt: string;
  highlight?: boolean;
  emoji?: string | null; // 🌟 เพิ่ม emoji เข้ามาในคิวบริจาคล่าสุด (Marquee)
}

interface LeaderboardState {
  leaderboard: TopSpender[];
  recentQueue: Donator[];
  highlightMap: Record<string, boolean>; // 🌟 Safe immutable map
  isLoading: boolean;

  // Actions
  setLeaderboard: (data: TopSpender[]) => void;
  setRecentQueue: (items: Donator[]) => void;
  addHighlight: (id: string) => void;
}

export const useLeaderboardStore = create<LeaderboardState>()(
  immer((set, get) => ({
    leaderboard: [],
    recentQueue: [],
    highlightMap: {}, // 🌟 Start empty
    isLoading: true,

    setLeaderboard: (data) =>
      set((state) => {
        state.leaderboard = data;
        state.isLoading = false;
      }),

    setRecentQueue: (items) => {
      set((state) => {
        // 🌟 Rehydrate highlight status using the current map
        state.recentQueue = items.slice(0, 30).map((d) => ({
          ...d,
          highlight: !!state.highlightMap[d.id],
        }));
      });
    },

    addHighlight: (id) =>
      set((state) => {
        state.highlightMap[id] = true; // Keep highlight status while the current store instance is alive

        // Instantly update the current queue item if it exists
        const item = state.recentQueue.find(d => d.id === id);
        if (item) item.highlight = true;
      }),
  }))
);