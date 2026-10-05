// src/components/cookie-settings-modal.tsx
"use client";

import { useState, useEffect } from "react";
import { useCookieStore, CookiePreferences } from "@/src/store/useCookieStore";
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
import { useI18n } from "@/src/i18n/context"; // 🌟 Import useI18n

export function CookieSettingsModal() {
  const { t } = useI18n(); // 🌟 ดึงฟังก์ชัน t ออกมาใช้งาน
  const { showSettings, closeSettings, preferences, savePreferences } = useCookieStore();
  
  const [localConsent, setLocalConsent] = useState<CookiePreferences>(preferences);

  useEffect(() => {
    if (showSettings) {
      setLocalConsent(preferences);
    }
  }, [showSettings, preferences]);

  const handleSave = () => {
    savePreferences(localConsent);
  };

  return (
    <Dialog open={showSettings} onOpenChange={(open) => !open && closeSettings()}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="text-xl">{t("cookieModal.title")}</DialogTitle>
          <DialogDescription className="text-sm pt-2">
            {t("cookieModal.description")}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-6 py-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex-1">
              <h4 className="font-semibold text-sm">{t("cookieModal.essentialTitle")}</h4>
              <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                {t("cookieModal.essentialDesc")}
              </p>
            </div>
            {/* 🌟 บังคับ Switch เป็นสีดำผ่าน data-[state=checked] */}
            <Switch checked={true} disabled className="data-[state=checked]:bg-foreground/50" />
          </div>

          <div className="flex items-center justify-between gap-4">
            <div className="flex-1">
              <h4 className="font-semibold text-sm">{t("cookieModal.functionalTitle")}</h4>
              <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                {t("cookieModal.functionalDesc")}
              </p>
            </div>
             {/* 🌟 บังคับ Switch เป็นสีดำผ่าน data-[state=checked] */}
            <Switch 
              checked={localConsent.functional} 
              onCheckedChange={(c) => setLocalConsent(prev => ({ ...prev, functional: c }))} 
              className="data-[state=checked]:bg-foreground"
            />
          </div>

          <div className="flex items-center justify-between gap-4">
            <div className="flex-1">
              <h4 className="font-semibold text-sm">{t("cookieModal.analyticsTitle")}</h4>
              <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                {t("cookieModal.analyticsDesc")}
              </p>
            </div>
             {/* 🌟 บังคับ Switch เป็นสีดำผ่าน data-[state=checked] */}
            <Switch 
              checked={localConsent.analytics} 
              onCheckedChange={(c) => setLocalConsent(prev => ({ ...prev, analytics: c }))}
              className="data-[state=checked]:bg-foreground" 
            />
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0 mt-2">
          <Button variant="ghost" onClick={closeSettings}>
            {t("cookieModal.cancel")}
          </Button>
          {/* 🌟 บังคับปุ่มบันทึกให้เป็นสีดำ */}
          <Button 
            onClick={handleSave} 
            className="bg-black text-white hover:bg-blue-600"
          >
            {t("cookieModal.save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}