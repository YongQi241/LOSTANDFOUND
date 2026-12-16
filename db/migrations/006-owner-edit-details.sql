-- UC-06: private form values belong to the owner of an editable post.
-- No direct table access or change to the accepted-Claim contact APIs.
CREATE FUNCTION app.read_post_edit_details(p_actor uuid, p_post uuid)
RETURNS TABLE(contact_kind text, contact_value text, private_identifier text, storage_location text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = pg_catalog AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM app.posts p
    WHERE p.post_id = p_post AND p.owner_id = p_actor
      AND p.status = 'ACTIVE' AND app.user_can_interact(p_actor)
  ) THEN
    RAISE EXCEPTION 'post edit forbidden' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
    SELECT d.contact_kind::text, d.contact_value::text, d.private_identifier, d.storage_location
    FROM private.post_details d WHERE d.post_id = p_post;
END $$;

REVOKE ALL ON FUNCTION app.read_post_edit_details(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION app.read_post_edit_details(uuid, uuid) TO lf_api;
