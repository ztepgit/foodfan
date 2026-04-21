ALTER TABLE "donators" DROP CONSTRAINT "donators_user_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "donators" DROP CONSTRAINT "donators_payment_id_payments_id_fk";
--> statement-breakpoint
ALTER TABLE "payments" DROP CONSTRAINT "payments_user_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "donators" ALTER COLUMN "user_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "donators" ALTER COLUMN "name" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "payments" ALTER COLUMN "user_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "donators" ADD COLUMN "avatar_url" text;--> statement-breakpoint
ALTER TABLE "donators" ADD CONSTRAINT "donators_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "donators" ADD CONSTRAINT "donators_payment_id_payments_id_fk" FOREIGN KEY ("payment_id") REFERENCES "public"."payments"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;