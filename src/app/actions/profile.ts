// src/app/actions/profile.ts
"use server"

import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { db } from '@/src/db'
import { userProfiles, userProfilePhotos } from '@/src/db/schema'
import { and, eq, ne, sql } from 'drizzle-orm'
import {
    MAX_PROFILE_BIO_LENGTH,
    MAX_PROFILE_PHOTOS,
    formatBangkokDateTime,
    getFoodfanIdCooldownStatus,
    validateAndNormalizeFoodfanId,
    validateSocialUrl,
} from '@/lib/validations/foodfan-id'

function isAllowedStoragePhotoUrl(url: string): boolean {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    if (!supabaseUrl) return false
    try {
        const parsed = new URL(url)
        const base = new URL(supabaseUrl)
        return (
            parsed.protocol === 'https:' &&
            parsed.hostname === base.hostname &&
            parsed.pathname.startsWith('/storage/v1/object/public/avatars/')
        )
    } catch {
        return false
    }
}

export async function updateProfile(formData: FormData) {
    const cookieStore = await cookies()
    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
            cookies: {
                getAll() { return cookieStore.getAll() },
                setAll(cookiesToSet) {
                    cookiesToSet.forEach(({ name, value, options }) => {
                        cookieStore.set(name, value, options)
                    })
                },
            }
        }
    )

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: "Unauthorized" }

    const name = formData.get('name')?.toString().trim() || ""
    const avatar_url = formData.get('avatar_url')?.toString() || ""

    // 🛡️ ระบบ Validate ชื่อ (ดีมากครับที่ทำไว้)
    if (!name || name.length > 30) {
        return { error: "ชื่อไม่ถูกต้อง" }
    }

    const hasExtendedProfile = formData.get('has_extended_profile') === 'true'
    let oldFoodfanIdToRevalidate: string | null = null
    let newFoodfanIdToRevalidate: string | null = null

    // 🌟 จัดการข้อมูลโปรไฟล์สาธารณะ (Foodfan ID, Bio, Social Links, รูปภาพเพิ่มเติม)
    if (hasExtendedProfile) {
        const rawFoodfanId = formData.get('foodfan_id')?.toString() ?? ""
        const rawBio = formData.get('bio')?.toString().trim() ?? ""
        const rawFacebook = formData.get('facebook_url')?.toString() ?? ""
        const rawInstagram = formData.get('instagram_url')?.toString() ?? ""
        const rawTiktok = formData.get('tiktok_url')?.toString() ?? ""
        const rawPhotosJson = formData.get('profile_photos')?.toString() ?? "[]"

        if (rawBio.length > MAX_PROFILE_BIO_LENGTH) {
            return { error: `แนะนำตัว (Bio) ต้องไม่เกิน ${MAX_PROFILE_BIO_LENGTH} ตัวอักษร` }
        }

        const fbCheck = validateSocialUrl(rawFacebook, 'facebook')
        if (!fbCheck.valid) return { error: fbCheck.message }

        const igCheck = validateSocialUrl(rawInstagram, 'instagram')
        if (!igCheck.valid) return { error: igCheck.message }

        const ttCheck = validateSocialUrl(rawTiktok, 'tiktok')
        if (!ttCheck.valid) return { error: ttCheck.message }

        let parsedPhotos: string[] = []
        try {
            const unknownParsed: unknown = JSON.parse(rawPhotosJson)
            if (!Array.isArray(unknownParsed)) {
                return { error: "ข้อมูลรูปภาพโปรไฟล์ไม่ถูกต้อง" }
            }
            parsedPhotos = unknownParsed
                .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
                .map((item) => item.trim())
        } catch {
            return { error: "ข้อมูลรูปภาพโปรไฟล์ไม่ถูกต้อง" }
        }

        if (parsedPhotos.length > MAX_PROFILE_PHOTOS) {
            return { error: `อัปโหลดรูปภาพเพิ่มเติมได้สูงสุด ${MAX_PROFILE_PHOTOS} รูป` }
        }

        for (const photoUrl of parsedPhotos) {
            if (!isAllowedStoragePhotoUrl(photoUrl)) {
                return { error: "URL รูปภาพไม่ถูกต้อง" }
            }
        }

        let normalizedFoodfanId: string | null = null
        if (rawFoodfanId.trim().length > 0) {
            const idValidation = validateAndNormalizeFoodfanId(rawFoodfanId, {
                allowLeadingAt: true,
            })
            if (!idValidation.valid) {
                return { error: idValidation.message }
            }
            normalizedFoodfanId = idValidation.normalized
        }

        try {
            await db.transaction(async (tx) => {
                // ล็อกแถวของ user_profiles ปัจจุบันป้องกัน Race Condition
                const [existing] = await tx
                    .select({
                        userId: userProfiles.userId,
                        foodfanId: userProfiles.foodfanId,
                        foodfanIdChangedAt: userProfiles.foodfanIdChangedAt,
                    })
                    .from(userProfiles)
                    .where(eq(userProfiles.userId, user.id))
                    .for('update')

                oldFoodfanIdToRevalidate = existing?.foodfanId ?? null

                if (existing?.foodfanId && !normalizedFoodfanId) {
                    throw new Error("ไม่สามารถลบ Foodfan ID ที่ตั้งไว้แล้วได้")
                }

                // ใช้เวลาปัจจุบันจาก PostgreSQL Server เท่านั้น
                const nowResult = await tx.execute<{ db_now: string | Date }>(
                    sql`SELECT now() AS db_now`,
                )
                const rawDbNow = Array.isArray(nowResult)
                    ? nowResult[0]?.db_now
                    : (nowResult as { rows?: Array<{ db_now?: string | Date }> })?.rows?.[0]?.db_now
                const dbNow = rawDbNow ? new Date(rawDbNow) : new Date()

                const isChangingExistingId = Boolean(
                    existing?.foodfanId &&
                    normalizedFoodfanId &&
                    existing.foodfanId !== normalizedFoodfanId,
                )
                const isSettingFirstId = Boolean(
                    !existing?.foodfanId && normalizedFoodfanId,
                )

                if (isChangingExistingId && existing) {
                    const cooldown = getFoodfanIdCooldownStatus(
                        existing.foodfanId,
                        existing.foodfanIdChangedAt,
                        dbNow,
                    )
                    if (!cooldown.canChange && cooldown.nextChangeAt) {
                        const formattedDate = formatBangkokDateTime(cooldown.nextChangeAt, 'th')
                        throw new Error(
                            `คุณสามารถเปลี่ยน Foodfan ID ได้อีกครั้งในวันที่ ${formattedDate} น. (เหลืออีก ${cooldown.remainingDays} วัน)`,
                        )
                    }
                }

                if (normalizedFoodfanId) {
                    const [duplicate] = await tx
                        .select({ userId: userProfiles.userId })
                        .from(userProfiles)
                        .where(
                            and(
                                sql`lower(${userProfiles.foodfanId}) = ${normalizedFoodfanId}`,
                                ne(userProfiles.userId, user.id),
                            ),
                        )
                        .limit(1)

                    if (duplicate) {
                        throw new Error("Foodfan ID นี้ถูกใช้งานแล้ว กรุณาเลือก ID อื่น")
                    }
                }

                if (!existing) {
                    await tx.insert(userProfiles).values({
                        userId: user.id,
                        foodfanId: normalizedFoodfanId,
                        foodfanIdChangedAt: isSettingFirstId ? sql`now()` : null,
                        bio: rawBio || null,
                        facebookUrl: fbCheck.value,
                        instagramUrl: igCheck.value,
                        tiktokUrl: ttCheck.value,
                        updatedAt: sql`now()`,
                    })
                } else {
                    await tx
                        .update(userProfiles)
                        .set({
                            foodfanId: normalizedFoodfanId ?? existing.foodfanId,
                            ...(isSettingFirstId || isChangingExistingId
                                ? { foodfanIdChangedAt: sql`now()` }
                                : {}),
                            bio: rawBio || null,
                            facebookUrl: fbCheck.value,
                            instagramUrl: igCheck.value,
                            tiktokUrl: ttCheck.value,
                            updatedAt: sql`now()`,
                        })
                        .where(eq(userProfiles.userId, user.id))
                }

                await tx
                    .delete(userProfilePhotos)
                    .where(eq(userProfilePhotos.userId, user.id))

                if (parsedPhotos.length > 0) {
                    await tx.insert(userProfilePhotos).values(
                        parsedPhotos.map((imageUrl, idx) => ({
                            userId: user.id,
                            imageUrl,
                            sortOrder: idx,
                        })),
                    )
                }

                newFoodfanIdToRevalidate = normalizedFoodfanId ?? existing?.foodfanId ?? null
            })
        } catch (err: unknown) {
            const pgCode =
                typeof err === 'object' && err !== null && 'code' in err
                    ? String((err as { code?: unknown }).code)
                    : ''
            if (pgCode === '23505') {
                return { error: "Foodfan ID นี้ถูกใช้งานแล้ว กรุณาเลือก ID อื่น" }
            }
            const message =
                err instanceof Error ? err.message : "ไม่สามารถบันทึกข้อมูลโปรไฟล์ได้"
            return { error: message }
        }
    }

    const { error } = await supabase
        .from('users')
        .update({
            name,
            avatar_url: avatar_url || null,
            is_profile_customized: true, // 🔒 [ผสานจากโค้ดของผม] ล็อค Profile ทันที! ป้องกัน Google ทับ
            updated_at: new Date().toISOString()
        })
        .eq('id', user.id)

    if (error) return { error: error.message }

    // 🌟 [ผสานจากโค้ดของผม] เติม 'layout' เข้าไป เพื่อให้ Avatar บน Header ของเว็บอัปเดตทันที
    revalidatePath('/', 'layout')
    revalidatePath('/profile')
    if (oldFoodfanIdToRevalidate) {
        revalidatePath(`/profile/${oldFoodfanIdToRevalidate}`)
    }
    if (newFoodfanIdToRevalidate && newFoodfanIdToRevalidate !== oldFoodfanIdToRevalidate) {
        revalidatePath(`/profile/${newFoodfanIdToRevalidate}`)
    }

    return { success: true }
}