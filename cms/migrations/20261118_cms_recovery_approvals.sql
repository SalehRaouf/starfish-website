-- Applied to Supabase project Sea Bird CMS on 2026-11-18.
-- Private schema; deliberately no anon/authenticated policies.
CREATE TABLE IF NOT EXISTS seabird_private.cms_recovery_requests (
 id text PRIMARY KEY,
 email text NOT NULL,
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','processing','approved','rejected')),
 created text NOT NULL,
 reviewed text,
 reviewer text
);
CREATE INDEX IF NOT EXISTS cms_recovery_requests_status_created
 ON seabird_private.cms_recovery_requests(status,created DESC);
ALTER TABLE seabird_private.cms_recovery_requests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE seabird_private.cms_recovery_requests FROM PUBLIC, anon, authenticated;
