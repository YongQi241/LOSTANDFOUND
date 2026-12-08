-- Explicit retries may be concurrent; only one runner owns a task at a time.
ALTER TABLE app.integration_tasks ADD COLUMN lease_token uuid;
ALTER TABLE app.integration_tasks ADD COLUMN lease_until timestamptz;
