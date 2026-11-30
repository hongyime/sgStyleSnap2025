-- pgTAP: RLS + schema contract on core tables. Run with `supabase test db`.
BEGIN;
SELECT plan(8);

SELECT has_table('public', 'clothes', 'clothes exists');
SELECT has_column('public', 'clothes', 'owner_id', 'clothes.owner_id exists');
SELECT col_not_null('public', 'clothes', 'owner_id', 'clothes.owner_id NOT NULL');
SELECT has_table('public', 'users', 'users exists');
SELECT has_table('public', 'friends', 'friends exists (not friendships)');
SELECT hasnt_table('public', 'friendships', 'no legacy friendships table');
SELECT ok((SELECT bool_and(rowsecurity) FROM pg_tables WHERE schemaname='public' AND tablename IN ('clothes','users','friends','outfits','notifications','likes')), 'RLS enabled on core tables');

-- Anonymous role cannot read private clothing.
SET ROLE anon;
SELECT results_eq($$ SELECT count(*)::int FROM public.clothes WHERE privacy='private' $$, $$ VALUES (0) $$, 'anon cannot read private clothes');
RESET ROLE;

SELECT * FROM finish();
ROLLBACK;
