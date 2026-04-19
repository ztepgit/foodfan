// src/store/donation-queue.ts
import { create } from "zustand";
import { immer } from "zustand/middleware/immer";
import type { Donator } from "@/src/types";

interface DonationState {
  queue: Donator[];
  addDonation: (d: Donator) => void;
  setInitial: (list: Donator[]) => void;
}

const MAX_QUEUE = 50;

export const useDonationQueue = create<DonationState>()(
  immer((set) => ({
    queue: [],

    setInitial: (list) =>
      set((state) => {
        state.queue = list;
      }),

    addDonation: (d) =>
      set((state) => {
        // ป้องกันข้อมูลซ้ำ
        if (state.queue.find((x) => x.id === d.id)) return;

        // ดันของใหม่เข้าคิวเป็นอันดับแรกสุดเสมอ
        state.queue.unshift(d);

        // ตัดคิวไม่ให้เกิน 50 คน ป้องกัน Memory/DOM Overflow
        if (state.queue.length > MAX_QUEUE) {
          state.queue = state.queue.slice(0, MAX_QUEUE);
        }
      }),
  }))
);