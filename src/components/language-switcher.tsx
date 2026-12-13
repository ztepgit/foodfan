// src/components/language-switcher.tsx
"use client";

import { useI18n } from "@/src/i18n/context";
import { Button } from "@/src/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/src/components/ui/dropdown-menu";
import { Check } from "lucide-react";

const LANGUAGES = [
  { code: "th", label: "ภาษาไทย", flag: "/thai-flag.png" },
  { code: "en", label: "English", flag: "/eng-flag.png" },
] as const;

type LanguageCode = (typeof LANGUAGES)[number]["code"];

export function LanguageSwitcher() {
  const { language, setLanguage } = useI18n();

  const currentLang =
    LANGUAGES.find((lang) => lang.code === language) ?? LANGUAGES[0];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={`เปลี่ยนภาษา (${currentLang.label})`}
          className="h-9 w-9 rounded-full p-0 hover:bg-muted/80 focus-visible:ring-0 focus-visible:ring-offset-0"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={currentLang.flag}
            alt={currentLang.label}
            className="h-6 w-6 rounded-full object-cover ring-1 ring-border/60"
          />
          <span className="sr-only">Toggle language</span>
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-[164px] rounded-xl p-1">
        {LANGUAGES.map((lang) => (
          <DropdownMenuItem
            key={lang.code}
            onClick={() => setLanguage(lang.code as LanguageCode)}
            className="flex cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-sm transition-colors"
          >
            <div className="flex items-center gap-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={lang.flag}
                alt={lang.label}
                className="h-5 w-5 shrink-0 rounded-full object-cover ring-1 ring-border/60"
              />
              <span className="font-medium">{lang.label}</span>
            </div>
            {language === lang.code && (
              <Check className="h-4 w-4 shrink-0 text-primary" />
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}