-- PA5 changes to the frozen PA3 reference. BA handoff takes precedence.
CREATE OR REPLACE FUNCTION app.assert_post_complete() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
DECLARE id uuid; p app.posts; n integer;
BEGIN
  id := CASE WHEN TG_OP='DELETE' THEN OLD.post_id ELSE NEW.post_id END;
  SELECT * INTO p FROM app.posts WHERE post_id=id;
  IF NOT FOUND THEN RETURN NULL; END IF;
  SELECT count(*) INTO n FROM app.post_images WHERE post_id=id;
  IF n > 5 OR (p.post_type='FOUND' AND n < 1) OR
     NOT EXISTS (SELECT 1 FROM private.post_details WHERE post_id=id) THEN
    RAISE EXCEPTION 'contact required; FOUND 1..5 images, LOST 0..5' USING ERRCODE='23514';
  END IF;
  IF EXISTS (SELECT 1 FROM app.claims WHERE post_id=id AND status='ACCEPTED') AND
     NOT (p.status='RESOLVED' OR (p.status='REPORTED' AND p.previous_status='RESOLVED') OR
          (p.status='CLOSED' AND p.close_reason='ADMIN_REMOVED')) THEN
    RAISE EXCEPTION 'accepted Claim must resolve its post' USING ERRCODE='23514';
  END IF;
  IF (p.status IN ('RESOLVED','CLOSED') OR (p.status='REPORTED' AND p.previous_status='RESOLVED'))
     AND EXISTS (SELECT 1 FROM app.claims WHERE post_id=id AND status='PENDING') THEN
    RAISE EXCEPTION 'resolved/closed post cannot retain pending Claims' USING ERRCODE='23514';
  END IF;
  RETURN NULL;
END $$;

