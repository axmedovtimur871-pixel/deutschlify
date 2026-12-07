-- Mock Test catalog (admin-managed, telc first).
--
-- Design:
--  * A test is a row in mock_tests. cefr_level is OPTIONAL: level grouping is not used in the UI yet,
--    but the column exists so level-based grouping can be added later without a schema change.
--  * exam_type is telc / goethe / osd / custom. Only telc is used now; the others are accepted by the check
--    so the same tables serve them later. Formats are never mixed: each section is tied to one test.
--  * Sections (module) are lesen / hoeren / schreiben / sprechen, each with its own time limit.
--  * Items keep the original question order (position) and their text/options. Correct answers live in
--    mock_test_keys, which only staff can read, so learners never receive the answer key from the table.
--  * Files (PDF, Word, image, audio) are stored in the private bucket mock-test-assets and referenced here.
--  * Only staff (admin, super_admin) write. Learners read a test only once it is published.
--  * Existing tables (exam_attempts, placement_*, assessments, ...) are not changed, except that exam_attempts
--    gets an optional test_id column for future uploaded tests. Existing rows and the built-in A1 bank are untouched.

-- Staff check used only by these policies. Defined here so it does not depend on an undocumented function.
create or replace function public.is_mock_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin', 'super_admin')
  );
$$;

revoke all on function public.is_mock_staff() from public, anon;
grant execute on function public.is_mock_staff() to authenticated;

create table if not exists public.mock_tests (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  exam_type text not null default 'telc' check (exam_type in ('telc', 'goethe', 'osd', 'custom')),
  cefr_level text check (cefr_level is null or cefr_level in ('A1', 'A2', 'B1', 'B2', 'C1', 'C2')),
  title text not null check (char_length(title) between 2 and 160),
  description text not null default '',
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  created_by uuid references auth.users (id) on delete set null,
  published_by uuid references auth.users (id) on delete set null,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.mock_test_sections (
  id uuid primary key default gen_random_uuid(),
  test_id uuid not null references public.mock_tests (id) on delete cascade,
  module text not null check (module in ('lesen', 'hoeren', 'schreiben', 'sprechen')),
  position integer not null default 0,
  time_limit_s integer not null default 1200 check (time_limit_s > 0),
  instructions text not null default '',
  enabled boolean not null default true,
  unique (test_id, module)
);

create table if not exists public.mock_test_items (
  id uuid primary key default gen_random_uuid(),
  test_id uuid not null references public.mock_tests (id) on delete cascade,
  section_id uuid not null references public.mock_test_sections (id) on delete cascade,
  position integer not null default 0,
  item_type text not null check (item_type in ('single_choice', 'multi_choice', 'gap_fill', 'short_text', 'long_text', 'audio_prompt', 'speaking_prompt')),
  prompt text not null default '',
  options jsonb not null default '[]'::jsonb,
  reading_text text,
  needs_review boolean not null default false,
  review_note text,
  created_at timestamptz not null default now()
);

create table if not exists public.mock_test_keys (
  item_id uuid primary key references public.mock_test_items (id) on delete cascade,
  correct jsonb not null default 'null'::jsonb,
  points integer not null default 1 check (points >= 0)
);

create table if not exists public.mock_test_assets (
  id uuid primary key default gen_random_uuid(),
  test_id uuid not null references public.mock_tests (id) on delete cascade,
  kind text not null check (kind in ('pdf', 'docx', 'image', 'audio', 'other')),
  storage_path text not null unique,
  filename text not null,
  mime_type text not null default 'application/octet-stream',
  size_bytes bigint not null default 0 check (size_bytes >= 0),
  uploaded_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists mock_tests_status_idx on public.mock_tests (status);
create index if not exists mock_test_sections_test_idx on public.mock_test_sections (test_id);
create index if not exists mock_test_items_section_idx on public.mock_test_items (section_id, position);
create index if not exists mock_test_assets_test_idx on public.mock_test_assets (test_id);

alter table public.exam_attempts add column if not exists test_id uuid references public.mock_tests (id) on delete set null;
create index if not exists exam_attempts_test_idx on public.exam_attempts (test_id);

alter table public.mock_tests enable row level security;
alter table public.mock_test_sections enable row level security;
alter table public.mock_test_items enable row level security;
alter table public.mock_test_keys enable row level security;
alter table public.mock_test_assets enable row level security;

-- Learners: published tests only. Keys and asset rows are staff-only.
create policy mock_tests_read on public.mock_tests for select to authenticated
  using (status = 'published' or public.is_mock_staff());
create policy mock_tests_staff_write on public.mock_tests for all to authenticated
  using (public.is_mock_staff()) with check (public.is_mock_staff());

create policy mock_sections_read on public.mock_test_sections for select to authenticated
  using (
    public.is_mock_staff()
    or exists (select 1 from public.mock_tests t where t.id = test_id and t.status = 'published')
  );
create policy mock_sections_staff_write on public.mock_test_sections for all to authenticated
  using (public.is_mock_staff()) with check (public.is_mock_staff());

create policy mock_items_read on public.mock_test_items for select to authenticated
  using (
    public.is_mock_staff()
    or exists (select 1 from public.mock_tests t where t.id = test_id and t.status = 'published')
  );
create policy mock_items_staff_write on public.mock_test_items for all to authenticated
  using (public.is_mock_staff()) with check (public.is_mock_staff());

create policy mock_keys_staff on public.mock_test_keys for all to authenticated
  using (public.is_mock_staff()) with check (public.is_mock_staff());

create policy mock_assets_staff on public.mock_test_assets for all to authenticated
  using (public.is_mock_staff()) with check (public.is_mock_staff());

-- Private bucket for uploaded exam files. Only staff can read or write it directly.
-- Learners will get short-lived signed URLs through a server function (not built yet).
insert into storage.buckets (id, name, public)
values ('mock-test-assets', 'mock-test-assets', false)
on conflict (id) do nothing;

create policy mock_assets_bucket_staff_read on storage.objects for select to authenticated
  using (bucket_id = 'mock-test-assets' and public.is_mock_staff());
create policy mock_assets_bucket_staff_write on storage.objects for insert to authenticated
  with check (bucket_id = 'mock-test-assets' and public.is_mock_staff());
create policy mock_assets_bucket_staff_update on storage.objects for update to authenticated
  using (bucket_id = 'mock-test-assets' and public.is_mock_staff())
  with check (bucket_id = 'mock-test-assets' and public.is_mock_staff());
create policy mock_assets_bucket_staff_delete on storage.objects for delete to authenticated
  using (bucket_id = 'mock-test-assets' and public.is_mock_staff());
