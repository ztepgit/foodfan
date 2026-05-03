// src/components/cookie-settings-modal.tsx
"use client";

import { useState, useEffect } from "react";
import { useCookieConsent, ConsentState } from "@/src/hooks/useCookieConsent";
import { Button } from "@/src/components/ui/button";
import { Switch } from "@/src/components/ui/switch";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
  DialogFooter 
} from "@/src/components/ui/dialog";

export function CookieSettingsModal() {
  const { showSettings, setShowSettings, consent, saveConsent } = useCookieConsent();
  
  // Local state for modal toggles (แยกจาก store เผื่อ user กดยกเลิก)
  const [localConsent, setLocalConsent] = useState<ConsentState>(consent);

  // Sync local state when modal opens
  useEffect(() => {
    if (showSettings) {
      setLocalConsent(consent);
    }
  }, [showSettings, consent]);

  const handleSave = () => {
    saveConsent(localConsent);
  };

  return (
    <Dialog open={showSettings} onOpenChange={setShowSettings}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="text-xl">ตั้งค่าคุกกี้</DialogTitle>
          <DialogDescription className="text-sm pt-2">
            เลือกประเภทของคุกกี้ที่คุณอนุญาตให้เราใช้งาน "ปฏิเสธทั้งหมด" จะคงไว้เฉพาะคุกกี้ที่จำเป็นต่อระบบเท่านั้น
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-6 py-4">
          {/* Essential (Always On) */}
          <div className="flex items-center justify-between gap-4">
            <div className="flex-1">
              <h4 className="font-semibold text-sm">คุกกี้ที่จำเป็น (Essential)</h4>
              <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                คุกกี้พื้นฐานที่ขาดไม่ได้ เพื่อให้ระบบ Login และระบบความปลอดภัย (Security/CSRF) ทำงานได้ปกติ
              </p>
            </div>
            <Switch checked={true} disabled className="data-[state=checked]:bg-primary/50" />
          </div>

          {/* Functional */}
          <div className="flex items-center justify-between gap-4">
            <div className="flex-1">
              <h4 className="font-semibold text-sm">คุกกี้เพื่อการทำงาน (Functional)</h4>
              <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                ช่วยให้เราจดจำตัวเลือกการกรองอาหาร (Filters) และการตั้งค่าหน้าจอ เพื่อความสะดวกในการใช้งานครั้งถัดไป
              </p>
            </div>
            <Switch 
              checked={localConsent.functional} 
              onCheckedChange={(c) => setLocalConsent(prev => ({ ...prev, functional: c }))} 
            />
          </div>

          {/* Analytics */}
          <div className="flex items-center justify-between gap-4">
            <div className="flex-1">
              <h4 className="font-semibold text-sm">คุกกี้เพื่อการวิเคราะห์ (Analytics)</h4>
              <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                ช่วยให้เราเข้าใจการใช้งานเว็บไซต์ เช่น สถิติการสุ่มเมนู เพื่อนำไปพัฒนา FoodWheel ให้ดียิ่งขึ้น
              </p>
            </div>
            <Switch 
              checked={localConsent.analytics} 
              onCheckedChange={(c) => setLocalConsent(prev => ({ ...prev, analytics: c }))} 
            />
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0 mt-2">
          <Button variant="ghost" onClick={() => setShowSettings(false)}>
            ยกเลิก
          </Button>
          <Button onClick={handleSave}>
            บันทึกการตั้งค่า
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}