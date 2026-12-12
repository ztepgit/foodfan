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

export interface UpdateProfileResult {
    success?: boolean
    error?: string
    foodfanId?: string | null
}

function extractDbErrorInfo(err: unknown): { code: string; message: string } {
    if (typeof err !== 'object' || err === null) {
        return { code: '', message: '' }
    }
    const errObj = err as {
        code?: unknown
        message?: unknown
        cause?: { code?: unknown; message?: unknown }
    }
    const code = String(errObj.code ?? errObj.cause?.code ?? '')
    const message = [errObj.message, errObj.cause?.message]
        .filter((m): m is string => typeof m === 'string')
        .join(' ')
    return { code, message }
}

function isUniqueConstraintViolation(err: unknown): boolean {
    const { code, message } = extractDbErrorInfo(err)
    return (
        code === '23505' ||
        /duplicate key|unique constraint|23505/i.test(message)
    )
}

export async function updateProfile(formData: FormData): Promise<UpdateProfileResult> {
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

    const hasExtendedProfile = formData.get('has_extended_profile') === 'true'
    const hasNameField = formData.has('name')
    const hasAvatarField = formData.has('avatar_url')

    let oldFoodfanIdToRevalidate: string | null = null
    let newFoodfanIdToRevalidate: string | null = null
    let removedStoragePaths: string[] = []

    // =========================================================================
    // กรณีที่ 1: has_extended_profile !== "true" ("false" หรือไม่ได้ส่งมา)
    // ใช้สำหรับอัปเดตข้อมูลพื้นฐาน (name, avatar_url) และ/หรือ สร้าง/เปลี่ยน Foodfan ID เท่านั้น
    // =========================================================================
    if (!hasExtendedProfile) {
        const rawFoodfanId = formData.get('foodfan_id')
        const submittedFoodfanId =
            typeof rawFoodfanId === 'string' ? rawFoodfanId.trim() : ""

        let validatedName = ""
        let avatarUrl = ""

        if (hasNameField || hasAvatarField) {
            validatedName = formData.get('name')?.toString().trim() || ""
            avatarUrl = formData.get('avatar_url')?.toString().trim() || ""

            if (hasNameField && (!validatedName || validatedName.length > 30)) {
                return { error: "ชื่อไม่ถูกต้อง" }
            }
        } else if (!submittedFoodfanId) {
            return { error: "กรุณากรอก Foodfan ID" }
        }

        // บันทึกเฉพาะ foodfan_id และ foodfan_id_changed_at หากมีการส่ง foodfan_id เข้ามา
        if (submittedFoodfanId.length > 0) {
            const idValidation = validateAndNormalizeFoodfanIdForSave(submittedFoodfanId)
            if (!idValidation.valid) {
                return { error: idValidation.message }
            }
            const normalizedFoodfanId = idValidation.normalized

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
                        existing.foodfanId !== normalizedFoodfanId,
                    )
                    const isSettingFirstId = Boolean(!existing?.foodfanId)

                    // ตรวจสอบ Cooldown 30 วัน หากเป็นการเปลี่ยนจาก ID เดิม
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

                    // ตรวจสอบ ID ซ้ำ (ไม่สนตัวพิมพ์เล็ก-ใหญ่และช่องว่างหัวท้าย)
                    const [duplicate] = await tx
                        .select({ userId: userProfiles.userId })
                        .from(userProfiles)
                        .where(
                            and(
                                sql`lower(btrim(${userProfiles.foodfanId})) = lower(${normalizedFoodfanId})`,
                                ne(userProfiles.userId, user.id),
                            ),
                        )
                        .limit(1)

                    if (duplicate) {
                        throw new Error("Foodfan ID นี้ถูกใช้งานแล้ว กรุณาเลือก ID อื่น")
                    }

                    if (existing) {
                        // อัปเดตเฉพาะ foodfan_id และ foodfan_id_changed_at เพื่อไม่ให้กระทบ Extended Profile เดิม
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
                    } else {
                        // สร้างครั้งแรกโดยบันทึกเฉพาะฟิลด์ที่จำเป็น
                        await tx.insert(userProfiles).values({
                            userId: user.id,
                            foodfanId: normalizedFoodfanId,
                            foodfanIdChangedAt: sql`now()`,
                        })
                    }

                    newFoodfanIdToRevalidate = normalizedFoodfanId
                })
            } catch (err: unknown) {
                if (isUniqueConstraintViolation(err)) {
                    return { error: "Foodfan ID นี้ถูกใช้งานแล้ว กรุณาเลือก ID อื่น" }
                }
                const message =
                    err instanceof Error ? err.message : "ไม่สามารถบันทึก Foodfan ID ได้"
                return { error: message }
            }
        }

        // อัปเดตข้อมูลพื้นฐาน (name, avatar_url, is_profile_customized) หากมีการส่งเข้ามา
        if (hasNameField || hasAvatarField) {
            const updateUserPayload: Record<string, unknown> = {
                is_profile_customized: true,
                updated_at: new Date().toISOString(),
            }
            if (hasNameField) {
                updateUserPayload.name = validatedName
            }
            if (hasAvatarField) {
                updateUserPayload.avatar_url = avatarUrl || null
            }

            const { error } = await supabase
                .from('users')
                .update(updateUserPayload)
                .eq('id', user.id)

            if (error) return { error: error.message }
        }

        revalidatePath('/', 'layout')
        revalidatePath('/profile')
        if (oldFoodfanIdToRevalidate) {
            revalidatePath(`/profile/${encodeURIComponent(oldFoodfanIdToRevalidate)}`)
        }
        if (newFoodfanIdToRevalidate && newFoodfanIdToRevalidate !== oldFoodfanIdToRevalidate) {
            revalidatePath(`/profile/${encodeURIComponent(newFoodfanIdToRevalidate)}`)
        }

        return {
            success: true,
            foodfanId: newFoodfanIdToRevalidate,
        }
    }

    // =========================================================================
    // กรณีที่ 2: has_extended_profile === "true"
    // บันทึกข้อมูลโปรไฟล์สาธารณะ (Bio, Social Links, Gallery)
    // =========================================================================
    const [existingProfilePrecheck] = await db
        .select({
            userId: userProfiles.userId,
            foodfanId: userProfiles.foodfanId,
            foodfanIdChangedAt: userProfiles.foodfanIdChangedAt,
        })
        .from(userProfiles)
        .where(eq(userProfiles.userId, user.id))
        .limit(1)

    const persistedFoodfanId = existingProfilePrecheck?.foodfanId?.trim() ?? ""
    if (!persistedFoodfanId) {
        return {
            error: "กรุณาสร้าง Foodfan ID ก่อน จึงจะสามารถบันทึก Bio, Social Links และ Gallery ได้",
        }
    }

    const validatedName = formData.get('name')?.toString().trim() || ""
    const avatarUrl = formData.get('avatar_url')?.toString().trim() || ""
    if (hasNameField && (!validatedName || validatedName.length > 30)) {
        return { error: "ชื่อไม่ถูกต้อง" }
    }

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

    let submittedNormalizedFoodfanId: string | null = null
    if (rawFoodfanId.trim().length > 0) {
        const idValidation = validateAndNormalizeFoodfanIdForSave(rawFoodfanId)
        if (!idValidation.valid) {
            return { error: idValidation.message }
        }
        submittedNormalizedFoodfanId = idValidation.normalized
    }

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

            const dbFoodfanId = existing?.foodfanId?.trim() ?? ""
            if (!existing || !dbFoodfanId) {
                throw new Error(
                    "กรุณาสร้าง Foodfan ID ก่อน จึงจะสามารถบันทึก Bio, Social Links และ Gallery ได้",
                )
            }

            oldFoodfanIdToRevalidate = dbFoodfanId

            const nowResult = await tx.execute<{ db_now: string | Date }>(
                sql`SELECT now() AS db_now`,
            )
            const rawDbNow = Array.isArray(nowResult)
                ? nowResult[0]?.db_now
                : (nowResult as { rows?: Array<{ db_now?: string | Date }> })?.rows?.[0]?.db_now
            const dbNow = rawDbNow ? new Date(rawDbNow) : new Date()

            const targetFoodfanId = submittedNormalizedFoodfanId ?? dbFoodfanId
            const isChangingExistingId = dbFoodfanId !== targetFoodfanId

            if (isChangingExistingId) {
                const cooldown = getFoodfanIdCooldownStatus(
                    dbFoodfanId,
                    existing.foodfanIdChangedAt,
                    dbNow,
                )
                if (!cooldown.canChange && cooldown.nextChangeAt) {
                    const formattedDate = formatBangkokDateTime(cooldown.nextChangeAt, 'th')
                    throw new Error(
                        `คุณสามารถเปลี่ยน Foodfan ID ได้อีกครั้งในวันที่ ${formattedDate} น. (เหลืออีก ${cooldown.remainingDays} วัน)`,
                    )
                }

                const [duplicate] = await tx
                    .select({ userId: userProfiles.userId })
                    .from(userProfiles)
                    .where(
                        and(
                            sql`lower(btrim(${userProfiles.foodfanId})) = lower(${targetFoodfanId})`,
                            ne(userProfiles.userId, user.id),
                        ),
                    )
                    .limit(1)

                if (duplicate) {
                    throw new Error("Foodfan ID นี้ถูกใช้งานแล้ว กรุณาเลือก ID อื่น")
                }
            }

            await tx
                .update(userProfiles)
                .set({
                    foodfanId: targetFoodfanId,
                    ...(isChangingExistingId ? { foodfanIdChangedAt: sql`now()` } : {}),
                    bio: bioCheck.value,
                    facebookUrl: fbCheck.value,
                    instagramUrl: igCheck.value,
                    tiktokUrl: ttCheck.value,
                    updatedAt: sql`now()`,
                })
                .where(eq(userProfiles.userId, user.id))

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

            newFoodfanIdToRevalidate = targetFoodfanId
        })
    } catch (err: unknown) {
        if (isUniqueConstraintViolation(err)) {
            return { error: "Foodfan ID นี้ถูกใช้งานแล้ว กรุณาเลือก ID อื่น" }
        }
        const message =
            err instanceof Error ? err.message : "ไม่สามารถบันทึกข้อมูลโปรไฟล์ได้"
        return { error: message }
    }

    if (hasNameField || hasAvatarField) {
        const updateUserPayload: Record<string, unknown> = {
            is_profile_customized: true,
            updated_at: new Date().toISOString(),
        }
        if (hasNameField) {
            updateUserPayload.name = validatedName
        }
        if (hasAvatarField) {
            updateUserPayload.avatar_url = avatarUrl || null
        }

        const { error } = await supabase
            .from('users')
            .update(updateUserPayload)
            .eq('id', user.id)

        if (error) return { error: error.message }
    }

    if (removedStoragePaths.length > 0) {
        try {
            await supabase.storage.from('avatars').remove(removedStoragePaths)
        } catch (storageErr) {
            console.error('Failed to cleanup removed profile photos from storage:', storageErr)
        }
    }

    revalidatePath('/', 'layout')
    revalidatePath('/profile')
    if (oldFoodfanIdToRevalidate) {
        revalidatePath(`/profile/${encodeURIComponent(oldFoodfanIdToRevalidate)}`)
    }
    if (newFoodfanIdToRevalidate && newFoodfanIdToRevalidate !== oldFoodfanIdToRevalidate) {
        revalidatePath(`/profile/${encodeURIComponent(newFoodfanIdToRevalidate)}`)
    }

    return {
        success: true,
        foodfanId: newFoodfanIdToRevalidate,
    }
}