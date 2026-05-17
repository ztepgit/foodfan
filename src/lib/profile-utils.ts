import { User as SupabaseUser } from "@supabase/supabase-js";

export interface DefaultProfileData {
    name: string;
    avatarUrl: string | null;
}

/** ดึงข้อมูลชื่อและรูปล่าสุดจาก Supabase Auth Metadata */
export function extractProfileFromMetadata(user: SupabaseUser): DefaultProfileData {
    const metadata = user.user_metadata || {};

    const emailPrefix = user.email ? user.email.split("@")[0] : "";
    const name = metadata.full_name || metadata.name || emailPrefix || "User";
    const avatarUrl = metadata.avatar_url || metadata.picture || null;

    return { name, avatarUrl };
}

/** สร้างตัวอักษรย่อสำหรับ Avatar Fallback ตอน Runtime (เช่น "Peter" -> "P") */
export function getAvatarInitials(name?: string | null): string {
    if (!name || name.trim() === "") return "U";
    return name.charAt(0).toUpperCase();
}