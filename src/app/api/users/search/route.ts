// src/app/api/users/search/route.ts
import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { db } from "@/src/db";
import { users, userProfiles } from "@/src/db/schema";
import { and, asc, eq, isNotNull, like, ne, sql } from "drizzle-orm";
import {
  isValidFoodfanIdSearchQuery,
  normalizeFoodfanIdSearch,
} from "@/lib/validations/foodfan-id";

export interface UserSearchResultItem {
  userId: string;
  foodfanId: string;
  displayName: string;
  avatarUrl: string | null;
}

export async function GET(request: NextRequest) {
  try {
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
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          },
        },
      },
    );

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const rawQuery = request.nextUrl.searchParams.get("q") ?? "";
    const normalized = normalizeFoodfanIdSearch(rawQuery);

    if (!isValidFoodfanIdSearchQuery(normalized)) {
      return NextResponse.json({
        results: [] satisfies UserSearchResultItem[],
      });
    }

    const escapedPrefix = normalized.replace(/[%_\\]/g, "\\$&");

    const rows = await db
      .select({
        userId: users.id,
        foodfanId: userProfiles.foodfanId,
        displayName: users.name,
        avatarUrl: users.avatarUrl,
      })
      .from(userProfiles)
      .innerJoin(users, eq(userProfiles.userId, users.id))
      .where(
        and(
          isNotNull(userProfiles.foodfanId),
          ne(userProfiles.userId, user.id),
          like(sql`lower(${userProfiles.foodfanId})`, `${escapedPrefix}%`),
        ),
      )
      .orderBy(
        sql`CASE WHEN lower(${userProfiles.foodfanId}) = ${normalized} THEN 0 ELSE 1 END`,
        asc(sql`lower(${userProfiles.foodfanId})`),
      )
      .limit(10);

    const results: UserSearchResultItem[] = rows
      .filter((r): r is typeof r & { foodfanId: string } =>
        Boolean(r.foodfanId),
      )
      .map((r) => ({
        userId: r.userId,
        foodfanId: r.foodfanId,
        displayName: r.displayName || r.foodfanId,
        avatarUrl: r.avatarUrl ?? null,
      }));

    return NextResponse.json({ results });
  } catch (error) {
    console.error("Failed to search users by Foodfan ID:", error);
    return NextResponse.json(
      { error: "Failed to search users" },
      { status: 500 },
    );
  }
}