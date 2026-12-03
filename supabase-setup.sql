create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.stories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 120),
  body text not null check (char_length(trim(body)) between 1 and 10000),
  image_path text,
  created_at timestamptz not null default now()
);

create table if not exists public.story_likes (
  story_id uuid not null references public.stories (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (story_id, user_id)
);

create table if not exists public.story_comments (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null references public.stories (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 1000),
  created_at timestamptz not null default now()
);

create index if not exists stories_created_at_idx
  on public.stories (created_at desc);
create index if not exists story_comments_story_created_idx
  on public.story_comments (story_id, created_at);

grant usage on schema public to anon, authenticated;
grant select on public.profiles, public.stories, public.story_likes, public.story_comments
  to anon, authenticated;
grant insert, update on public.profiles to authenticated;
grant insert, update, delete on public.stories to authenticated;
grant insert, delete on public.story_likes to authenticated;
grant insert, delete on public.story_comments to authenticated;

create or replace function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
      split_part(coalesce(new.email, ''), '@', 1)
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists create_profile_after_signup on auth.users;
create trigger create_profile_after_signup
  after insert on auth.users
  for each row execute procedure public.create_profile_for_new_user();

insert into public.profiles (id, display_name)
select
  id,
  coalesce(
    nullif(trim(raw_user_meta_data ->> 'display_name'), ''),
    split_part(coalesce(email, ''), '@', 1)
  )
from auth.users
on conflict (id) do nothing;

alter table public.profiles enable row level security;
alter table public.stories enable row level security;
alter table public.story_likes enable row level security;
alter table public.story_comments enable row level security;

drop policy if exists "Profiles are visible to everyone" on public.profiles;
create policy "Profiles are visible to everyone"
  on public.profiles for select
  using (true);

drop policy if exists "Users create their own profile" on public.profiles;
create policy "Users create their own profile"
  on public.profiles for insert to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "Users update their own profile" on public.profiles;
create policy "Users update their own profile"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists "Stories are public" on public.stories;
create policy "Stories are public"
  on public.stories for select
  using (true);

drop policy if exists "Authenticated users publish their own stories" on public.stories;
create policy "Authenticated users publish their own stories"
  on public.stories for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Authors update their own stories" on public.stories;
create policy "Authors update their own stories"
  on public.stories for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Authors delete their own stories" on public.stories;
create policy "Authors delete their own stories"
  on public.stories for delete to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Story likes are public" on public.story_likes;
create policy "Story likes are public"
  on public.story_likes for select
  using (true);

drop policy if exists "Users like stories as themselves" on public.story_likes;
create policy "Users like stories as themselves"
  on public.story_likes for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users remove their own likes" on public.story_likes;
create policy "Users remove their own likes"
  on public.story_likes for delete to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Story comments are public" on public.story_comments;
create policy "Story comments are public"
  on public.story_comments for select
  using (true);

drop policy if exists "Users comment as themselves" on public.story_comments;
create policy "Users comment as themselves"
  on public.story_comments for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users delete their own comments" on public.story_comments;
create policy "Users delete their own comments"
  on public.story_comments for delete to authenticated
  using ((select auth.uid()) = user_id);

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'story-images',
  'story-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Story images are public" on storage.objects;
create policy "Story images are public"
  on storage.objects for select
  using (bucket_id = 'story-images');

drop policy if exists "Users upload images to their own folder" on storage.objects;
create policy "Users upload images to their own folder"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'story-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Users update images in their own folder" on storage.objects;
create policy "Users update images in their own folder"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'story-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'story-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Users delete images in their own folder" on storage.objects;
create policy "Users delete images in their own folder"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'story-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
