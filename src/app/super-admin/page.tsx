// src/app/super-admin/page.tsx
"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/src/components/ui/card";
import { Input } from "@/src/components/ui/input";
import { Button } from "@/src/components/ui/button";
import { Label } from "@/src/components/ui/label";
import { Loader2, Save } from "lucide-react";
import { savePromptPayConfig } from "@/src/app/actions/admin";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/src/providers/auth-provider";
import { useRouter } from "next/navigation";

// Zod สำหรับ Frontend UX Only
const formSchema = z.object({
  promptpayId: z.string().min(10, "ระบุเบอร์โทรหรือเลขบัตรปชช.ที่ผูกพร้อมเพย์ (10-13 หลัก)"),
  accountName: z.string().min(2, "ระบุชื่อบัญชี"),
});

type FormValues = z.infer<typeof formSchema>;

export default function SuperAdminPage() {
  const { toast } = useToast();
  const router = useRouter();
  const { user, isLoading: isAuthLoading } = useAuth();
  
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
  });

  // 🔥 1. Frontend Auth Guard (UX Only)
  useEffect(() => {
    if (!isAuthLoading && !user) {
      router.push("/");
    }
  }, [user, isAuthLoading, router]);

  // 2. Load existing config 
  useEffect(() => {
    if (user) {
      fetch("/api/public/promptpay")
        .then(res => res.json())
        .then(data => {
          reset({ promptpayId: data.id || "", accountName: data.name || "" });
          setIsLoading(false);
        })
        .catch(() => {
          setIsLoading(false);
        });
    }
  }, [reset, user]);

  const onSubmit = async (data: FormValues) => {
    setIsSaving(true);
    // วิ่งไปเช็ค Security แบบเข้มข้นที่ Server Action
    const result = await savePromptPayConfig(data.promptpayId, data.accountName);
    setIsSaving(false);

    if (result.success) {
      toast({ title: "บันทึกสำเร็จ", description: "ตั้งค่าบัญชีรับเงินเรียบร้อยแล้ว" });
    } else {
      toast({ 
        title: "เกิดข้อผิดพลาด", 
        description: result.error || "เกิดข้อผิดพลาดไม่ทราบสาเหตุ", 
        variant: "destructive" 
      });
      
      if (result.error?.includes("Unauthorized")) {
        router.push("/");
      }
    }
  };

  if (isAuthLoading || isLoading) {
    return <div className="flex h-screen items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-orange-500" /></div>;
  }

  // ถ้ายืดเยื้อมาถึงตรงนี้โดยไม่มี User ก็ return null เลย
  if (!user) return null;

  return (
    <div className="max-w-xl mx-auto mt-10 p-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl text-orange-600">Super Admin</CardTitle>
          <CardDescription>ตั้งค่าบัญชีรับโดเนท PromptPay (จะไปโชว์ที่หน้า Donate)</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="space-y-2">
              <Label>หมายเลข PromptPay (เบอร์โทร / เลขบัตรประชาชน / e-Wallet ID)</Label>
              <Input {...register("promptpayId")} placeholder="0812345678" />
              {errors.promptpayId && <p className="text-red-500 text-sm">{errors.promptpayId.message}</p>}
            </div>

            <div className="space-y-2">
              <Label>ชื่อบัญชี (จะแสดงใต้ QR Code)</Label>
              <Input {...register("accountName")} placeholder="นายใจดี สายเปย์" />
              {errors.accountName && <p className="text-red-500 text-sm">{errors.accountName.message}</p>}
            </div>

            <Button type="submit" disabled={isSaving} className="w-full bg-orange-600 hover:bg-orange-700">
              {isSaving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
              {isSaving ? "กำลังบันทึก..." : "บันทึกข้อมูล"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}