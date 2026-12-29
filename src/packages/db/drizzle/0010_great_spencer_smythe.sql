CREATE EXTENSION IF NOT EXISTS vector;
--> statement-breakpoint
CREATE TABLE "import_workflow_batch" (
	"id" text PRIMARY KEY NOT NULL,
	"owner_id" text NOT NULL,
	"idempotency_key" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "import_workflow_item" (
	"id" text PRIMARY KEY NOT NULL,
	"owner_id" text NOT NULL,
	"batch_id" text NOT NULL,
	"upload_id" text NOT NULL,
	"file_id" text,
	"status" text DEFAULT 'waiting_upload' NOT NULL,
	"stage" text DEFAULT 'upload' NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"consecutive_attempts" integer DEFAULT 0 NOT NULL,
	"run_token" text,
	"lease_until" timestamp with time zone,
	"reason_code" text,
	"chunk_count" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rag_chunk" (
	"file_id" text NOT NULL,
	"ordinal" integer NOT NULL,
	"source_page" integer,
	"row_start" integer NOT NULL,
	"row_end" integer NOT NULL,
	"content" text NOT NULL,
	"embedding" vector(768) NOT NULL,
	CONSTRAINT "rag_chunk_file_id_ordinal_pk" PRIMARY KEY("file_id","ordinal"),
	CONSTRAINT "rag_chunk_rows" CHECK ("rag_chunk"."row_start" > 0 and "rag_chunk"."row_end" >= "rag_chunk"."row_start")
);
--> statement-breakpoint
CREATE TABLE "rag_document" (
	"file_id" text PRIMARY KEY NOT NULL,
	"owner_id" text NOT NULL,
	"source_hash" text NOT NULL,
	"version" text NOT NULL,
	"model" text NOT NULL,
	"chunk_count" integer NOT NULL,
	"indexed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rag_document_positive_chunks" CHECK ("rag_document"."chunk_count" > 0)
);
--> statement-breakpoint
ALTER TABLE "import_workflow_batch" ADD CONSTRAINT "import_workflow_batch_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "import_workflow_item" ADD CONSTRAINT "import_workflow_item_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "import_workflow_item" ADD CONSTRAINT "import_workflow_item_batch_id_import_workflow_batch_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."import_workflow_batch"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "import_workflow_item" ADD CONSTRAINT "import_workflow_item_upload_id_file_upload_id_fk" FOREIGN KEY ("upload_id") REFERENCES "public"."file_upload"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "import_workflow_item" ADD CONSTRAINT "import_workflow_item_file_id_private_file_id_fk" FOREIGN KEY ("file_id") REFERENCES "public"."private_file"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rag_chunk" ADD CONSTRAINT "rag_chunk_file_id_rag_document_file_id_fk" FOREIGN KEY ("file_id") REFERENCES "public"."rag_document"("file_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rag_document" ADD CONSTRAINT "rag_document_file_id_private_file_id_fk" FOREIGN KEY ("file_id") REFERENCES "public"."private_file"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rag_document" ADD CONSTRAINT "rag_document_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "import_workflow_owner_key_unique" ON "import_workflow_batch" USING btree ("owner_id","idempotency_key");--> statement-breakpoint
CREATE INDEX "import_workflow_owner_created_idx" ON "import_workflow_batch" USING btree ("owner_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "import_workflow_upload_unique" ON "import_workflow_item" USING btree ("upload_id");--> statement-breakpoint
CREATE INDEX "import_workflow_batch_owner_idx" ON "import_workflow_item" USING btree ("owner_id","batch_id");--> statement-breakpoint
CREATE INDEX "import_workflow_item_ready_idx" ON "import_workflow_item" USING btree ("status","lease_until");--> statement-breakpoint
CREATE INDEX "rag_document_owner_idx" ON "rag_document" USING btree ("owner_id");
