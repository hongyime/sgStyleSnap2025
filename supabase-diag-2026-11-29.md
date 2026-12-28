# Supabase diagnosis — step 1 (read-only)

Date: 2026-11-29  
Project: `nztqjmknblelnzpeatyx` (org `iggfqwhbdtwihkkvldje`)

## Scope and evidence

This is a source and configuration inventory. No application code, database
data, Storage objects, schedules, secrets, or deployment state was changed.

The checkout contains `.env.example` only. It declares the names
`VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, but no usable local values.
Server and CI code references runtime/secret variables such as
`SUPABASE_SERVICE_ROLE_KEY`; their values are not present in the repository.
No credential was printed, loaded, or used. Consequently, live database
queries were not attempted: live table sizes, row counts, index sizes, log
ingestion, Storage usage, egress, function invocation counts, and Realtime
connection counts are **not measured** in this report.

The only live-size evidence is the dashboard observation recorded in the brief
on 2026-11-28: **database 41.78 MB**. Against the requested 500 MB free-tier
database allowance, that is approximately **8.36% used** and **458.22 MB
headroom** (arithmetic on the dashboard's MB figure). It is a stale snapshot,
not a verification performed here.

## Findings

### Configuration and access paths

- The browser client is constructed only when both `VITE_SUPABASE_URL` and
  `VITE_SUPABASE_ANON_KEY` exist (`src/lib/supabase.js`). It enables persisted
  sessions and automatic token refresh.
- `api/ping-supabase.js` performs a REST-root health request using
  `SUPABASE_URL`/`VITE_SUPABASE_URL` and an anon key at runtime.
- `api/notifications/notify.js` optionally uses a service-role client to read
  and update notification email status.
- The project reference is hard-coded in the private-media scripts and the two
  private-media Edge handlers. The browser still uses Cloudinary for live media
  according to `.agents/STATE.md`; private-media controls default disabled in
  the migrations. A migration alone does not prove it was applied.

### PostgreSQL inventory

The base schema declares these public application tables:

`users`, `clothes`, `friends`, `outfits`, `outfit_items`, `outfit_likes`,
`likes`, `catalog_items`, `notifications`, `friend_outfit_suggestions`,
`push_subscriptions`, and `notification_preferences`.

The migrations additionally declare these tables:

- `public.keepalive_logs`.
- `public.stylesnap_media_delivery_control` and
  `public.stylesnap_media_bindings`.
- `stylesnap_archive.control`, `reservations`, `binding_publications`,
  `binding_members`, `binding_versions`, `upload_control`, `upload_receipts`,
  and `catalog_adoptions`.
- Supabase-managed `storage.buckets` and `storage.objects` are queried by the
  private-media SQL; the migrations do not create the
  `stylesnap-media-archive` bucket.

The frontend and functions also reference `activities`; the private-media
binding policy allows `outfit_collections` and `outfit_history`. None of those
three tables is created by the checked-in base schema or migrations. Several
client RPCs and query fields likewise exceed the checked-in schema (for
example, catalog `privacy`/`primary_color` and clothes `clothing_type`). This
is an important schema-drift question, not evidence that the live project has
or lacks those objects.

Source-declared indexes already cover common simple lookups: ownership and
category for clothes, ownership/creation time for outfits, friend endpoints
and status, catalog activity/category/search, notification recipient/read/time,
and the principal private-media and receipt keys. Actual index effectiveness
cannot be judged without live `EXPLAIN` and relation-size evidence.

### Client queries, writes, RPCs, auth, and Realtime

- Direct browser/server table access targets: `users`, `clothes`, `friends`,
  `outfits`, `outfit_items`, `outfit_likes`, `catalog_items`,
  `notifications`, `friend_outfit_suggestions`,
  `notification_preferences`, `stylesnap_media_bindings`, and `activities`.
  `likes` and `push_subscriptions` are chiefly represented through schema
  triggers/RPCs and notification functions.
- Writes include closet/outfit/friend/notification/suggestion mutations,
  notification email-status updates, auth-user upserts, and the daily
  keepalive write. They were only identified from code; none ran here.
- Referenced application RPCs include quota checks, friend operations,
  catalog search/adoption operations, profile synchronization, like counters,
  private-media upload/catalog adoption, and the archive publication/control
  procedures. The checked-in SQL defines only a subset, so deployment/schema
  parity should be verified before any optimization change.
- Auth use is Google OAuth plus session/user lookup, auth-state subscriptions,
  sign-out, and profile synchronization. No scheduled Auth export or bulk
  Auth job is present in the repository.
- Realtime is used for `public.notifications`, filtered to the logged-in
  recipient and all row events (`src/services/notificationsService.js`). No
  other client Postgres-change subscription was found.
- There is no `supabase-js` `.functions.invoke()` call. The private upload and
  catalog-adoption clients POST directly to their Edge Function endpoints.

### Edge functions, webhooks, Storage, and scheduled jobs

Checked-in Edge functions are:

- `private-media-upload`: service-side private upload publication path;
  prepared and feature-gated by control rows.
- `private-catalog-adoption`: service-side catalog-to-closet adoption path;
  prepared and feature-gated.
- `send-email-notification`: webhook/direct HTTP notification sender that reads
  users, friendships, preferences, and notifications and updates notification
  delivery fields.
- `send-push-notification`: returns HTTP 501; it has no push-delivery work.
- `sync-auth-users-realtime`: webhook/direct handler that looks up and upserts
  public user records. Its source documents database/Auth webhook use.

There is no checked-in `pg_cron`/Supabase Cron configuration or ingestion
worker. GitHub Actions has one relevant schedule:

- `supabase-keepalive.yml` runs daily at 08:00 UTC. It inserts one
  `keepalive_logs` row then deletes rows older than seven days. In its intended
  steady state, this retains at most roughly seven daily rows (subject to a
  failed delayed cleanup). It causes at least one insert and one delete REST
  request each day, but negligible retained database data.

Private-media migrations intentionally default archive writes, delivery reads,
and uploads to `false`. They also use database, storage, and egress guardrails
before a future archive action. The source control default is 450,000,000 bytes
for database and 800,000,000 bytes for Storage, but those are proposed
application safeguards, not measured Supabase plan usage or a reason to enable
the feature.

No source evidence identifies a Supabase Log Drain, database log retention
setting, or current log-ingestion volume. Therefore log pressure is unknown.

## Current pressure assessment

| Area      | Evidence                                                                                                     | Assessment                                                                                                                     |
| --------- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| Database  | 41.78 MB dashboard snapshot from the brief                                                                   | Low current pressure: about 458.22 MB remains before 500 MB, if the snapshot is current. No per-table attribution.             |
| Storage   | Cloudinary is the documented live provider; private archive is intentionally off                             | Supabase Storage pressure is unmeasured. Do not assume zero: a pre-existing bucket/object set cannot be ruled out from source. |
| Egress    | Browser lists use images and several broad row selects; private archive would add media downloads if enabled | Unmeasured. Cloudinary rather than Supabase appears to be the current image-egress driver.                                     |
| Logs      | No drain or usage metrics in this checkout                                                                   | Unmeasured.                                                                                                                    |
| Realtime  | One recipient-filtered notification channel                                                                  | Likely bounded by active clients and notification activity; no connection/event volume available.                              |
| Functions | Five checked-in functions, including two prepared private-media paths                                        | Invocation and CPU pressure are unmeasured; push function currently returns 501.                                               |

## Ranked optimization levers

The rankings prioritize safe, measurable work. Savings are deliberately marked
unknown where no live baseline exists; a numeric claim would be invented.

1. **Measure first, then set retention for append-only operational records.**
   Candidates are `notifications` (including `email_error` text),
   `friend_outfit_suggestions`, `keepalive_logs`, and—only if activated—the
   archive receipt/version/publication/reservation records. `keepalive_logs`
   already has seven-day cleanup, so its retained saving is effectively
   **0–a few rows**; other table saving is **unknown** until row counts and
   `pg_total_relation_size` are measured. Do not delete historical private
   provenance, receipts, or user content without a product retention decision.

2. **Keep private Supabase media migration disabled until Storage and egress
   headroom are measured.** This avoids all future duplicate retained-image
   bytes and Supabase media-download egress that activation would introduce.
   Savings are **the entire unmeasured future archive footprint**, not a number
   that can be derived from source. This is currently the strongest preventive
   free-tier control, and matches the repository state.

3. **Bound and cache broad reads before traffic grows.**
   `analyticsService` fetches all matching clothes/outfits (and `activities`),
   `weatherService` fetches a full closet with `select('*')`, and the generic
   hybrid API defaults to a 1,000-row limit. Several UI queries also select
   `*`. Add pagination/field projection and short-lived client caching only
   after measuring request frequency and response bytes. Potential database
   read and egress saving is **unknown**; the number of transferred rows per
   invocation is presently unbounded for some paths.

4. **Avoid repeated catalog-filter scans and exact-count requests where a
   cached result is acceptable.** Catalog filter-value helpers page through
   active catalog rows; suggestion status counts use exact counts. Saving is
   **unknown** without catalog cardinality and request rates. This targets
   compute/request pressure, not retained database size.

5. **Use live `EXPLAIN (ANALYZE, BUFFERS)` before adding indexes.** Likely
   composite candidates follow existing query shapes: notification
   `(recipient_id, created_at DESC)`, friend request
   `(receiver_id, status, created_at DESC)`, and active catalog filters.
   Existing individual indexes may already suffice; indexes consume database
   bytes, so estimated net storage saving is **none/negative** and performance
   benefit is **unknown**. Schema drift must be resolved first.

6. **Keep Realtime scoped as it is.** The notification subscription already
   filters by recipient. Savings from further change are **unknown** and
   probably small relative to image/data reads; do not replace it with polling
   without observed connection/event pressure.

## Decisions and evidence needed next

1. Confirm whether the dashboard snapshot is still representative. A read-only
   live inspection needs table/index row counts and sizes, storage totals by
   bucket, egress/log/function/Realtime usage, and query plans for the broad
   reads. No credentials are requested or included here.
2. Decide retention separately for notification history, rejected/settled
   suggestions, and immutable private-media audit/provenance records. The
   latter have explicit preservation and rollback implications.
3. Decide whether private-media migration remains off on the free tier. If it
   is ever considered, measure the full existing image corpus and projected
   monthly reads first; the source safeguards do not prove plan capacity.
4. Reconcile deployed schema with this repository before changing indexes or
   queries. In particular, account for `activities`, `outfit_collections`,
   `outfit_history`, catalog fields used by the client, and the RPC set used by
   the application.
5. Confirm that the daily keepalive is still desired for this project's free
   tier. It is a tiny, deliberately scheduled write/delete workload; this
   report did not pause, alter, or validate it.

## Sources inspected

- `.env.example`, `.gitignore`, and the absence of other local `.env*` files.
- `src/lib/supabase.js`, `src/config/supabase.js`, `src/services/`,
  `src/lib/private-*.js`, `src/api/`, and `api/`.
- `database/schema.sql` and all `supabase/migrations/*.sql`.
- All checked-in `supabase/functions/*` sources.
- `.github/workflows/supabase-keepalive.yml` and related media/storage
  workflows; `scripts/stylesnap_*.py`.
- The 2026-11-28 41.78 MB dashboard observation supplied in
  `supabase-diag-brief-2026-11-29.md`.
