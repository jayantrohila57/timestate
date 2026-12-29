CREATE OR REPLACE FUNCTION import_workflow_record_item_transition() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  end_status text;
  next_stage text;
  stage_order text[] := ARRAY['upload','verifying','metadata','extracting','indexing'];
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO import_workflow_journal (id,owner_id,batch_id,item_id,attempt,stage,substep,status,started_at,ended_at,"timestamp")
    VALUES (gen_random_uuid()::text,NEW.owner_id,NEW.batch_id,NEW.id,0,'upload','registration','completed',NEW.created_at,NEW.created_at,NEW.created_at);
    RETURN NEW;
  END IF;
  IF NEW.status = OLD.status AND NEW.stage = OLD.stage AND NEW.run_token IS NOT DISTINCT FROM OLD.run_token THEN RETURN NEW; END IF;
  IF OLD.status = 'running' THEN
    end_status := CASE WHEN NEW.status='running' OR NEW.status='completed' THEN 'completed' WHEN NEW.status='queued' THEN 'failed' ELSE NEW.status END;
    UPDATE import_workflow_journal SET status=end_status, ended_at=NEW.updated_at,
      reason_code=CASE WHEN end_status='completed' THEN NULL WHEN NEW.status='queued' THEN 'WORKER_RECOVERY' ELSE NEW.reason_code END
    WHERE owner_id=OLD.owner_id AND item_id=OLD.id AND attempt_id=OLD.run_token AND status='running';
  END IF;
  IF NEW.status='running' THEN
    INSERT INTO import_workflow_journal (id,owner_id,batch_id,item_id,attempt,attempt_id,stage,status,started_at,"timestamp")
    VALUES (gen_random_uuid()::text,NEW.owner_id,NEW.batch_id,NEW.id,NEW.attempts,NEW.run_token,NEW.stage,'running',NEW.updated_at,NEW.updated_at);
  ELSIF NEW.status IN ('canceled','failed','blocked','needs_password') THEN
    IF OLD.status <> 'running' AND NOT EXISTS (SELECT 1 FROM import_workflow_journal WHERE owner_id=NEW.owner_id AND item_id=NEW.id AND attempt=NEW.attempts AND stage=NEW.stage AND substep IS NULL AND status=NEW.status) THEN
      INSERT INTO import_workflow_journal (id,owner_id,batch_id,item_id,attempt,attempt_id,stage,status,reason_code,ended_at,"timestamp")
      VALUES (gen_random_uuid()::text,NEW.owner_id,NEW.batch_id,NEW.id,NEW.attempts,OLD.run_token,NEW.stage,NEW.status,NEW.reason_code,NEW.updated_at,NEW.updated_at);
    END IF;
    FOR next_stage IN SELECT unnest(stage_order) LOOP
      IF array_position(stage_order,next_stage)>array_position(stage_order,NEW.stage) THEN
        INSERT INTO import_workflow_journal (id,owner_id,batch_id,item_id,attempt,attempt_id,stage,status,reason_code,"timestamp")
        VALUES (gen_random_uuid()::text,NEW.owner_id,NEW.batch_id,NEW.id,NEW.attempts,OLD.run_token,next_stage,'skipped','NOT_EXECUTED',NEW.updated_at);
      END IF;
    END LOOP;
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION import_workflow_record_upload_transition() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE j import_workflow_item%ROWTYPE;
BEGIN
  IF NEW.status = OLD.status THEN RETURN NEW; END IF;
  SELECT * INTO j FROM import_workflow_item WHERE upload_id=NEW.id AND owner_id=NEW.owner_id;
  IF NOT FOUND THEN RETURN NEW; END IF;
  IF NEW.status='uploading' THEN
    INSERT INTO import_workflow_journal (id,owner_id,batch_id,item_id,attempt,stage,status,started_at,"timestamp") VALUES
      (gen_random_uuid()::text,j.owner_id,j.batch_id,j.id,0,'upload','running',NEW.updated_at,NEW.updated_at);
  ELSIF NEW.status IN ('completed','canceled','failed') THEN
    UPDATE import_workflow_journal SET status=NEW.status, ended_at=NEW.updated_at, reason_code=NEW.error_code
      WHERE owner_id=NEW.owner_id AND item_id=j.id AND stage='upload' AND substep IS NULL AND attempt=0 AND status IN ('running',NEW.status);
    IF NOT FOUND THEN
      INSERT INTO import_workflow_journal (id,owner_id,batch_id,item_id,attempt,stage,status,reason_code,ended_at,"timestamp") VALUES
        (gen_random_uuid()::text,j.owner_id,j.batch_id,j.id,0,'upload',NEW.status,NEW.error_code,NEW.updated_at,NEW.updated_at);
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