-- BA rule 3: both parties need an accepted Claim; owner has no early bypass.
CREATE OR REPLACE FUNCTION app.read_post_contact(p_viewer uuid,p_post uuid)
RETURNS TABLE(contact_kind text,contact_value text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = pg_catalog AS $$
DECLARE p app.posts;
BEGIN
  SELECT * INTO p FROM app.posts WHERE post_id=p_post;
  IF NOT FOUND OR p.status<>'RESOLVED' OR NOT app.user_can_interact(p_viewer)
     OR NOT app.user_can_interact(p.owner_id) OR NOT EXISTS (
       SELECT 1 FROM app.claims c WHERE c.post_id=p_post AND c.status='ACCEPTED'
         AND app.user_can_interact(c.claimant_id)
         AND (p_viewer=p.owner_id OR p_viewer=c.claimant_id)) THEN
    RAISE EXCEPTION 'accepted Claim and eligible parties required' USING ERRCODE='42501';
  END IF;
  RETURN QUERY SELECT d.contact_kind::text,d.contact_value::text FROM private.post_details d WHERE d.post_id=p_post;
END $$;

CREATE FUNCTION app.guard_post_catalog() RETURNS trigger
LANGUAGE plpgsql SET search_path=pg_catalog AS $$
BEGIN
  IF NEW.campus_id IS DISTINCT FROM OLD.campus_id AND NOT EXISTS (
    SELECT 1 FROM app.campuses c JOIN app.universities u USING(university_id)
    WHERE c.campus_id=NEW.campus_id AND c.is_active AND u.status='APPROVED') THEN
    RAISE EXCEPTION 'unavailable campus' USING ERRCODE='23514';
  END IF;
  IF NEW.category_id IS DISTINCT FROM OLD.category_id AND NOT EXISTS (
    SELECT 1 FROM app.categories WHERE category_id=NEW.category_id AND is_active) THEN
    RAISE EXCEPTION 'unavailable category' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER post_catalog_guard BEFORE UPDATE ON app.posts
FOR EACH ROW EXECUTE FUNCTION app.guard_post_catalog();

-- Image replacement still runs guard_image/deferred completeness checks.
GRANT DELETE ON app.post_images TO lf_api;

-- All lifecycle paths preserve append-only history and transactional events.
CREATE FUNCTION app.finish_post(p_actor uuid,p_post uuid,p_action text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE p app.posts;
BEGIN
  PERFORM 1 FROM app.users WHERE user_id=p_actor FOR UPDATE;
  SELECT * INTO p FROM app.posts WHERE post_id=p_post FOR UPDATE;
  IF p.post_id IS NULL THEN RAISE EXCEPTION 'post missing' USING ERRCODE='P0002'; END IF;
  IF p.owner_id<>p_actor OR NOT app.user_can_interact(p_actor) THEN
    RAISE EXCEPTION 'owner required' USING ERRCODE='42501';
  END IF;
  IF p.status<>'ACTIVE' OR p_action NOT IN ('RESOLVE','DELETE') THEN
    RAISE EXCEPTION 'post state conflict' USING ERRCODE='P0001';
  END IF;
  WITH changed AS (
    UPDATE app.claims SET status=CASE WHEN p_action='RESOLVE' THEN 'REJECTED' ELSE 'CANCELLED' END,
      decided_at=clock_timestamp(),decision_reason=CASE WHEN p_action='RESOLVE' THEN 'OWNER_RESOLVED' ELSE 'OWNER_DELETED' END
    WHERE post_id=p_post AND status='PENDING' RETURNING *
  ) INSERT INTO app.notifications(recipient_id,post_id,claim_id,event_type,message_code)
    SELECT claimant_id,post_id,claim_id,'CLAIM_DECIDED',
      CASE WHEN p_action='RESOLVE' THEN 'CLAIM_REJECTED' ELSE 'CLAIM_CANCELLED' END FROM changed;
  IF p_action='RESOLVE' THEN
    UPDATE app.posts SET status='RESOLVED' WHERE post_id=p_post;
  ELSE
    UPDATE app.posts SET status='CLOSED',close_reason='OWNER_DELETED',closed_at=clock_timestamp() WHERE post_id=p_post;
  END IF;
END $$;

CREATE FUNCTION app.ban_user(p_admin uuid,p_target uuid,p_reason text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE target app.users;
BEGIN
  PERFORM 1 FROM app.users WHERE user_id IN (p_admin,p_target) ORDER BY user_id FOR UPDATE;
  IF NOT EXISTS (SELECT 1 FROM app.users WHERE user_id=p_admin AND role='ADMIN'
    AND status='ACTIVE' AND is_verified) THEN RAISE EXCEPTION 'admin required' USING ERRCODE='42501'; END IF;
  SELECT * INTO target FROM app.users WHERE user_id=p_target;
  IF target.user_id IS NULL THEN RAISE EXCEPTION 'user missing' USING ERRCODE='P0002'; END IF;
  IF target.role='ADMIN' THEN RAISE EXCEPTION 'cannot ban admin' USING ERRCODE='42501'; END IF;
  IF target.status<>'ACTIVE' THEN RAISE EXCEPTION 'already banned' USING ERRCODE='P0001'; END IF;
  PERFORM 1 FROM app.posts WHERE post_id IN (SELECT post_id FROM app.claims WHERE claimant_id=p_target AND status='PENDING')
    ORDER BY post_id FOR UPDATE;
  UPDATE app.users SET status='BANNED',ban_reason=p_reason WHERE user_id=p_target;
  UPDATE app.sessions SET revoked_at=clock_timestamp() WHERE user_id=p_target AND revoked_at IS NULL;
  WITH changed AS (
    UPDATE app.claims SET status='CANCELLED',decision_reason='CLAIMANT_BANNED',decided_at=clock_timestamp()
    WHERE claimant_id=p_target AND status='PENDING' RETURNING *
  ) INSERT INTO app.notifications(recipient_id,post_id,claim_id,event_type,message_code)
    SELECT claimant_id,post_id,claim_id,'CLAIM_DECIDED','CLAIM_CANCELLED' FROM changed;
  INSERT INTO app.moderation_actions(admin_id,target_user_id,action,reason) VALUES(p_admin,p_target,'BAN_USER',p_reason);
  INSERT INTO app.notifications(recipient_id,event_type,message_code) VALUES(p_target,'ACCOUNT_BANNED','ACCOUNT_BANNED');
  INSERT INTO app.integration_tasks(kind,target_user_id) VALUES('REVOKE_SESSIONS',p_target);
END $$;

REVOKE ALL ON FUNCTION app.guard_post_catalog(),app.finish_post(uuid,uuid,text),app.ban_user(uuid,uuid,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION app.finish_post(uuid,uuid,text),app.ban_user(uuid,uuid,text) TO lf_api;
