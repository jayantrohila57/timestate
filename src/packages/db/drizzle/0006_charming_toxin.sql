CREATE TABLE "file_category" (
	"file_id" text PRIMARY KEY NOT NULL,
	"owner_id" text NOT NULL,
	"category" text NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "file_tag" (
	"id" text PRIMARY KEY NOT NULL,
	"owner_id" text NOT NULL,
	"name" text NOT NULL,
	"normalized_name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "file_tag_assignment" (
	"file_id" text NOT NULL,
	"tag_id" text NOT NULL,
	"owner_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "file_tag_assignment_file_id_tag_id_pk" PRIMARY KEY("file_id","tag_id")
);
--> statement-breakpoint
ALTER TABLE "file_category" ADD CONSTRAINT "file_category_file_id_private_file_id_fk" FOREIGN KEY ("file_id") REFERENCES "public"."private_file"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "file_category" ADD CONSTRAINT "file_category_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "file_tag" ADD CONSTRAINT "file_tag_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "file_tag_assignment" ADD CONSTRAINT "file_tag_assignment_file_id_private_file_id_fk" FOREIGN KEY ("file_id") REFERENCES "public"."private_file"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "file_tag_assignment" ADD CONSTRAINT "file_tag_assignment_tag_id_file_tag_id_fk" FOREIGN KEY ("tag_id") REFERENCES "public"."file_tag"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "file_tag_assignment" ADD CONSTRAINT "file_tag_assignment_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "file_category_owner_category_idx" ON "file_category" USING btree ("owner_id","category");--> statement-breakpoint
CREATE UNIQUE INDEX "file_tag_owner_normalized_unique" ON "file_tag" USING btree ("owner_id","normalized_name");--> statement-breakpoint
CREATE INDEX "file_tag_assignment_owner_file_idx" ON "file_tag_assignment" USING btree ("owner_id","file_id");