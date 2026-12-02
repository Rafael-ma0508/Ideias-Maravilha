-- Ideias Maravilha — base de dados (Supabase)
-- Colar tudo no SQL Editor do Supabase e carregar em "Run". Pode ser executado mais de uma vez.

-- ── ADMINISTRADORES ────────────────────────────────────────────────
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

drop policy if exists "admins see themselves" on public.admins;
create policy "admins see themselves" on public.admins for select using (user_id = auth.uid());

-- ── CATEGORIAS ─────────────────────────────────────────────────────
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  section text not null check (section in ('madeira','epoxi')),
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (char_length(name) between 1 and 80),
  sort int not null default 0,
  visible boolean not null default true,
  cover_image_id uuid,
  created_at timestamptz not null default now(),
  unique (section, slug)
);

-- ── IMAGENS ────────────────────────────────────────────────────────
create table if not exists public.images (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id) on delete cascade,
  path text not null,          -- imagem grande (webp) no bucket "gallery"
  thumb_path text not null,    -- miniatura (webp)
  width int, height int,
  sort int not null default 0,
  featured boolean not null default false,  -- aparece na página inicial
  legacy_path text unique,     -- caminho no antigo repositório GitHub (migração)
  created_at timestamptz not null default now()
);
create index if not exists images_category_sort on public.images (category_id, sort);

alter table public.categories drop constraint if exists categories_cover_fk;
alter table public.categories add constraint categories_cover_fk
  foreign key (cover_image_id) references public.images(id) on delete set null;

-- ── AVALIAÇÕES ─────────────────────────────────────────────────────
-- Se existir a tabela "reviews" do site antigo (sem a coluna legacy_id), guarda-a como "reviews_legacy".
do $$
begin
  if to_regclass('public.reviews') is not null and not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'reviews' and column_name = 'legacy_id'
  ) then
    alter table public.reviews rename to reviews_legacy;
  end if;
end $$;

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 2 and 80),
  rating smallint not null check (rating between 1 and 5),
  comment text not null check (char_length(trim(comment)) between 3 and 2000),
  reply text check (reply is null or char_length(reply) <= 2000),
  replied_at timestamptz,
  legacy_id text unique,
  created_at timestamptz not null default now()
);

-- Copiar as avaliações antigas (tolerante a colunas em falta; não duplica se for executado outra vez).
do $$
begin
  if to_regclass('public.reviews_legacy') is not null then
    insert into public.reviews (name, rating, comment, reply, replied_at, created_at, legacy_id)
    select left(trim(j->>'name'), 80),
           least(5, greatest(1, coalesce(round((j->>'rating')::numeric)::int, 5))),
           left(trim(j->>'comment'), 2000),
           nullif(left(j->>'reply', 2000), ''),
           case when coalesce(j->>'reply', '') <> '' then coalesce((j->>'created_at')::timestamptz, now()) end,
           coalesce((j->>'created_at')::timestamptz,
                    case when j->>'date' ~ '^\d{1,2}/\d{1,2}/\d{4}$' then to_timestamp(j->>'date', 'DD/MM/YYYY') end,
                    now()),
           'old-' || (j->>'id')
    from (select to_jsonb(r) as j from public.reviews_legacy r) s
    where char_length(trim(coalesce(j->>'name', ''))) >= 2
      and char_length(trim(coalesce(j->>'comment', ''))) >= 3
    on conflict (legacy_id) do nothing;

    -- A tabela antiga deixa de estar acessível pelo site.
    alter table public.reviews_legacy enable row level security;
    revoke all on public.reviews_legacy from anon, authenticated;
  end if;
end $$;

-- ── SEGURANÇA (RLS) ────────────────────────────────────────────────
alter table public.categories enable row level security;
alter table public.images     enable row level security;
alter table public.reviews    enable row level security;

drop policy if exists "public read categories" on public.categories;
create policy "public read categories" on public.categories for select using (visible or public.is_admin());
drop policy if exists "admin write categories" on public.categories;
create policy "admin write categories" on public.categories for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "public read images" on public.images;
create policy "public read images" on public.images for select using (true);
drop policy if exists "admin write images" on public.images;
create policy "admin write images" on public.images for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "public read reviews" on public.reviews;
create policy "public read reviews" on public.reviews for select using (true);
-- Visitantes só podem criar uma avaliação nova, sem resposta e com data automática.
drop policy if exists "public insert reviews" on public.reviews;
create policy "public insert reviews" on public.reviews for insert to anon, authenticated
  with check (reply is null and replied_at is null and legacy_id is null
              and created_at between now() - interval '1 minute' and now() + interval '1 minute');
drop policy if exists "admin insert reviews" on public.reviews;
create policy "admin insert reviews" on public.reviews for insert with check (public.is_admin());
drop policy if exists "admin update reviews" on public.reviews;
create policy "admin update reviews" on public.reviews for update using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin delete reviews" on public.reviews;
create policy "admin delete reviews" on public.reviews for delete using (public.is_admin());

-- Limite anti-spam: no máximo 5 avaliações por minuto no site inteiro.
create or replace function public.reviews_rate_limit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.legacy_id is null and not public.is_admin() and
     (select count(*) from public.reviews where legacy_id is null and created_at > now() - interval '1 minute') >= 5 then
    raise exception 'Demasiadas avaliações num curto espaço de tempo. Tente daqui a um minuto.';
  end if;
  return new;
end $$;
drop trigger if exists reviews_rate_limit on public.reviews;
create trigger reviews_rate_limit before insert on public.reviews
  for each row execute function public.reviews_rate_limit();

-- ── ARMAZENAMENTO DE IMAGENS ───────────────────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('gallery', 'gallery', true, 5242880, array['image/webp','image/jpeg','image/png'])
on conflict (id) do update set public = true, file_size_limit = 5242880,
  allowed_mime_types = array['image/webp','image/jpeg','image/png'];

drop policy if exists "admin upload gallery" on storage.objects;
create policy "admin upload gallery" on storage.objects for insert to authenticated
  with check (bucket_id = 'gallery' and public.is_admin());
drop policy if exists "admin update gallery" on storage.objects;
create policy "admin update gallery" on storage.objects for update to authenticated
  using (bucket_id = 'gallery' and public.is_admin());
drop policy if exists "admin delete gallery" on storage.objects;
create policy "admin delete gallery" on storage.objects for delete to authenticated
  using (bucket_id = 'gallery' and public.is_admin());
