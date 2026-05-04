ALTER TABLE "online_users" DROP CONSTRAINT "online_users_user_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "online_users" ADD PRIMARY KEY ("user_id");--> statement-breakpoint
ALTER TABLE "online_users" ALTER COLUMN "user_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "online_users" ADD CONSTRAINT "online_users_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "online_users" DROP COLUMN "id";