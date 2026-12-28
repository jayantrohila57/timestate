CREATE TABLE "file_upload" (
	"id" text PRIMARY KEY NOT NULL,
	"owner_id" text NOT NULL,
	"folder_id" text,
	"idempotency_key" text NOT NULL,
	"file_name" text NOT NULL,
	"mime_type" text NOT NULL,
	"total_bytes" bigint NOT NULL,
	"received_bytes" bigint DEFAULT 0 NOT NULL,
	"sha256_hex" text,
	"status" text NOT NULL,
	"file_id" text,
	"error_code" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "file_upload_chunk" (
	"upload_id" text NOT NULL,
	"chunk_index" integer NOT NULL,
	"size_bytes" bigint NOT NULL,
	"sha256_hex" text NOT NULL,
	"object_key" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "file_upload_chunk_upload_id_chunk_index_pk" PRIMARY KEY("upload_id","chunk_index"),
	CONSTRAINT "file_upload_chunk_object_key_unique" UNIQUE("object_key")
);
--> statement-breakpoint
CREATE TABLE "user_notification" (
	"id" text PRIMARY KEY NOT NULL,
	"owner_id" text NOT NULL,
	"event_key" text NOT NULL,
	"kind" text NOT NULL,
	"message" text NOT NULL,
	"target_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"read_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "file_upload" ADD CONSTRAINT "file_upload_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "file_upload" ADD CONSTRAINT "file_upload_folder_id_private_folder_id_fk" FOREIGN KEY ("folder_id") REFERENCES "public"."private_folder"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "file_upload" ADD CONSTRAINT "file_upload_file_id_private_file_id_fk" FOREIGN KEY ("file_id") REFERENCES "public"."private_file"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "file_upload_chunk" ADD CONSTRAINT "file_upload_chunk_upload_id_file_upload_id_fk" FOREIGN KEY ("upload_id") REFERENCES "public"."file_upload"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_notification" ADD CONSTRAINT "user_notification_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "file_upload_owner_key_unique" ON "file_upload" USING btree ("owner_id","idempotency_key");--> statement-breakpoint
CREATE INDEX "file_upload_owner_status_idx" ON "file_upload" USING btree ("owner_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "user_notification_owner_event_unique" ON "user_notification" USING btree ("owner_id","event_key");--> statement-breakpoint
CREATE INDEX "user_notification_owner_read_idx" ON "user_notification" USING btree ("owner_id","read_at");