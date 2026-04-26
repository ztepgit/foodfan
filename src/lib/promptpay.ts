// src/lib/promptpay.ts
import generatePayload from "promptpay-qr";
import QRCode from "qrcode";

export async function generatePromptPayQR(id: string, amount: number) {
  // สร้าง Payload ของ PromptPay มาตรฐาน
  const payload = generatePayload(id, { amount });
  // แปลงเป็นรูปภาพ (Data URI)
  return QRCode.toDataURL(payload, { 
    margin: 2, 
    color: { dark: '#000000', light: '#ffffff' } 
  });
}