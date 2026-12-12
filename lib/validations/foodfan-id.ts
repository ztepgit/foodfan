// lib/validations/foodfan-id.ts

export const FOODFAN_ID_MIN_LENGTH = 4;
export const FOODFAN_ID_MAX_LENGTH = 20;
export const FOODFAN_SEARCH_MIN_LENGTH = 2;
export const FOODFAN_ID_COOLDOWN_DAYS = 30;
export const FOODFAN_ID_COOLDOWN_MS =
  FOODFAN_ID_COOLDOWN_DAYS * 24 * 60 * 60 * 1000;
export const MAX_PROFILE_BIO_LENGTH = 300;
export const MAX_PROFILE_PHOTOS = 4;
export const MAX_PROFILE_PHOTO_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

export const ALLOWED_PROFILE_PHOTO_MIME_TYPES = new Set<string>([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

const FOODFAN_ID_SAVE_REGEX = /^[a-z0-9]+$/;
const FOODFAN_ID_SEARCH_REGEX = /^[a-z0-9]+$/;

// Reserved Slugs ตามข้อกำหนด V1 + Routes หลักของระบบ
export const RESERVED_FOODFAN_IDS = new Set<string>([
  "admin",
  "api",
  "login",
  "signup",
  "settings",
  "setup",
  "support",
  "edit",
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
      errorCode:
        | "REQUIRED"
        | "AT_NOT_ALLOWED"
        | "SPACE_NOT_ALLOWED"
        | "INVALID_LENGTH"
        | "INVALID_FORMAT"
        | "RESERVED";
      message: string;
    };

/**
- 1) Normalization สำหรับ Search ใน Inbox เท่านั้น:
- - รองรับทั้ง boyza123 และ @boyza123
- - Trim ช่องว่างหัวท้าย
- - ตัด @ ด้านหน้าออก 1 ตัว (หากมี)
- - แปลงเป็น lowercase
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
  return FOODFAN_ID_SEARCH_REGEX.test(normalized);
}

/**
- 2) Normalization สำหรับเปรียบเทียบค่าก่อนบันทึก (ไม่ตัด @ ออก)
 */
export function normalizeFoodfanIdForSaveComparison(raw: string): string {
  return raw.trim().toLowerCase();
}

/**
- 3) Validation + Normalization สำหรับการบันทึก Foodfan ID และเปิดหน้า /profile/[foodfanId]:
- - ไม่รับเครื่องหมาย @ (Reject ทันทีหากมี @)
- - ไม่อนุญาตช่องว่าง
- - ความยาว 4–20 ตัวอักษร
- - เฉพาะตัวอักษรภาษาอังกฤษ a-z และตัวเลข 0-9 (บันทึกเป็น lowercase)
- - ตรวจ Reserved Slugs
 */
export function validateAndNormalizeFoodfanIdForSave(
  raw: string,
): FoodfanIdValidationResult {
  const trimmed = raw.trim();

  if (!trimmed) {
    return {
      valid: false,
      errorCode: "REQUIRED",
      message: "กรุณากรอก Foodfan ID",
    };
  }

  if (trimmed.includes("@")) {
    return {
      valid: false,
      errorCode: "AT_NOT_ALLOWED",
      message: "ไม่ต้องใส่เครื่องหมาย @ ใน Foodfan ID",
    };
  }

  if (/\s/.test(trimmed)) {
    return {
      valid: false,
      errorCode: "SPACE_NOT_ALLOWED",
      message: "Foodfan ID ต้องไม่มีช่องว่าง",
    };
  }

  const normalized = trimmed.toLowerCase();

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

  if (!FOODFAN_ID_SAVE_REGEX.test(normalized)) {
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

/**
- Compatibility wrapper สำหรับไฟล์เดิมที่เรียกใช้ชื่อ validateAndNormalizeFoodfanId
 */
export function validateAndNormalizeFoodfanId(
  raw: string,
  options: { allowLeadingAt?: boolean } = { allowLeadingAt: false },
): FoodfanIdValidationResult {
  const trimmed = raw.trim();
  const candidate =
    options.allowLeadingAt && trimmed.startsWith("@")
      ? trimmed.slice(1)
      : trimmed;
  return validateAndNormalizeFoodfanIdForSave(candidate);
}

export function isReservedFoodfanId(id: string): boolean {
  return RESERVED_FOODFAN_IDS.has(id.trim().toLowerCase());
}

/**
- คำนวณสิทธิ์การเปลี่ยน Foodfan ID (Cooldown 30 วัน)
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

  const remainingDays = Math.min(
    FOODFAN_ID_COOLDOWN_DAYS,
    Math.max(1, Math.ceil(diffMs / (24 * 60 * 60 * 1000))),
  );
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
- Validate Bio (อนุญาตค่าว่าง, สูงสุด 300 ตัวอักษร)
 */
export function validateProfileBio(
  raw: string,
): { valid: true; value: string | null } | { valid: false; message: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: true, value: null };
  }
  if (trimmed.length > MAX_PROFILE_BIO_LENGTH) {
    return {
      valid: false,
      message: `แนะนำตัว (Bio) ต้องไม่เกิน ${MAX_PROFILE_BIO_LENGTH} ตัวอักษร`,
    };
  }
  return { valid: true, value: trimmed };
}

export type SocialPlatform = "facebook" | "instagram" | "tiktok";

/**
- Validate Social URL:
- - ค่าว่างถือว่าไม่มี URL (null)
- - ต้อง Parse ด้วย URL() ได้จริง และต้องเป็น https:// เท่านั้น
- - ต้องตรงกับ Domain ของแต่ละ Platform และมี Path โปรไฟล์จริง
 */
export function validateSocialUrl(
  raw: string,
  platform: SocialPlatform,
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
      message: `ลิงก์ ${platform} ไม่ถูกต้อง กรุณากรอก URL ที่ขึ้นต้นด้วย https://`,
    };
  }

  if (parsed.protocol !== "https:") {
    return {
      valid: false,
      message: `ลิงก์ ${platform} ต้องขึ้นต้นด้วย https:// เท่านั้น`,
    };
  }

  if (parsed.username || parsed.password) {
    return {
      valid: false,
      message: `ลิงก์ ${platform} ไม่ถูกต้อง`,
    };
  }

  const host = parsed.hostname.toLowerCase();
  const allowedHosts: Record<SocialPlatform, string[]> = {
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

  if (!parsed.pathname || parsed.pathname === "/") {
    return {
      valid: false,
      message: `กรุณาระบุลิงก์หน้าโปรไฟล์ ${platform} ให้ครบถ้วน`,
    };
  }

  return { valid: true, value: parsed.toString() };
}

/**
- สร้าง Storage Object Path ของรูปโปรไฟล์เพิ่มเติมตามเจ้าของบัญชี
 */
export function buildProfilePhotoStoragePath(
  userId: string,
  timestamp: number,
  index: number,
): string {
  return `${userId}/profile-photos/${timestamp}-${index}.webp`;
}

/**
- ตรวจสอบว่า URL รูปภาพอยู่ในโฟลเดอร์ของ userId ที่ล็อกอินอยู่จริงใน Supabase Storage
- และคืนค่า Storage Object Path (relative to bucket "avatars") หากถูกต้อง
 */
export function parseOwnedProfilePhotoStoragePath(
  photoUrl: string,
  ownerUserId: string,
  supabaseBaseUrl: string | undefined,
): string | null {
  if (!supabaseBaseUrl || !ownerUserId) return null;

  try {
    const parsed = new URL(photoUrl);
    const base = new URL(supabaseBaseUrl);

    if (parsed.protocol !== "https:" || parsed.hostname !== base.hostname) {
      return null;
    }

    if (parsed.search || parsed.hash) {
      return null;
    }

    const bucketPrefix = "/storage/v1/object/public/avatars/";
    if (!parsed.pathname.startsWith(bucketPrefix)) {
      return null;
    }

    const objectPath = decodeURIComponent(
      parsed.pathname.slice(bucketPrefix.length),
    );
    const expectedFolderPrefix = `${ownerUserId}/profile-photos/`;

    if (!objectPath.startsWith(expectedFolderPrefix)) {
      return null;
    }

    const fileName = objectPath.slice(expectedFolderPrefix.length);
    if (
      !fileName ||
      fileName.includes("/") ||
      fileName.includes("\\") ||
      fileName.includes("..")
    ) {
      return null;
    }

    if (!/^[a-zA-Z0-9._-]+\.(webp|jpg|jpeg|png|gif)$/i.test(fileName)) {
      return null;
    }

    return objectPath;
  } catch {
    return null;
  }
}