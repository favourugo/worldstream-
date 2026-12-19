# WORLDSTREAM
Global free-to-watch TV and movie discovery platform. Web + Android starter implementation.

## Included
- Responsive React + TypeScript + Vite app, installable as an Android app shell with Capacitor.
- Home, Live TV, Movies, TV Guide and My List screens.
- Search, country/category/era filters, local watchlist persistence and detail panels.
- Supabase client connection (optional until configured).
- Supabase SQL schema with Row Level Security and explicit rights-review fields.
- Admin-only Edge Function to import IPTV-org channel directory metadata and optional TMDB movie metadata.
- Safety-by-default: imported channel stream URLs are not enabled; movie metadata is not presented as viewing availability.

## Run the web app
1. Install Node.js 20+.
2. `npm install`
3. `cp .env.example .env` and optionally fill Supabase URL and publishable/anon key.
4. `npm run dev`
5. `npm run build` for production web assets.

Without Supabase configured, the app runs with clearly labelled sample records. With Supabase configured, it reads the live catalogue tables.

## Create Android project
1. `npm install`
2. `npm run build`
3. `npx cap add android`
4. `npx cap sync android`
5. `npx cap open android` and build/sign the release AAB in Android Studio.

The Android wrapper uses the same web application bundle. Test HLS playback, deep links, app lifecycle, orientation, device/network conditions and accessibility on physical devices before release.

## Supabase setup
1. Create a Supabase project.
2. Install Supabase CLI and link the project: `supabase login` then `supabase link --project-ref YOUR_PROJECT_REF`.
3. Apply schema: `supabase db push`.
4. Set Edge Function secrets (never put service-role keys in browser env):
   - `CATALOG_SYNC_SECRET` — long random secret for the admin import endpoint.
   - `TMDB_API_READ_ACCESS_TOKEN` — optional TMDB read token.
5. Deploy: `supabase functions deploy catalog-sync`.
6. Invoke the function from a trusted admin/CI job using `Authorization: Bearer $CATALOG_SYNC_SECRET`.

## Integration and rights workflow
- IPTV-org API is used as a channel directory metadata source. It is not a blanket grant to redistribute streams. Review source terms and rights for every stream and territory.
- TMDB is used for movie metadata only. Confirm TMDB commercial/API terms and attribution before a revenue-generating public launch. TMDB metadata does not establish that a film is free to stream.
- Add stream URLs only through an admin review workflow. Set `streams.rights_status='approved'`, `is_enabled=true`, and `verified_at` only after documentary evidence confirms the platform has permission for the relevant territories and business model.
- For movies, add `movie_availability` rows and approve them only after confirming free/ad-supported distribution rights and geographic scope.
- Never proxy, rehost, strip DRM, bypass geo-restrictions or circumvent broadcaster controls. Respect takedown notices and source terms.

## Production items still required
- Admin dashboard and role-based rights approval workflow.
- Secure stream health checks, allowlisted domains and URL validation.
- EPG ingestion and time-zone localization.
- A real playback component and device testing. `hls.js` and `expo-video` are selected technologies; this starter intentionally does not autoplay unverified URLs.
- TMDB attribution and commercial agreement where required.
- Consent-management platform, ad partner approval, frequency caps and child-directed advertising safeguards.
- Monitoring, error reporting, rate limiting, backups, CDN strategy, privacy policy, terms, copyright/takedown workflow and regional compliance.
- Real account flows and server-side watchlist/history sync. Guest browsing and local watchlist work without login.

## Environment and security
Only the Supabase publishable/anon key belongs in the browser. Never expose `service_role`, TMDB secret tokens, ad network secrets or the sync secret in `VITE_*` variables or mobile bundles.

## Admin Control Centre (added in 0.2)
- Open the **Admin** item in the app navigation. It is protected by Supabase Auth and the `user_roles` table; a signed-in non-admin is denied.
- Apply `supabase/migrations/0002_admin_control_centre.sql` after the initial migration.
- Register the owner account through Supabase Auth, then assign the first administrator manually in the Supabase SQL editor. Replace the email below with the registered address:

```sql
insert into public.user_roles (user_id, role)
select id, 'admin' from auth.users where email = 'OWNER_EMAIL_HERE'
on conflict (user_id, role) do nothing;
```

- The admin interface currently supports catalogue overview counts, adding channel directory records, adding movie metadata, and registering sources for legal review.
- New records are deliberately unreviewed. The admin UI does not yet implement full edit/delete workflows, stream approval, EPG management, or audit-event writing. Do not enable playback until rights and technical validation are completed.
- Admin role grants are never self-service. Use the trusted Supabase SQL editor or a controlled server-side process. Enable MFA for owner accounts before public launch.

## Build an Android APK without a local computer

A GitHub Actions workflow is included at `.github/workflows/android-apk.yml`. Push this project to a GitHub repository whose default branch is `main`. From your Android phone, open the repository on GitHub, select **Actions**, choose **Build WORLDSTREAM Android APK**, tap **Run workflow**, and wait for the run to finish. Download the `WORLDSTREAM-Android-APK` artifact from the run page, extract it, and install `app-debug.apk`. Android may ask you to allow installs from the browser or file manager. This is a debug/testing APK, not a signed Play Store release. Production backend configuration and authorized streaming sources are still required.
