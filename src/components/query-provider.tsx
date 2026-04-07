// src/components/query-provider.tsx
"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";

export function QueryProvider({ children }: { children: React.ReactNode }) {
  // ใช้ useState เพื่อให้ QueryClient ถูกสร้างแค่ครั้งเดียว (ป้องกันข้อมูลหายตอนเปลี่ยนหน้า)
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // ตั้งค่าพื้นฐาน (ถ้าต้องการ) เช่น ให้ข้อมูลถือว่า "สดใหม่" 1 นาที
            staleTime: 60 * 1000, 
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
}