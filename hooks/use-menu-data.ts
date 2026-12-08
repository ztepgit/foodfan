// src/hooks/use-menu-data.ts
import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { getInitialMenus } from '@/src/app/actions/menu';
import { useMenuStore } from '@/src/store/useMenuStore';
import { supabase } from '@/lib/supabase';
import type { Menu } from '@/src/types'; // อย่าลืม Import Type

export function useMenuData() {
  const setMenus = useMenuStore(state => state.setMenus);
  const addMenu = useMenuStore(state => state.addMenu); // ดึง addMenu มาใช้

  const query = useQuery({
    queryKey: ['menus'],
    queryFn: () => getInitialMenus(),
    refetchInterval: 30000, // Polling ทุกๆ 30 วิ (Background sync)
  });

  // Sync กับ Zustand ทันทีที่มีข้อมูลใหม่จาก React Query
  useEffect(() => {
    if (query.data) {
      setMenus(query.data);
    }
  }, [query.data, setMenus]);

  // Realtime Subscription (เมื่อมีคนเพิ่มเมนูใหม่ให้เด้งเข้า UI ทันที)
  useEffect(() => {
    const channel = supabase
      .channel('public:menus')
      .on(
        'postgres_changes', 
        { event: 'INSERT', schema: 'public', table: 'menus' }, 
        (payload) => {
          // ใช้ addMenu แทนการ Spread Array ทำให้โค้ดอ่านง่ายและปลอดภัยขึ้น
          addMenu(payload.new as Menu);
        }
      )
      .subscribe();

    return () => { 
      supabase.removeChannel(channel); 
    };
  }, [addMenu]);

  return query;
}