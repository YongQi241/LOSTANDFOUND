-- #91: admin-only projections. Runtime roles still have no direct access to private tables.
CREATE FUNCTION app.admin_students(p_admin uuid,p_query text,p_limit integer,p_offset integer)
RETURNS TABLE(user_id uuid,full_name text,university_email text,student_id text,
              status text,is_verified boolean,login_locked_until timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM app.users u WHERE u.user_id=p_admin AND u.role='ADMIN'
    AND u.status='ACTIVE' AND u.is_verified) THEN
    RAISE EXCEPTION 'admin required' USING ERRCODE='42501';
  END IF;
  RETURN QUERY
    SELECT u.user_id,u.full_name::text,c.university_email::text,u.student_id::text,
      u.status::text,u.is_verified,u.login_locked_until
    FROM app.users u JOIN private.user_contacts c ON c.user_id=u.user_id
    WHERE u.role='STUDENT' AND (p_query='' OR u.user_id::text=lower(p_query)
      OR strpos(lower(u.full_name),lower(p_query))>0
      OR strpos(lower(c.university_email),lower(p_query))>0
      OR strpos(lower(u.student_id),lower(p_query))>0)
    ORDER BY u.full_name,u.user_id LIMIT least(p_limit,20) OFFSET p_offset;
END $$;

-- #91 authorizes the full school identity email. BR-02 still protects the private post contact.
CREATE FUNCTION app.admin_post_owner(p_admin uuid,p_post uuid)
RETURNS TABLE(user_id uuid,full_name text,university_email text,role text,status text,
              is_verified boolean)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM app.users u WHERE u.user_id=p_admin AND u.role='ADMIN'
    AND u.status='ACTIVE' AND u.is_verified) THEN
    RAISE EXCEPTION 'admin required' USING ERRCODE='42501';
  END IF;
  RETURN QUERY
    SELECT u.user_id,u.full_name::text,c.university_email::text,u.role::text,u.status::text,
      u.is_verified
    FROM app.posts p JOIN app.users u ON u.user_id=p.owner_id
    JOIN private.user_contacts c ON c.user_id=u.user_id
    WHERE p.post_id=p_post AND (p.status='REPORTED' OR
      (p.status IN ('ACTIVE','RESOLVED') AND u.status='ACTIVE'));
END $$;

REVOKE ALL ON FUNCTION app.admin_students(uuid,text,integer,integer),app.admin_post_owner(uuid,uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION app.admin_students(uuid,text,integer,integer),app.admin_post_owner(uuid,uuid) TO lf_api;

-- The public_posts view already excludes banned owners. Preserve terminal decisions and history.
CREATE OR REPLACE FUNCTION app.ban_user(p_admin uuid,p_target uuid,p_reason text) RETURNS void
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
  -- Use the same user-before-post lock order as submit_claim and decide_claim.
  PERFORM 1 FROM app.posts p
    WHERE EXISTS (SELECT 1 FROM app.claims c WHERE c.post_id=p.post_id AND c.status='PENDING'
      AND (c.claimant_id=p_target OR p.owner_id=p_target))
    ORDER BY p.post_id FOR UPDATE;
  UPDATE app.users SET status='BANNED',ban_reason=p_reason WHERE user_id=p_target;
  UPDATE app.sessions SET revoked_at=clock_timestamp() WHERE user_id=p_target AND revoked_at IS NULL;
  WITH changed AS (
    UPDATE app.claims c SET status='CANCELLED',decided_at=clock_timestamp(),
      decision_reason=CASE WHEN c.claimant_id=p_target THEN 'CLAIMANT_BANNED' ELSE 'OWNER_BANNED' END
    FROM app.posts p WHERE p.post_id=c.post_id AND c.status='PENDING'
      AND (c.claimant_id=p_target OR p.owner_id=p_target)
    RETURNING c.post_id,c.claim_id,
      CASE WHEN c.claimant_id=p_target THEN p.owner_id ELSE c.claimant_id END AS recipient
  ) INSERT INTO app.notifications(recipient_id,post_id,claim_id,event_type,message_code)
    SELECT recipient,post_id,claim_id,'CLAIM_DECIDED','CLAIM_CANCELLED' FROM changed;
  INSERT INTO app.moderation_actions(admin_id,target_user_id,action,reason) VALUES(p_admin,p_target,'BAN_USER',p_reason);
  INSERT INTO app.notifications(recipient_id,event_type,message_code) VALUES(p_target,'ACCOUNT_BANNED','ACCOUNT_BANNED');
  INSERT INTO app.integration_tasks(kind,target_user_id) VALUES('REVOKE_SESSIONS',p_target);
END $$;
