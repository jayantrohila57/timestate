CREATE TABLE "user_notification_preference" (
	"owner_id" text PRIMARY KEY NOT NULL,
	"upload_results" boolean DEFAULT true NOT NULL,
	"import_results" boolean DEFAULT true NOT NULL,
	"action_required" boolean DEFAULT true NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "ai_usage_event" ADD COLUMN "retry_not_before" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "file_upload" ADD COLUMN "deduplicated" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "user_notification" ADD COLUMN "inbox_visible" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "user_notification_preference" ADD CONSTRAINT "user_notification_preference_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ai_usage_model_created_idx" ON "ai_usage_event" USING btree ("provider","model","created_at");--> statement-breakpoint
CREATE INDEX "private_file_owner_content_idx" ON "private_file" USING btree ("owner_id","sha256_hex","size_bytes") WHERE "private_file"."deleted_at" is null;--> statement-breakpoint
CREATE INDEX "user_notification_owner_inbox_idx" ON "user_notification" USING btree ("owner_id","inbox_visible","read_at");
--> statement-breakpoint
-- Hide historical stage noise from the inbox without deleting records or changing read state.
UPDATE "user_notification"
SET "inbox_visible" = false
WHERE "kind" IN ('upload.initiated', 'upload.staged')
   OR ("kind" = 'import.workflow' AND "message" ~ '^Import (waiting_upload|waiting_processing|queued|running):')
   OR ("kind" LIKE 'upload.%' AND EXISTS (
       SELECT 1 FROM "file_upload" f
       WHERE f."owner_id" = "user_notification"."owner_id"
         AND f."id" = "user_notification"."target_id"
         AND f."idempotency_key" LIKE 'import:%'
   ));
