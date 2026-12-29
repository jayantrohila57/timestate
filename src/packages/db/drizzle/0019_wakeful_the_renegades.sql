CREATE TABLE "user_ai_credential" (
	"owner_id" text NOT NULL,
	"provider" text NOT NULL,
	"sealed" text NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_ai_credential_owner_id_provider_pk" PRIMARY KEY("owner_id","provider"),
	CONSTRAINT "user_ai_credential_provider_check" CHECK ("user_ai_credential"."provider" in ('google','gateway'))
);
--> statement-breakpoint
ALTER TABLE "ai_usage_event" ADD COLUMN "module" text DEFAULT 'legacy' NOT NULL;--> statement-breakpoint
ALTER TABLE "user_ai_preference" ADD COLUMN "model_selections" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "user_ai_credential" ADD CONSTRAINT "user_ai_credential_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;