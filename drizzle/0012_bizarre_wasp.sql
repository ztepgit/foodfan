ALTER TABLE "online_users" ALTER COLUMN "user_id" SET DATA TYPE uuid;--> statement-breakpoint
ALTER TABLE "donators" ADD COLUMN "emoji" text;--> statement-breakpoint
ALTER TABLE "spin_logs" ADD COLUMN "emoji" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "emoji" text;