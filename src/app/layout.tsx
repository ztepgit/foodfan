import type { Metadata, Viewport } from "next";
import { Fredoka, Space_Grotesk, Noto_Sans_Thai } from "next/font/google";
import { I18nProvider } from "@/src/i18n/context";
import "./globals.css";
import { QueryProvider } from "@/src/components/query-provider";
import "flag-icons/css/flag-icons.min.css";
import { AuthProvider } from "@/src/providers/auth-provider"
import { HeartbeatProvider } from "@/src/providers/heartbeat-provider";
import { CookieBanner } from "../components/cookie-banner";

// 🌟 นำเข้า Chat Components
import { ChatProvider } from "@/src/components/chat/ChatProvider";
import { FloatingChatWindow } from "@/src/components/chat/FloatingChatWindow";

const fredoka = Fredoka({
  subsets: ["latin"],
  variable: "--font-fredoka",
  weight: ["300", "400", "500", "600", "700"],
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
});

// ตั้งค่าฟอนต์ Noto Sans Thai
const notoSansThai = Noto_Sans_Thai({
  subsets: ["latin", "thai"], // โหลดรองรับทั้งภาษาอังกฤษและไทย
  weight: ["300", "400", "500", "600", "700"], // กำหนดน้ำหนักฟอนต์ที่ต้องการใช้งาน
  variable: "--font-noto-sans-thai", // กำหนดตัวแปร CSS สำหรับผูกกับ Tailwind
  display: "swap",
});

export const metadata: Metadata = {
  title: "Foodfan - วงล้อมหัศจรรย์",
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
        className={`${fredoka.variable} ${spaceGrotesk.variable} ${notoSansThai.variable} ${notoSansThai.className} antialiased`}
      >
        <I18nProvider defaultLanguage="th">
          <AuthProvider>
            <HeartbeatProvider /> {/* ✅ inject client logic */}
            <QueryProvider>
              {/* 🌟 ครอบเนื้อหาทั้งหมดด้วย ChatProvider */}
              <ChatProvider>
                {children}
                {/* 🌟 แสดง FloatingChatWindow ลอยอยู่มุมขวาล่าง */}
                <FloatingChatWindow />
              </ChatProvider>
            </QueryProvider>
          </AuthProvider>

          <CookieBanner />
        </I18nProvider>
      </body>
    </html>
  );
}