-- Auth remains the trusted source of confirmation. An out-of-band email change
-- must not leave an eligible school identity/contact replica behind.
CREATE FUNCTION app.sync_auth_verification() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
  UPDATE app.users u SET is_verified=(NEW.email_confirmed_at IS NOT NULL AND EXISTS (
    SELECT 1 FROM private.user_contacts c JOIN app.university_domains d ON d.domain=c.email_domain
    JOIN app.universities s ON s.university_id=d.university_id
    WHERE c.user_id=NEW.id AND c.university_email=lower(NEW.email) AND s.status='APPROVED'))
  WHERE u.user_id=NEW.id;
  RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION app.sync_auth_verification() FROM PUBLIC;
CREATE TRIGGER lostandfound_auth_verification AFTER UPDATE OF email,email_confirmed_at ON auth.users
FOR EACH ROW EXECUTE FUNCTION app.sync_auth_verification();
