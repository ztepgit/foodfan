ALTER TABLE "payments" ALTER COLUMN "slip_url" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "payments" ALTER COLUMN "slip_url" DROP NOT NULL;