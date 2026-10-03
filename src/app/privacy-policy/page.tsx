// src/app/privacy-policy/page.tsx
"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useI18n } from "@/src/i18n/context";

export default function PrivacyPolicyPage() {
  const { t } = useI18n();

  return (
    <main className="min-h-screen bg-background py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-8">
        <Link 
          href="/" 
          className="inline-flex items-center text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          {t("privacy.backHome")}
        </Link>

        <div className="space-y-2">
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            {t("privacy.title")}
          </h1>
          <p className="text-sm text-muted-foreground">
            {t("privacy.lastUpdated")}
          </p>
        </div>

        <div className="prose prose-slate dark:prose-invert max-w-none">
          <p>{t("privacy.intro")}</p>

          <h2>{t("privacy.section1.title")}</h2>
          <p>{t("privacy.section1.description")}</p>
          <ul>
            <li><strong>{t("privacy.section1.email")}:</strong> {t("privacy.section1.emailDescription")}</li>
            <li><strong>{t("privacy.section1.publicProfile")}:</strong> {t("privacy.section1.publicProfileDescription")}</li>
            <li><strong>{t("privacy.section1.technical")}:</strong> {t("privacy.section1.technicalDescription")}</li>
          </ul>

          <h2>{t("privacy.section2.title")}</h2>
          <p>{t("privacy.section2.description")}</p>
          <ul>
            <li><strong>{t("privacy.section2.account")}:</strong> {t("privacy.section2.accountDescription")}</li>
            <li><strong>{t("privacy.section2.personalization")}:</strong> {t("privacy.section2.personalizationDescription")}</li>
            <li><strong>{t("privacy.section2.security")}:</strong> {t("privacy.section2.securityDescription")}</li>
          </ul>
          <p className="font-semibold mt-4">{t("privacy.section2.noSale")}</p>

          <h2>{t("privacy.section3.title")}</h2>
          <p>{t("privacy.section3.description")}</p>

          <h2>{t("privacy.section4.title")}</h2>
          <p>{t("privacy.section4.description")}</p>

          <h2>{t("privacy.section5.title")}</h2>
          <p>{t("privacy.section5.description")}</p>
          <ul>
            <li>{t("privacy.section5.access")}</li>
            <li>{t("privacy.section5.correct")}</li>
            <li>{t("privacy.section5.delete")}</li>
          </ul>

          <h2>{t("privacy.section6.title")}</h2>
          <p>{t("privacy.section6.description")}</p>
        </div>

        <div className="pt-8 border-t border-border/50">
          <Link 
            href="/" 
            className="inline-flex items-center text-sm font-medium text-primary hover:underline underline-offset-4"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            {t("privacy.backHome")}
          </Link>
        </div>
      </div>
    </main>
  );
}