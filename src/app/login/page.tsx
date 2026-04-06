// src/app/login/page.tsx
import { LoginPage } from "@/src/components/login-page";

export const metadata = {
  title: "เข้าสู่ระบบ | Foodfann",
  description: "เข้าสู่ระบบเพื่อบันทึกร้านอาหารที่คุณชื่นชอบ",
};

export default function LoginRoute() {
  return <LoginPage />;
}