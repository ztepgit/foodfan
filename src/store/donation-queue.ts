import { create } from "zustand";
import { immer } from "zustand/middleware/immer";

export interface TopSpender {
  id: string; // The user_id
  userId: string;
  name: string;
  totalAmount: number;
  avatarUrl?: string | null;
  lastDonatedAt: string;
}

export interface Donator {
  id: string;
  userId: string;
  name: string;
  amount: number;
  avatarUrl?: string | null;
  createdAt: string;
  highlight?: boolean; // 🌟 ใช้สำหรับ Highlight สายรุ้ง
}

interface LeaderboardState {
  leaderboard: TopSpender[];
  recentQueue: Donator[]; 
  highlightIds: Set<string>; // 🌟 เก็บ ID ของคนที่เพิ่งสุ่มมาใหม่
  isLoading: boolean;
  
  // Actions
  setLeaderboard: (data: TopSpender[]) => void;
  setRecentQueue: (items: Donator[]) => void;
  addHighlight: (id: string) => void;
  clearHighlights: () => void;
}

export const useLeaderboardStore = create<LeaderboardState>()(
  immer((set, get) => ({
    leaderboard: [],
    recentQueue: [],
    highlightIds: new Set(),
    isLoading: true,

    setLeaderboard: (data) =>
      set((state) => {
        state.leaderboard = data;
        state.isLoading = false;
      }),

    setRecentQueue: (items) => {
      const currentHighlightIds = get().highlightIds;
      set((state) => {
        // จำกัดคิวให้ไม่เกิน 30 เพื่อไม่ให้เมมโมรี่บวม
        state.recentQueue = items.slice(0, 30).map((d) => ({
          ...d,
          highlight: currentHighlightIds.has(d.id),
        }));
      });
    },

    addHighlight: (id) =>
      set((state) => {
        state.highlightIds.add(id);
        // อัปเดตสถานะในคิวปัจจุบันทันที
        const item = state.recentQueue.find(d => d.id === id);
        if (item) item.highlight = true;
      }),

    clearHighlights: () =>
      set((state) => {
        state.highlightIds.clear();
        state.recentQueue.forEach((d) => {
          d.highlight = false;
        });
      }),
  }))
);