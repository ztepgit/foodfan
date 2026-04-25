ALTER TABLE "spin_logs" ALTER COLUMN "created_at" SET DATA TYPE timestamp with time zone;--> statement-breakpoint
ALTER TABLE "spin_logs" ALTER COLUMN "created_at" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "spin_logs" ADD COLUMN "user_id" uuid;--> statement-breakpoint
ALTER TABLE "spin_logs" ADD COLUMN "user_name" text;--> statement-breakpoint
ALTER TABLE "spin_logs" ADD COLUMN "avatar_url" text;--> statement-breakpoint
ALTER TABLE "spin_logs" ADD COLUMN "menu_name" text DEFAULT 'Secret Menu' NOT NULL;--> statement-breakpoint
ALTER TABLE "spin_logs" ADD COLUMN "nation" text DEFAULT 'all' NOT NULL;--> statement-breakpoint
ALTER TABLE "spin_logs" ADD CONSTRAINT "spin_logs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;