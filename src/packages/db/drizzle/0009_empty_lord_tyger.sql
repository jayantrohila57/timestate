ALTER TABLE "private_folder" ADD COLUMN "system_key" text;--> statement-breakpoint
CREATE UNIQUE INDEX "private_folder_owner_system_key_uidx" ON "private_folder" USING btree ("owner_id","system_key");--> statement-breakpoint
ALTER TABLE "private_folder" ADD CONSTRAINT "private_folder_system_root_check" CHECK ("private_folder"."system_key" is null or ("private_folder"."parent_id" is null and "private_folder"."deleted_at" is null and "private_folder"."system_key" in ('banking','credit_borrowing','retirement','investments','insurance','payments')));--> statement-breakpoint
WITH roots(system_key,name) AS (VALUES ('banking','Banking'),('credit_borrowing','Credit & Borrowing'),('retirement','Retirement'),('investments','Investments'),('insurance','Insurance'),('payments','Payments')),
unique_matches AS (
  SELECT f.owner_id, min(f.id) AS id, r.system_key
  FROM private_folder f JOIN roots r ON r.name=f.name
  WHERE f.parent_id IS NULL AND f.deleted_at IS NULL AND f.system_key IS NULL
  GROUP BY f.owner_id,r.system_key HAVING count(*)=1
)
UPDATE private_folder f SET system_key=m.system_key FROM unique_matches m WHERE f.id=m.id;
--> statement-breakpoint
INSERT INTO private_folder (id,owner_id,parent_id,name,system_key)
SELECT gen_random_uuid()::text,u.id,NULL,r.name,r.system_key FROM "user" u
CROSS JOIN (VALUES ('banking','Banking'),('credit_borrowing','Credit & Borrowing'),('retirement','Retirement'),('investments','Investments'),('insurance','Insurance'),('payments','Payments')) r(system_key,name)
WHERE NOT EXISTS (SELECT 1 FROM private_folder f WHERE f.owner_id=u.id AND f.parent_id IS NULL AND f.deleted_at IS NULL AND f.name=r.name)
ON CONFLICT (owner_id,system_key) DO NOTHING;
