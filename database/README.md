# Database Scripts

Run scripts from Supabase SQL Editor. After the historical initialization scripts, apply the SQL files in `supabase/migrations/` in timestamp order to enable current administrator authorization.

## Model Items

- `alter_model_items_add_product_url.sql`: adds an optional HTTP(S) product URL and defaults new items to preorder. Existing rows are unchanged.

- `init_model_items.sql`: creates `model_items`, indexes, updated_at trigger, Storage bucket, and open prototype policies.
- `model_items_open_rls_policies.sql`: historical prototype-only policies. Do not run on the current app: they bypass administrator authorization.
- `alter_model_items_add_gifted_status.sql`: updates the status check constraint to include `gifted`.
- `alter_model_items_simplify_status.sql`: merges legacy statuses into `preorder`, `owned`, and `gifted`.

Model management uses `model_items` and the `model-images` Storage bucket. Current RLS requires the verified administrator account; do not reopen anonymous access to work around a login issue.

## PSN

- `init_psn.sql`: creates PSN accounts, games, trophy, purchase, and monthly snapshot tables.
- `alter_psn_add_title_links.sql`: adds manual/verified links between trophy titles and game records.
- `alter_psn_monthly_snapshots.sql`: adds monthly PSN snapshot tables for month-over-month playtime and trophy deltas.

Monthly snapshots are saved manually from the games list with "记录快照".
The snapshot copies the latest PSN data already stored in the database and does not require valid PSN tokens.
