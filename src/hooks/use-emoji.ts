// src/hooks/use-emoji.ts
"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetchEmojiStats, updateUserEmoji } from "@/src/app/actions/donations";
import { useToast } from "@/hooks/use-toast";

export function useEmojiSystem() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: stats, isLoading } = useQuery({
    queryKey: ["user-emoji-stats"],
    queryFn: () => fetchEmojiStats(),
    staleTime: 1000 * 60 * 5, // Cache 5 นาที
  });

  const mutation = useMutation({
    mutationFn: (emoji: string | null) => updateUserEmoji(emoji),
    
    // ❌ ถอด onMutate (Optimistic Update) จากไฟล์เก่าออก
    // เพื่อป้องกันไม่ให้ข้อมูลใน Cache โดนเปลี่ยนล่วงหน้าโดยพลการ (แก้ปัญหา Auto-save)

    onSuccess: () => {
      // ✅ เพิ่ม Toast แจ้งเตือนเมื่อบันทึกสำเร็จ เพื่อให้ User รู้ว่าเซฟแล้วจริงๆ
      toast({ 
        title: "สำเร็จ", 
        description: "อัปเดตป้ายประจำตัวเรียบร้อยแล้ว",
      });
    },
    onError: (err) => {
      // ✅ เก็บ Toast แจ้งเตือน Error แบบไฟล์เก่าไว้
      toast({ 
        title: "ข้อผิดพลาด", 
        description: err.message, 
        variant: "destructive" 
      });
    },
    onSettled: () => {
      // ✅ ดึง onSettled จากไฟล์เก่ามาใช้ (ดีมาก!)
      // รับประกันว่าไม่ว่าจะ Success หรือ Error ระบบก็จะเคลียร์ Cache
      // เพื่อไปดึงความจริง (Single Source of Truth) จาก DB มาแสดงผลเสมอ
      queryClient.invalidateQueries({ queryKey: ["user-emoji-stats"] });
    },
  });

  return { 
    stats, 
    isLoading, 
    updateEmoji: mutation.mutate, 
    isUpdating: mutation.isPending 
  };
}