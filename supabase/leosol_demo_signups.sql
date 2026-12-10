-- Table for the léosol.com demo funnel (api/demo.js). Run once in the Supabase project
-- whose URL + publishable key are set as SUPABASE_URL / SUPABASE_KEY on Vercel.
create table if not exists public.leosol_demo_signups (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  email text not null check (char_length(email) <= 254 and email ~* '^[^@\s]+@[^@\s]+\.[a-z]{2,}$'),
  demo text not null check (demo ~ '^[a-z0-9-]{1,40}$'),
  wants_news boolean not null default false,
  source text check (source is null or char_length(source) <= 300),
  unique (email, demo)
);
alter table public.leosol_demo_signups enable row level security;
-- The site's publishable key can only add rows; it cannot read, change or delete them.
create policy "site can insert signups" on public.leosol_demo_signups
  for insert to anon with check (true);
grant insert on public.leosol_demo_signups to anon;
revoke select, update, delete on public.leosol_demo_signups from anon;
