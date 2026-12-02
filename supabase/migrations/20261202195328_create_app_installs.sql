/*
# Track app installations

1. Plain-English explanation
- Adds a new table `app_installs` that records one row every time a visitor
  installs the Progressive Web App from the website (or adds it to their home
  screen on iOS).
- Each row captures the date and time of the install plus every piece of
  information the browser can provide about the device, so the store owner can
  see who installed the app and when.

2. New Tables
- `app_installs`
  - `id` (uuid, primary key, auto-generated)
  - `installed_at` (timestamp with time zone, defaults to now — the exact date
    and time of the install)
  - `session_id` (text, nullable — links the install to the existing visitor
    session)
  - `customer_email` (text, nullable — filled in if the visitor had signed in)
  - `customer_name` (text, nullable)
  - `platform` (text, nullable — e.g. Android, iOS, Windows, macOS)
  - `device_type` (text, nullable — mobile, tablet, or desktop)
  - `browser` (text, nullable — e.g. Chrome, Safari, Firefox)
  - `os_version` (text, nullable — operating system version when available)
  - `user_agent` (text, nullable — full raw browser identifier string)
  - `language` (text, nullable — browser language, e.g. en-US)
  - `screen_resolution` (text, nullable — device screen size)
  - `timezone` (text, nullable — visitor's time zone)
  - `referrer` (text, nullable — page or source that led to the install)
  - `install_method` (text, not null, defaults to 'native' — whether the
    install came from the native browser prompt, the app button, or manual
    home-screen instructions)

3. Security
- Enable Row Level Security on `app_installs`.
- Grant INSERT and SELECT to `anon` and `authenticated` (the storefront runs
  without sign-in, and the admin dashboard reads the list).
- Policies: anyone may insert install records (installers are anonymous
  visitors); only the admin dashboard reads them, guarded by an authenticated
  select policy matching the pattern used by the existing visitor tracking
  tables. Update and delete are not granted.
- Index on `installed_at` so the dashboard can list installs newest-first.

4. Notes
- This table intentionally has no owner column: installs are anonymous events,
  like the existing `visitor_carts` tracking.
*/

CREATE TABLE IF NOT EXISTS app_installs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  installed_at timestamptz NOT NULL DEFAULT now(),
  session_id text,
  customer_email text,
  customer_name text,
  platform text,
  device_type text,
  browser text,
  os_version text,
  user_agent text,
  language text,
  screen_resolution text,
  timezone text,
  referrer text,
  install_method text NOT NULL DEFAULT 'native'
);

CREATE INDEX IF NOT EXISTS idx_app_installs_installed_at ON app_installs (installed_at DESC);

ALTER TABLE app_installs ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT ON app_installs TO anon, authenticated;

DROP POLICY IF EXISTS "Anyone can record app installs" ON app_installs;
CREATE POLICY "Anyone can record app installs"
ON app_installs FOR INSERT
TO anon, authenticated
WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated can view app installs" ON app_installs;
CREATE POLICY "Authenticated can view app installs"
ON app_installs FOR SELECT
TO authenticated
USING (true);
