CREATE TABLE "audit_log" (
	"id" text PRIMARY KEY NOT NULL,
	"action_id" text NOT NULL,
	"occurred_at" timestamp with time zone NOT NULL,
	"actor_id" text,
	"execution_id" text,
	"target_type" text,
	"target_id" text,
	"metadata" jsonb
);