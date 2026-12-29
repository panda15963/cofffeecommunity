-- Replace partial unique index with a standard unique index so PostgREST
-- `upsert(..., { onConflict: "external_source,external_id" })` matches cleanly.
-- PostgreSQL naturally allows multiple (NULL, NULL) rows in a standard unique index.
drop index if exists public.idx_cafes_external_unique;
create unique index idx_cafes_external_unique
  on public.cafes (external_source, external_id);
