// src/app/profile/page.tsx
"use client";

import { useAuth } from "@/src/providers/auth-provider";
import { EmojiSelector } from "@/src/components/emoji-selector";
import { Button } from "@/src/components/ui/button";
import { useRouter } from "next/navigation";
import { Skeleton } from "@/src/components/ui/skeleton";
import { LogOut, ArrowLeft } from "lucide-react";

export default function ProfilePage() {
  const { user, isLoading, signOut } = useAuth();
  const router = useRouter();

  // ป้องกันหน้ากระตุกตอนกำลังโหลด
  if (isLoading) {
    return (
      <div className="max-w-2xl mx-auto p-6 space-y-6 mt-10">
        <Skeleton className="h-12 w-1/3" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  // ถ้าไม่ได้ล็อกอิน ให้เด้งกลับหน้าแรก
  if (!user) {
    router.push("/");
    return null;
  }

  return (
    <main className="min-h-screen bg-background pb-12">
      <div className="max-w-3xl mx-auto px-4 pt-8 space-y-8">
        
        {/* Header Section */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => router.push('/')}>
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <h1 className="text-3xl font-bold">โปรไฟล์ของฉัน</h1>
          </div>
          
          <Button variant="destructive" onClick={signOut}>
            <LogOut className="w-4 h-4 mr-2" />
            ออกจากระบบ
          </Button>
        </div>

        {/* ข้อมูลเบื้องต้น */}
        <div className="p-6 border border-border rounded-xl bg-card flex items-center gap-6">
          <img 
            src={user.user_metadata?.avatar_url || "/placeholder-user.jpg"} 
            alt="Avatar" 
            className="w-20 h-20 rounded-full object-cover border-2 border-primary/20"
          />
          <div>
            <h2 className="text-xl font-bold">{user.user_metadata?.name || "ไม่ระบุชื่อ"}</h2>
            <p className="text-muted-foreground">{user.email}</p>
          </div>
        </div>

        {/* 🌟 ระบบเลือก Emoji Badge มาโผล่ตรงนี้! */}
        <div className="pt-4">
          <EmojiSelector />
        </div>

        {/* ในอนาคตคุณอาจจะเพิ่ม Spin History ของตัวเองมาไว้ตรงนี้ได้ด้วย! */}

      </div>
    </main>
  );
}