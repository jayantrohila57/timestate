CREATE TABLE "ai_usage_event" (
	"call_id" text NOT NULL,
	"event" text NOT NULL,
	"owner_id" text NOT NULL,
	"provider" text NOT NULL,
	"model" text NOT NULL,
	"operation" text NOT NULL,
	"workflow_id" text,
	"item_id" text,
	"outcome" text,
	"input_tokens" integer,
	"output_tokens" integer,
	"elapsed_ms" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ai_usage_event_call_id_event_pk" PRIMARY KEY("call_id","event")
);
--> statement-breakpoint
CREATE TABLE "user_ai_preference" (
	"owner_id" text PRIMARY KEY NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "ai_usage_event" ADD CONSTRAINT "ai_usage_event_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_ai_preference" ADD CONSTRAINT "user_ai_preference_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ai_usage_owner_created_idx" ON "ai_usage_event" USING btree ("owner_id","created_at");