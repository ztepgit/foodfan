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
    mutationFn: async (emoji: string | null) => {
      return await updateUserEmoji(emoji);
    },
    
    // ❌ ไม่มี onMutate (Optimistic Update) อย่างเด็ดขาด
    // ❌ ไม่มีการยุ่งกับ queryClient.setQueryData 
    // เพื่อป้องกัน Implicit / Auto-save behavior แบบซ่อนเร้น

    onSuccess: () => {
      // ✅ เพิ่ม Toast แจ้งเตือนเมื่อบันทึกสำเร็จ เพื่อให้ User รู้ว่าเซฟแล้วจริงๆ
      toast({ 
        title: "สำเร็จ", 
        description: "อัปเดตป้ายประจำตัวเรียบร้อยแล้ว",
      });
    },
    onError: (err: any) => {
      // ✅ แจ้งเตือน Error
      toast({ 
        title: "ข้อผิดพลาด", 
        description: err.message || "เกิดข้อผิดพลาดในการอัปเดตป้าย", 
        variant: "destructive" 
      });
    },
    onSettled: () => {
      // ✅ ใช้ onSettled จากไฟล์เก่าของคุณ (ดีมาก!)
      // รับประกันว่าไม่ว่าจะ Success หรือ Error ระบบก็จะเคลียร์ Cache
      // เพื่อไปดึงความจริง (Single Source of Truth) จาก DB มาแสดงผลเสมอ
      queryClient.invalidateQueries({ queryKey: ["user-emoji-stats"] });
    },
  });

  return { 
    stats, 
    isLoading, 
    // 🌟 เปลี่ยนเป็น mutateAsync เพื่อให้ await ในฟังก์ชัน handleSubmit ได้สมบูรณ์
    updateEmoji: mutation.mutateAsync, 
    isUpdating: mutation.isPending 
  };
}