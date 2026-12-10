CREATE TABLE "user_profile_photos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"image_url" text NOT NULL,
	"sort_order" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_profile_photos_user_sort_unique" UNIQUE("user_id","sort_order"),
	CONSTRAINT "user_profile_photos_sort_order_check" CHECK ("user_profile_photos"."sort_order" >= 0 AND "user_profile_photos"."sort_order" <= 3)
);
--> statement-breakpoint
CREATE TABLE "user_profiles" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"foodfan_id" text,
	"foodfan_id_changed_at" timestamp with time zone,
	"bio" text,
	"facebook_url" text,
	"instagram_url" text,
	"tiktok_url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "user_profile_photos" ADD CONSTRAINT "user_profile_photos_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_profiles" ADD CONSTRAINT "user_profiles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "user_profiles_foodfan_id_lower_unique_idx" ON "user_profiles" USING btree (lower("foodfan_id")) WHERE "user_profiles"."foodfan_id" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "user_profiles_foodfan_id_lower_pattern_idx" ON "user_profiles" USING btree (lower("foodfan_id") text_pattern_ops) WHERE "user_profiles"."foodfan_id" IS NOT NULL;

--> statement-breakpoint
ALTER TABLE "user_profiles" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "user_profile_photos" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "Public profiles are viewable by everyone" ON "user_profiles"
  FOR SELECT USING (true);
--> statement-breakpoint
CREATE POLICY "Users can insert own profile" ON "user_profiles"
  FOR INSERT WITH CHECK (auth.uid() = "user_id");
--> statement-breakpoint
CREATE POLICY "Users can update own profile" ON "user_profiles"
  FOR UPDATE USING (auth.uid() = "user_id") WITH CHECK (auth.uid() = "user_id");
--> statement-breakpoint
CREATE POLICY "Public profile photos are viewable by everyone" ON "user_profile_photos"
  FOR SELECT USING (true);
--> statement-breakpoint
CREATE POLICY "Users can insert own profile photos" ON "user_profile_photos"
  FOR INSERT WITH CHECK (auth.uid() = "user_id");
--> statement-breakpoint
CREATE POLICY "Users can update own profile photos" ON "user_profile_photos"
  FOR UPDATE USING (auth.uid() = "user_id") WITH CHECK (auth.uid() = "user_id");
--> statement-breakpoint
CREATE POLICY "Users can delete own profile photos" ON "user_profile_photos"
  FOR DELETE USING (auth.uid() = "user_id");