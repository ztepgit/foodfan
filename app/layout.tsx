import type { Metadata, Viewport } from "next";
import { Fredoka, Space_Grotesk, Noto_Sans_Thai } from "next/font/google";
import { I18nProvider } from "@/src/i18n/context";

import "./globals.css";

const fredoka = Fredoka({
  subsets: ["latin"],
  variable: "--font-fredoka",
  weight: ["300", "400", "500", "600", "700"],
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
});

const notoSansThai = Noto_Sans_Thai({
  subsets: ["thai"],
  variable: "--font-noto-thai",
  weight: ["300", "400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "วงล้อมหัศจรรย์ - Magic Food Wheel",
  description:
    "หมุนวงล้อมหัศจรรย์เพื่อค้นหามื้ออาหารถัดไป กรองตามประเภทอาหาร ราคา และรูปแบบการรับประทาน",
};

export const viewport: Viewport = {
  themeColor: "#E84855",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th" suppressHydrationWarning>
      <body
        suppressHydrationWarning
        className={`${fredoka.variable} ${spaceGrotesk.variable} ${notoSansThai.variable} font-sans antialiased`}
      >
        <I18nProvider defaultLanguage="th">
          {children}
        </I18nProvider>
      </body>
    </html>
  );
}
