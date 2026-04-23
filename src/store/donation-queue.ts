// src/store/donation-queue.ts
import { create } from "zustand";
import { immer } from "zustand/middleware/immer";

// Unified Data Model (Server Truth)
export interface TopSpender {
  id: string; // The user_id
  userId: string;
  name: string;
  totalAmount: number;
  avatarUrl?: string | null;
  lastDonatedAt: string;
}

interface LeaderboardState {
  leaderboard: TopSpender[];
  recentQueue: any[]; // สำหรับ Marquee ที่ยังต้องการรายการล่าสุดทีละรายการ
  isLoading: boolean;
  
  // Actions
  setLeaderboard: (data: TopSpender[]) => void;
  setRecentQueue: (data: any[]) => void;
  addToRecentQueue: (item: any) => void; // สำหรับโชว์ป้ายไฟวิ่ง (Marquee)
  clearHighlights: () => void;
}

export const useLeaderboardStore = create<LeaderboardState>()(
  immer((set) => ({
    leaderboard: [],
    recentQueue: [],
    isLoading: true,

    setLeaderboard: (data) =>
      set((state) => {
        state.leaderboard = data;
        state.isLoading = false;
      }),

    setRecentQueue: (data) =>
      set((state) => {
        state.recentQueue = data;
      }),

    addToRecentQueue: (item) =>
      set((state) => {
        // จำกัดแค่ 30 รายการล่าสุดสำหรับ Marquee
        state.recentQueue.unshift(item);
        if (state.recentQueue.length > 30) state.recentQueue.pop();
      }),

    clearHighlights: () =>
      set((state) => {
        state.recentQueue.forEach((d) => {
          d.isSelf = false;
        });
      }),
  }))
);