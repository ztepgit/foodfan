// src/app/actions/public-profile.ts
"use server";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { db } from "@/src/db";
import { users, userProfiles, userProfilePhotos } from "@/src/db/schema";
import { and, asc, eq, ne, sql } from "drizzle-orm";
import {
  MAX_PROFILE_PHOTOS,
  validateAndNormalizeFoodfanIdForSave,
} from "@/lib/validations/foodfan-id";

export interface PublicProfilePhoto {
  id: string;
  imageUrl: string;
  sortOrder: number;
}

export interface PublicProfileData {
  userId: string;
  foodfanId: string;
  displayName: string | null;
  avatarUrl: string | null;
  emoji: string | null;
  bio: string | null;
  facebookUrl: string | null;
  instagramUrl: string | null;
  tiktokUrl: string | null;
  photos: PublicProfilePhoto[];
}

export interface MyExtendedProfileData {
  foodfanId: string | null;
  foodfanIdChangedAt: string | null;
  bio: string;
  facebookUrl: string;
  instagramUrl: string;
  tiktokUrl: string;
  photos: string[];
}

export interface FoodfanIdAvailabilityResult {
  available: boolean;
  normalized?: string;
  message: string;
}

export async function checkFoodfanIdAvailability(
  rawFoodfanId: string,
): Promise<FoodfanIdAvailabilityResult> {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          } catch {
            // ข้ามการเขียน Cookie หากถูกเรียกจาก Server Component
          }
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { available: false, message: "Unauthorized" };
  }

  const validation = validateAndNormalizeFoodfanIdForSave(rawFoodfanId);
  if (!validation.valid) {
    return {
      available: false,
      message: validation.message,
    };
  }

  const [duplicate] = await db
    .select({ userId: userProfiles.userId })
    .from(userProfiles)
    .where(
      and(
        sql`lower(${userProfiles.foodfanId}) = ${validation.normalized}`,
        ne(userProfiles.userId, user.id),
      ),
    )
    .limit(1);

  if (duplicate) {
    return {
      available: false,
      message: "Foodfan ID นี้ถูกใช้งานแล้ว กรุณาเลือก ID อื่น",
    };
  }

  return {
    available: true,
    normalized: validation.normalized,
    message: `สามารถใช้งาน @${validation.normalized} ได้`,
  };
}

export async function getPublicProfileByFoodfanId(
  rawFoodfanId: string,
): Promise<PublicProfileData | null> {
  // ตรวจสอบรูปแบบ ID และคำสงวนก่อน Query Database (ไม่อนุญาต @ ใน URL /profile/[foodfanId])
  const validation = validateAndNormalizeFoodfanIdForSave(rawFoodfanId);
  if (!validation.valid) {
    return null;
  }

  const normalizedId = validation.normalized;

  const [row] = await db
    .select({
      userId: users.id,
      foodfanId: userProfiles.foodfanId,
      displayName: users.name,
      avatarUrl: users.avatarUrl,
      emoji: users.emoji,
      bio: userProfiles.bio,
      facebookUrl: userProfiles.facebookUrl,
      instagramUrl: userProfiles.instagramUrl,
      tiktokUrl: userProfiles.tiktokUrl,
    })
    .from(userProfiles)
    .innerJoin(users, eq(userProfiles.userId, users.id))
    .where(sql`lower(${userProfiles.foodfanId}) = ${normalizedId}`)
    .limit(1);

  if (!row || !row.foodfanId) {
    return null;
  }

  const photos = await db
    .select({
      id: userProfilePhotos.id,
      imageUrl: userProfilePhotos.imageUrl,
      sortOrder: userProfilePhotos.sortOrder,
    })
    .from(userProfilePhotos)
    .where(eq(userProfilePhotos.userId, row.userId))
    .orderBy(asc(userProfilePhotos.sortOrder))
    .limit(MAX_PROFILE_PHOTOS);

  return {
    userId: row.userId,
    foodfanId: row.foodfanId,
    displayName: row.displayName,
    avatarUrl: row.avatarUrl,
    emoji: row.emoji,
    bio: row.bio,
    facebookUrl: row.facebookUrl,
    instagramUrl: row.instagramUrl,
    tiktokUrl: row.tiktokUrl,
    photos,
  };
}

export async function getMyExtendedProfile(): Promise<MyExtendedProfileData | null> {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          } catch {
            // ข้ามการเขียน Cookie หากถูกเรียกจาก Server Component
          }
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const [profile] = await db
    .select({
      foodfanId: userProfiles.foodfanId,
      foodfanIdChangedAt: userProfiles.foodfanIdChangedAt,
      bio: userProfiles.bio,
      facebookUrl: userProfiles.facebookUrl,
      instagramUrl: userProfiles.instagramUrl,
      tiktokUrl: userProfiles.tiktokUrl,
    })
    .from(userProfiles)
    .where(eq(userProfiles.userId, user.id))
    .limit(1);

  const photos = await db
    .select({
      imageUrl: userProfilePhotos.imageUrl,
    })
    .from(userProfilePhotos)
    .where(eq(userProfilePhotos.userId, user.id))
    .orderBy(asc(userProfilePhotos.sortOrder))
    .limit(MAX_PROFILE_PHOTOS);

  return {
    foodfanId: profile?.foodfanId ?? null,
    foodfanIdChangedAt: profile?.foodfanIdChangedAt
      ? profile.foodfanIdChangedAt.toISOString()
      : null,
    bio: profile?.bio ?? "",
    facebookUrl: profile?.facebookUrl ?? "",
    instagramUrl: profile?.instagramUrl ?? "",
    tiktokUrl: profile?.tiktokUrl ?? "",
    photos: photos.map((p) => p.imageUrl),
  };
}