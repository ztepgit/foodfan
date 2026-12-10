// lib/validations/foodfan-id.ts

export const FOODFAN_ID_MIN_LENGTH = 3;
export const FOODFAN_ID_MAX_LENGTH = 20;
export const FOODFAN_SEARCH_MIN_LENGTH = 2;
export const FOODFAN_ID_COOLDOWN_DAYS = 30;
export const FOODFAN_ID_COOLDOWN_MS =
  FOODFAN_ID_COOLDOWN_DAYS * 24 * 60 * 60 * 1000;
export const MAX_PROFILE_BIO_LENGTH = 300;
export const MAX_PROFILE_PHOTOS = 4;

const FOODFAN_ID_REGEX = /^[a-z0-9]+$/;

// คำสงวนป้องกันชนกับ Static Routes และชื่อระบบ
export const RESERVED_FOODFAN_IDS = new Set<string>([
  "setup",
  "edit",
  "settings",
  "admin",
  "api",
  "login",
  "signup",
  "support",
  "profile",
  "auth",
  "donate",
  "chat-test",
  "chattest",
  "privacy-policy",
  "privacypolicy",
  "super-admin",
  "superadmin",
  "public",
  "stats",
  "webhooks",
  "me",
  "system",
  "foodfan",
  "null",
  "undefined",
]);

export type FoodfanIdValidationResult =
  | { valid: true; normalized: string }
  | {
      valid: false;
      errorCode: "REQUIRED" | "INVALID_FORMAT" | "INVALID_LENGTH" | "RESERVED";
      message: string;
    };

/**
 * Normalize ค่าสำหรับค้นหาใน Inbox:
 * 1. Trim ช่องว่างหัวท้าย
 * 2. ตัด @ ด้านหน้าออก 1 ตัว (หากมี)
 * 3. แปลงเป็นตัวพิมพ์เล็ก
 */
export function normalizeFoodfanIdSearch(raw: string): string {
  const trimmed = raw.trim();
  const withoutLeadingAt = trimmed.startsWith("@")
    ? trimmed.slice(1)
    : trimmed;
  return withoutLeadingAt.toLowerCase();
}

export function isValidFoodfanIdSearchQuery(normalized: string): boolean {
  if (
    normalized.length < FOODFAN_SEARCH_MIN_LENGTH ||
    normalized.length > FOODFAN_ID_MAX_LENGTH
  ) {
    return false;
  }
  return FOODFAN_ID_REGEX.test(normalized);
}

/**
 * Normalize และ Validate สำหรับตั้ง/เปลี่ยน Foodfan ID และเปิดหน้า Public Profile
 */
export function validateAndNormalizeFoodfanId(
  raw: string,
  options: { allowLeadingAt?: boolean } = { allowLeadingAt: true },
): FoodfanIdValidationResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      valid: false,
      errorCode: "REQUIRED",
      message: "กรุณากรอก Foodfan ID",
    };
  }

  const candidate =
    options.allowLeadingAt && trimmed.startsWith("@")
      ? trimmed.slice(1)
      : trimmed;
  const normalized = candidate.toLowerCase();

  if (
    normalized.length < FOODFAN_ID_MIN_LENGTH ||
    normalized.length > FOODFAN_ID_MAX_LENGTH
  ) {
    return {
      valid: false,
      errorCode: "INVALID_LENGTH",
      message: `Foodfan ID ต้องมีความยาว ${FOODFAN_ID_MIN_LENGTH}–${FOODFAN_ID_MAX_LENGTH} ตัวอักษร`,
    };
  }

  if (!FOODFAN_ID_REGEX.test(normalized)) {
    return {
      valid: false,
      errorCode: "INVALID_FORMAT",
      message:
        "Foodfan ID ใช้ได้เฉพาะตัวอักษรภาษาอังกฤษ (a-z) และตัวเลข (0-9) เท่านั้น",
    };
  }

  if (RESERVED_FOODFAN_IDS.has(normalized)) {
    return {
      valid: false,
      errorCode: "RESERVED",
      message: "Foodfan ID นี้ไม่สามารถใช้งานได้",
    };
  }

  return { valid: true, normalized };
}

export function isReservedFoodfanId(id: string): boolean {
  return RESERVED_FOODFAN_IDS.has(id.trim().toLowerCase());
}

/**
 * คำนวณสิทธิ์การเปลี่ยน Foodfan ID (Cooldown 30 วัน)
 */
export function getFoodfanIdCooldownStatus(
  currentFoodfanId: string | null | undefined,
  foodfanIdChangedAt: Date | string | null | undefined,
  now: Date = new Date(),
): {
  canChange: boolean;
  nextChangeAt: Date | null;
  remainingDays: number;
} {
  if (!currentFoodfanId || !foodfanIdChangedAt) {
    return {
      canChange: true,
      nextChangeAt: null,
      remainingDays: 0,
    };
  }

  const changedDate =
    foodfanIdChangedAt instanceof Date
      ? foodfanIdChangedAt
      : new Date(foodfanIdChangedAt);

  if (Number.isNaN(changedDate.getTime())) {
    return {
      canChange: true,
      nextChangeAt: null,
      remainingDays: 0,
    };
  }

  const nextChangeAt = new Date(
    changedDate.getTime() + FOODFAN_ID_COOLDOWN_MS,
  );
  const diffMs = nextChangeAt.getTime() - now.getTime();

  if (diffMs <= 0) {
    return {
      canChange: true,
      nextChangeAt: null,
      remainingDays: 0,
    };
  }

  const remainingDays = Math.ceil(diffMs / (24 * 60 * 60 * 1000));
  return {
    canChange: false,
    nextChangeAt,
    remainingDays,
  };
}

export function formatBangkokDateTime(
  date: Date,
  language: string = "th",
): string {
  return new Intl.DateTimeFormat(language === "th" ? "th-TH" : "en-US", {
    timeZone: "Asia/Bangkok",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
}

/**
 * Validate Social Media URL (อนุญาตค่าว่าง หรือ https:// ที่ตรงโดเมน)
 */
export function validateSocialUrl(
  raw: string,
  platform: "facebook" | "instagram" | "tiktok",
): { valid: true; value: string | null } | { valid: false; message: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: true, value: null };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      valid: false,
      message: `ลิงก์ ${platform} ไม่ถูกต้อง กรุณาขึ้นต้นด้วย https://`,
    };
  }

  if (parsed.protocol !== "https:") {
    return {
      valid: false,
      message: `ลิงก์ ${platform} ต้องขึ้นต้นด้วย https://`,
    };
  }

  const host = parsed.hostname.toLowerCase();
  const allowedHosts: Record<typeof platform, string[]> = {
    facebook: [
      "facebook.com",
      "www.facebook.com",
      "m.facebook.com",
      "fb.com",
      "www.fb.com",
    ],
    instagram: ["instagram.com", "www.instagram.com"],
    tiktok: ["tiktok.com", "www.tiktok.com", "vm.tiktok.com"],
  };

  if (!allowedHosts[platform].includes(host)) {
    return {
      valid: false,
      message: `ลิงก์ ${platform} ต้องเป็นโดเมนของ ${platform} เท่านั้น`,
    };
  }

  return { valid: true, value: parsed.toString() };
}