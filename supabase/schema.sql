create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 80),
  text text not null check (char_length(btrim(text)) between 1 and 2000),
  photo_path text check (
    photo_path is null
    or photo_path ~ '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(png|jpg|webp|gif)$'
  ),
  created_at timestamptz not null default now()
);

create index if not exists comments_created_at_idx
  on public.comments (created_at desc);

alter table public.comments enable row level security;
revoke all on public.comments from anon, authenticated;
grant select on public.comments to anon, authenticated;
grant insert (name, text, photo_path) on public.comments to anon, authenticated;

drop policy if exists comments_read_public on public.comments;
create policy comments_read_public
  on public.comments
  for select
  to anon, authenticated
  using (true);

drop policy if exists comments_insert_public on public.comments;
create policy comments_insert_public
  on public.comments
  for insert
  to anon, authenticated
  with check (
    char_length(btrim(name)) between 1 and 80
    and char_length(btrim(text)) between 1 and 2000
  );

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'comment-photos',
  'comment-photos',
  true,
  5242880,
  array['image/png', 'image/jpeg', 'image/webp', 'image/gif']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists comment_photos_read_public on storage.objects;
create policy comment_photos_read_public
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'comment-photos');

drop policy if exists comment_photos_upload_public on storage.objects;
create policy comment_photos_upload_public
  on storage.objects
  for insert
  to anon, authenticated
  with check (
    bucket_id = 'comment-photos'
    and name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(png|jpg|webp|gif)$'
  );
