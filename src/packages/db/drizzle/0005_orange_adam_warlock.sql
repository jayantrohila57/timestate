CREATE TABLE "private_file_metadata" (
	"file_id" text PRIMARY KEY NOT NULL,
	"sha256_hex" text NOT NULL,
	"kind" text NOT NULL,
	"status" text NOT NULL,
	"attempt_id" text NOT NULL,
	"details" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "private_file_metadata" ADD CONSTRAINT "private_file_metadata_file_id_private_file_id_fk" FOREIGN KEY ("file_id") REFERENCES "public"."private_file"("id") ON DELETE no action ON UPDATE no action;