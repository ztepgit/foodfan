CREATE TABLE "stats" (
	"id" text PRIMARY KEY DEFAULT 'global' NOT NULL,
	"total_visits" integer DEFAULT 0 NOT NULL,
	"total_spins" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
