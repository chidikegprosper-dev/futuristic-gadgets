/*
# Fix app installs read policy for anonymous admin panel

1. Plain-English explanation
- The admin dashboard authenticates with a password inside the app, not through
  a database account, so its database requests run as the anonymous role.
- The previous read policy on `app_installs` only allowed signed-in database
  users to read installs, which would have made the install list appear empty
  in the admin panel.
- This widens the read policy to match the existing `visitor_carts` tracking
  table: both anonymous and signed-in roles can read install records. Writes
  remain insert-only (no update or delete policies).

2. Security changes
- Replaces the `Authenticated can view app installs` policy with one scoped to
  both `anon` and `authenticated`. RLS stays enabled.
*/

DROP POLICY IF EXISTS "Authenticated can view app installs" ON app_installs;

CREATE POLICY "Anyone can view app installs"
ON app_installs FOR SELECT
TO anon, authenticated
USING (true);
