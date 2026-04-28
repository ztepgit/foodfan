ALTER TABLE "donators" DROP CONSTRAINT "donators_user_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "donators" ALTER COLUMN "user_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "donators" ADD CONSTRAINT "donators_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;