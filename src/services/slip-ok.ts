// src/services/slip-ok.ts
import { slipOkResponseSchema } from "@/src/lib/validations/payment";

interface SlipVerificationResult {
    isValid: boolean;
    bankRef?: string;
    actualAmount?: number;
    donorName?: string;
    error?: string;
}

export async function verifySlipWithSlipOk(slipUrl: string | null | undefined): Promise<SlipVerificationResult> {
    // 🌟 1. Defense in Depth: ดักจับกรณีไม่มี URL ส่งมา (เผื่อดึงมาจาก DB ที่เป็น Null)
    if (!slipUrl) {
        return { isValid: false, error: "ไม่พบข้อมูลรูปภาพสลิปที่ต้องการตรวจสอบ" };
    }

    const apiKey = process.env.SLIP_OK_API_KEY;
    if (!apiKey) throw new Error("Missing SLIP_OK_API_KEY environment variable");

    // 🌟 ป้องกัน API ค้างด้วย AbortController
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000); // 10s timeout

    try {
        const response = await fetch("https://api.slipok.com/api/line/apikey/66755", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "x-authorization": apiKey,
            },
            body: JSON.stringify({ url: slipUrl }),
            signal: controller.signal,
        });

        if (!response.ok) {
            throw new Error(`Slip OK API responded with status ${response.status}`);
        }

        const rawData = await response.json();

        // 🌟 Strict Parse Response ด้วย Zod
        const parsedData = slipOkResponseSchema.safeParse(rawData);

        if (!parsedData.success) {
            console.error("Slip OK Response parse error:", parsedData.error);
            return { isValid: false, error: "รูปแบบข้อมูลจากระบบตรวจสอบสลิปไม่ถูกต้อง" };
        }

        const result = parsedData.data;

        if (!result.success || !result.data) {
            return { isValid: false, error: result.message || "สลิปไม่ถูกต้องหรืออ่านไม่ได้" };
        }

        return {
            isValid: true,
            bankRef: result.data.transRef,
            actualAmount: result.data.amount,
            donorName: result.data.sender?.name,
        };

    } catch (error: unknown) {
        if (error instanceof Error && error.name === "AbortError") {
            return { isValid: false, error: "ระบบตรวจสอบสลิปใช้เวลานานเกินไป กรุณาลองใหม่" };
        }
        console.error("Slip Verification API Error:", error);
        return { isValid: false, error: "ไม่สามารถเชื่อมต่อระบบตรวจสอบสลิปได้" };
    } finally {
        clearTimeout(timeoutId);
    }
}