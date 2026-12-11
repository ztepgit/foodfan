// src/app/actions/profile.ts
"use server"

import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { db } from '@/src/db'
import { users, userProfiles, userProfilePhotos } from '@/src/db/schema'
import { and, eq, ne, sql } from 'drizzle-orm'
import {
    MAX_PROFILE_PHOTOS,
    formatBangkokDateTime,
    getFoodfanIdCooldownStatus,
    parseOwnedProfilePhotoStoragePath,
    validateAndNormalizeFoodfanIdForSave,
    validateProfileBio,
    validateSocialUrl,
} from '@/lib/validations/foodfan-id'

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

    // 🛡️ ระบบ Validate ชื่อ
    if (!name || name.length > 30) {
        return { error: "ชื่อไม่ถูกต้อง" }
    }

    const hasExtendedProfile = formData.get('has_extended_profile') === 'true'
    const rawFoodfanIdFromSetup = !hasExtendedProfile
        ? (formData.get('foodfan_id')?.toString() ?? "")
        : ""
    const hasFoodfanIdOnlyUpdate =
        !hasExtendedProfile && rawFoodfanIdFromSetup.trim().length > 0

    let oldFoodfanIdToRevalidate: string | null = null
    let newFoodfanIdToRevalidate: string | null = null
    let removedStoragePaths: string[] = []

    // 🌟 กรณีที่ 1: บันทึกข้อมูลโปรไฟล์สาธารณะครบชุดจากหน้า /profile
    if (hasExtendedProfile) {
        const rawFoodfanId = formData.get('foodfan_id')?.toString() ?? ""
        const rawBio = formData.get('bio')?.toString() ?? ""
        const rawFacebook = formData.get('facebook_url')?.toString() ?? ""
        const rawInstagram = formData.get('instagram_url')?.toString() ?? ""
        const rawTiktok = formData.get('tiktok_url')?.toString() ?? ""
        const rawPhotosJson = formData.get('profile_photos')?.toString() ?? "[]"

        const bioCheck = validateProfileBio(rawBio)
        if (!bioCheck.valid) return { error: bioCheck.message }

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

        // ตรวจสอบรูปซ้ำและยืนยัน Ownership (${user.id}/profile-photos/*)
        const supabaseBaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
        const seenPhotoUrls = new Set<string>()
        for (const photoUrl of parsedPhotos) {
            if (seenPhotoUrls.has(photoUrl)) {
                return { error: "พบรูปภาพซ้ำในรายการ" }
            }
            seenPhotoUrls.add(photoUrl)

            const ownedStoragePath = parseOwnedProfilePhotoStoragePath(
                photoUrl,
                user.id,
                supabaseBaseUrl,
            )
            if (!ownedStoragePath) {
                return { error: "ไม่พบสิทธิ์เข้าถึงไฟล์รูปภาพที่ระบุ" }
            }
        }

        let normalizedFoodfanId: string | null = null
        if (rawFoodfanId.trim().length > 0) {
            const idValidation = validateAndNormalizeFoodfanIdForSave(rawFoodfanId)
            if (!idValidation.valid) {
                return { error: idValidation.message }
            }
            normalizedFoodfanId = idValidation.normalized
        }

        try {
            await db.transaction(async (tx) => {
                // ล็อกแถวผู้ใช้ในตาราง users ป้องกัน Race Condition แม้ยังไม่มีแถวใน user_profiles
                await tx
                    .select({ id: users.id })
                    .from(users)
                    .where(eq(users.id, user.id))
                    .for('update')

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
                        bio: bioCheck.value,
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
                            bio: bioCheck.value,
                            facebookUrl: fbCheck.value,
                            instagramUrl: igCheck.value,
                            tiktokUrl: ttCheck.value,
                            updatedAt: sql`now()`,
                        })
                        .where(eq(userProfiles.userId, user.id))
                }

                // เก็บ Path รูปภาพเดิมที่ถูกนำออกเพื่อไปลบออกจาก Storage หลัง Commit
                const existingPhotos = await tx
                    .select({ imageUrl: userProfilePhotos.imageUrl })
                    .from(userProfilePhotos)
                    .where(eq(userProfilePhotos.userId, user.id))

                const nextPhotoSet = new Set(parsedPhotos)
                removedStoragePaths = existingPhotos
                    .filter((row) => !nextPhotoSet.has(row.imageUrl))
                    .map((row) =>
                        parseOwnedProfilePhotoStoragePath(
                            row.imageUrl,
                            user.id,
                            supabaseBaseUrl,
                        ),
                    )
                    .filter((storagePath): storagePath is string => Boolean(storagePath))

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
    } else if (hasFoodfanIdOnlyUpdate) {
        // 🌟 กรณีที่ 2: บันทึกเฉพาะ Foodfan ID จากหน้า /profile/setup (ไม่แตะ Bio, Social Links และ Photos เดิม)
        const idValidation = validateAndNormalizeFoodfanIdForSave(rawFoodfanIdFromSetup)
        if (!idValidation.valid) {
            return { error: idValidation.message }
        }
        const normalizedFoodfanId = idValidation.normalized

        try {
            await db.transaction(async (tx) => {
                await tx
                    .select({ id: users.id })
                    .from(users)
                    .where(eq(users.id, user.id))
                    .for('update')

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

                const nowResult = await tx.execute<{ db_now: string | Date }>(
                    sql`SELECT now() AS db_now`,
                )
                const rawDbNow = Array.isArray(nowResult)
                    ? nowResult[0]?.db_now
                    : (nowResult as { rows?: Array<{ db_now?: string | Date }> })?.rows?.[0]?.db_now
                const dbNow = rawDbNow ? new Date(rawDbNow) : new Date()

                const isChangingExistingId = Boolean(
                    existing?.foodfanId &&
                    existing.foodfanId !== normalizedFoodfanId,
                )
                const isSettingFirstId = Boolean(!existing?.foodfanId)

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

                if (!existing) {
                    await tx.insert(userProfiles).values({
                        userId: user.id,
                        foodfanId: normalizedFoodfanId,
                        foodfanIdChangedAt: sql`now()`,
                        updatedAt: sql`now()`,
                    })
                } else {
                    await tx
                        .update(userProfiles)
                        .set({
                            foodfanId: normalizedFoodfanId,
                            ...(isSettingFirstId || isChangingExistingId
                                ? { foodfanIdChangedAt: sql`now()` }
                                : {}),
                            updatedAt: sql`now()`,
                        })
                        .where(eq(userProfiles.userId, user.id))
                }

                newFoodfanIdToRevalidate = normalizedFoodfanId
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
                err instanceof Error ? err.message : "ไม่สามารถบันทึก Foodfan ID ได้"
            return { error: message }
        }
    }

    const { error } = await supabase
        .from('users')
        .update({
            name,
            avatar_url: avatar_url || null,
            is_profile_customized: true, // 🔒 ล็อค Profile ทันที! ป้องกัน Google ทับ
            updated_at: new Date().toISOString()
        })
        .eq('id', user.id)

    if (error) return { error: error.message }

    // ลบไฟล์รูปที่ผู้ใช้นำออกจาก Storage หลัง Database บันทึกสำเร็จแล้ว (Best-effort)
    if (removedStoragePaths.length > 0) {
        try {
            await supabase.storage.from('avatars').remove(removedStoragePaths)
        } catch (storageErr) {
            console.error('Failed to cleanup removed profile photos from storage:', storageErr)
        }
    }

    // 🌟 เติม 'layout' เข้าไป เพื่อให้ Avatar บน Header ของเว็บอัปเดตทันที
    revalidatePath('/', 'layout')
    revalidatePath('/profile')
    revalidatePath('/profile/setup')
    if (oldFoodfanIdToRevalidate) {
        revalidatePath(`/profile/${oldFoodfanIdToRevalidate}`)
    }
    if (newFoodfanIdToRevalidate && newFoodfanIdToRevalidate !== oldFoodfanIdToRevalidate) {
        revalidatePath(`/profile/${newFoodfanIdToRevalidate}`)
    }

    return { success: true }
}