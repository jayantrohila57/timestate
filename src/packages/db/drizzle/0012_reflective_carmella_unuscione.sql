ALTER TABLE "private_folder" DROP CONSTRAINT "private_folder_system_root_check";--> statement-breakpoint
ALTER TABLE "private_folder" ADD CONSTRAINT "private_folder_system_root_check" CHECK ("private_folder"."system_key" is null or ("private_folder"."parent_id" is null and "private_folder"."deleted_at" is null and "private_folder"."system_key" in ('banking','credit_borrowing','retirement','investments','insurance','payments','uncategorized')));--> statement-breakpoint
-- Provision only owners whose existing active unclassified root files need relocation.
INSERT INTO private_folder (id, owner_id, parent_id, name, system_key)
SELECT gen_random_uuid()::text, owners.owner_id, NULL, 'Uncategorized', 'uncategorized'
FROM (SELECT DISTINCT f.owner_id FROM private_file f
WHERE f.folder_id IS NULL AND f.deleted_at IS NULL
AND NOT EXISTS (SELECT 1 FROM file_category c WHERE c.file_id = f.id AND c.owner_id = f.owner_id)) owners
ON CONFLICT (owner_id, system_key) DO NOTHING;
--> statement-breakpoint
UPDATE private_file AS f SET folder_id = root.id
FROM private_folder AS root
WHERE root.owner_id = f.owner_id AND root.system_key = 'uncategorized'
AND root.deleted_at IS NULL AND f.folder_id IS NULL AND f.deleted_at IS NULL
AND NOT EXISTS (SELECT 1 FROM file_category c WHERE c.file_id = f.id AND c.owner_id = f.owner_id);
