-- Painel do dono (Nexo Digital): visitas e cliques reais dos sites efetivados.
-- Cole TUDO no Supabase > SQL Editor > Run (uma vez só).

create table if not exists public.sites (
  site   text primary key,          -- id do site (slug do lead)
  nome   text,
  token  text not null,             -- senha inicial (vem do bot/.env, nunca do código)
  senha  text,                      -- senha que o dono criou (hash); quando existe, a inicial deixa de valer
  criado timestamptz default now()
);
create extension if not exists pgcrypto with schema extensions;

-- configuração fechada (senha inicial das prévias); gravada por "node painel.js config", ninguém lê pelo navegador
create table if not exists public.nexo_config (chave text primary key, valor text not null);
alter table public.nexo_config enable row level security;
revoke all on public.nexo_config from anon, authenticated;

-- confere a senha (uso interno das funções abaixo)
create or replace function public.site_ok(p_site text, p_token text)
returns boolean language sql stable security definer set search_path = public, extensions as $$
  select exists (select 1 from sites where site = p_site
    and case when senha is null then token = p_token else senha = crypt(p_token, senha) end);
$$;
revoke all on function public.site_ok(text, text) from public, anon, authenticated;

-- prévia: cadastra sozinha na primeira visita (só ids p-..., com teto para não virar depósito)
create or replace function public.site_previa(p_site text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_site !~ '^p-[0-9a-z]{11}$' or exists (select 1 from sites where site = p_site) then return; end if;
  if (select count(*) from sites) >= 20000 then return; end if;
  insert into sites(site, token) select p_site, valor from nexo_config where chave = 'senha_inicial' on conflict do nothing;
end $$;

-- o visitante não lê a tabela sites; a regra de gravação usa esta função
create or replace function public.site_existe(p_site text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from sites where site = p_site);
$$;

create table if not exists public.eventos (
  id   bigserial primary key,
  site text not null,
  tipo text not null,               -- visita | whatsapp | ligar | instagram | mapa
  ref  text,                        -- de onde veio (google, instagram, direto...)
  ts   timestamptz not null default now()
);
create index if not exists eventos_site_ts on public.eventos (site, ts desc);

alter table public.sites   enable row level security;
alter table public.eventos enable row level security;

-- o navegador (chave publishable) só pode GRAVAR eventos válidos de sites cadastrados; não lê nada
drop policy if exists eventos_insert on public.eventos;
create policy eventos_insert on public.eventos for insert to anon
  with check (
    tipo in ('visita','whatsapp','ligar','instagram','mapa')
    and public.site_existe(site) and (ref is null or length(ref) <= 20)
  );

-- o dono lê os próprios números só com site + token (função segura, sem acesso direto às tabelas)
create or replace function public.painel(p_site text, p_token text)
returns json language plpgsql security definer set search_path = public as $$
declare ok boolean; r json;
begin
  ok := site_ok(p_site, p_token);
  if not ok then return json_build_object('erro', 'acesso negado'); end if;
  select json_build_object(
    'nome', (select nome from sites where site = p_site),
    'hoje',  json_build_object('visitas', count(*) filter (where tipo='visita' and ts >= date_trunc('day', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo'),
                               'whatsapp', count(*) filter (where tipo='whatsapp' and ts >= date_trunc('day', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo')),
    'd7',    json_build_object('visitas', count(*) filter (where tipo='visita' and ts >= now() - interval '7 days'),
                               'whatsapp', count(*) filter (where tipo='whatsapp' and ts >= now() - interval '7 days')),
    'd30',   json_build_object('visitas', count(*) filter (where tipo='visita' and ts >= now() - interval '30 days'),
                               'whatsapp', count(*) filter (where tipo='whatsapp' and ts >= now() - interval '30 days'),
                               'ligar', count(*) filter (where tipo='ligar' and ts >= now() - interval '30 days'),
                               'instagram', count(*) filter (where tipo='instagram' and ts >= now() - interval '30 days'),
                               'mapa', count(*) filter (where tipo='mapa' and ts >= now() - interval '30 days')),
    'dias', (select coalesce(json_agg(d order by d.dia), '[]'::json) from (
               select to_char((ts at time zone 'America/Sao_Paulo')::date, 'DD/MM') as dia,
                      count(*) filter (where tipo='visita') as visitas,
                      count(*) filter (where tipo='whatsapp') as whatsapp
               from eventos where site = p_site and ts >= now() - interval '30 days'
               group by (ts at time zone 'America/Sao_Paulo')::date) d),
    'origem', (select coalesce(json_object_agg(o.ref, o.n), '{}'::json) from (
               select coalesce(ref,'direto') as ref, count(*) as n from eventos
               where site = p_site and tipo='visita' and ts >= now() - interval '30 days' group by 1) o)
  ) into r from eventos where site = p_site;
  return r;
end $$;
revoke all on function public.painel(text, text) from public;
grant execute on function public.painel(text, text) to anon;

-- ===== Painel escondido no próprio site: o dono edita o conteúdo sem precisar de manutenção =====
create table if not exists public.site_conteudo (
  site       text primary key references public.sites(site) on delete cascade,
  dados      jsonb not null default '{}'::jsonb,   -- só os campos que o dono mudou (título, textos, serviços, preços, horários...)
  atualizado timestamptz default now()
);
alter table public.site_conteudo enable row level security;

-- qualquer visitante lê o conteúdo editado (é o que aparece no site público)
create or replace function public.site_conteudo_ler(p_site text)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce((select dados from site_conteudo where site = p_site), '{}'::jsonb);
$$;

-- só o dono (código de acesso) grava; limite de tamanho para não virar depósito
create or replace function public.site_conteudo_salvar(p_site text, p_token text, p_dados jsonb)
returns json language plpgsql security definer set search_path = public as $$
begin
  if not site_ok(p_site, p_token) then
    return json_build_object('ok', false, 'erro', 'senha inválida');
  end if;
  if length(p_dados::text) > 60000 then return json_build_object('ok', false, 'erro', 'conteúdo grande demais'); end if;
  insert into site_conteudo(site, dados, atualizado) values (p_site, p_dados, now())
    on conflict (site) do update set dados = excluded.dados, atualizado = now();
  return json_build_object('ok', true);
end $$;

-- confere o código no login do painel escondido
create or replace function public.site_login(p_site text, p_token text)
returns json language sql stable security definer set search_path = public as $$
  select json_build_object('ok', site_ok(p_site, p_token));
$$;

-- o dono troca a senha inicial pela dele
create or replace function public.site_senha(p_site text, p_token text, p_nova text)
returns json language plpgsql security definer set search_path = public, extensions as $$
begin
  if not site_ok(p_site, p_token) then return json_build_object('ok', false, 'erro', 'senha inválida'); end if;
  if length(coalesce(p_nova, '')) not between 6 and 60 then return json_build_object('ok', false, 'erro', 'use de 6 a 60 caracteres'); end if;
  update sites set senha = crypt(p_nova, gen_salt('bf')) where site = p_site;
  return json_build_object('ok', true);
end $$;

revoke all on function public.site_conteudo_ler(text), public.site_conteudo_salvar(text, text, jsonb), public.site_login(text, text), public.site_senha(text, text, text), public.site_previa(text), public.site_existe(text) from public;
grant execute on function public.site_conteudo_ler(text), public.site_conteudo_salvar(text, text, jsonb), public.site_login(text, text), public.site_senha(text, text, text), public.site_previa(text), public.site_existe(text) to anon;
grant insert on public.eventos to anon;
grant usage on sequence public.eventos_id_seq to anon;
grant select, insert, update, delete on public.sites, public.eventos, public.site_conteudo, public.nexo_config to service_role;
notify pgrst, 'reload schema';

-- ===== Página do painel (painel.html): gráficos, aparelho e envio de fotos =====
alter table public.eventos add column if not exists disp text;   -- celular | computador
drop policy if exists eventos_insert on public.eventos;
create policy eventos_insert on public.eventos for insert to anon
  with check (
    tipo in ('visita','whatsapp','ligar','instagram','mapa')
    and public.site_existe(site) and (ref is null or length(ref) <= 20)
    and (disp is null or disp in ('celular','computador'))
  );

-- números do período (p_dias contando hoje) e do período anterior, no fuso de São Paulo
create or replace function public.painel_dados(p_site text, p_token text, p_dias int)
returns json language plpgsql stable security definer set search_path = public as $$
declare n int := least(greatest(coalesce(p_dias, 30), 1), 365); h date := (now() at time zone 'America/Sao_Paulo')::date; r json;
begin
  if not site_ok(p_site, p_token) then return json_build_object('erro', 'acesso negado'); end if;
  with e as (
    select tipo, coalesce(ref, 'direto') as ref, disp, ts at time zone 'America/Sao_Paulo' as t, (ts at time zone 'America/Sao_Paulo')::date as d
    from eventos where site = p_site and ts >= now() - make_interval(days => 2 * n + 1)
  ), a as (select * from e where d > h - n), b as (select * from e where d <= h - n and d > h - 2 * n)
  select json_build_object(
    'inicial', (select senha is null from sites where site = p_site),
    'desde', (select to_char(criado at time zone 'America/Sao_Paulo', 'YYYY-MM-DD') from sites where site = p_site),
    'atual', (select coalesce(json_object_agg(tipo, q), '{}'::json) from (select tipo, count(*) q from a group by 1) x),
    'antes', (select coalesce(json_object_agg(tipo, q), '{}'::json) from (select tipo, count(*) q from b group by 1) x),
    'dias', (select json_agg(json_build_object('d', to_char(g, 'YYYY-MM-DD'), 'v', (select count(*) from a where a.d = g::date and tipo = 'visita'), 'c', (select count(*) from a where a.d = g::date and tipo in ('whatsapp','ligar'))) order by g)
             from generate_series(h - n + 1, h, interval '1 day') g),
    'origem', (select coalesce(json_object_agg(ref, q), '{}'::json) from (select ref, count(*) q from a where tipo = 'visita' group by 1) x),
    'disp', (select coalesce(json_object_agg(disp, q), '{}'::json) from (select disp, count(*) q from a where tipo = 'visita' and disp is not null group by 1) x),
    'horas', (select json_agg((select count(*) from a where tipo = 'visita' and extract(hour from t) = g) order by g) from generate_series(0, 23) g),
    'semana', (select json_agg((select count(*) from a where tipo = 'visita' and extract(dow from t) = g) order by g) from generate_series(0, 6) g)
  ) into r;
  return r;
end $$;

-- fotos e logo: o painel pede um caminho com a senha e só esse caminho aceita envio, por 10 minutos
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('sites', 'sites', true, 1572864, array['image/jpeg','image/png','image/webp'])
  on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
create table if not exists public.site_envios (caminho text primary key, site text not null references public.sites(site) on delete cascade, criado timestamptz not null default now());
alter table public.site_envios enable row level security;
revoke all on public.site_envios from anon, authenticated;

create or replace function public.site_envio_novo(p_site text, p_token text, p_ext text)
returns json language plpgsql security definer set search_path = public as $$
declare c text;
begin
  if not site_ok(p_site, p_token) then return json_build_object('ok', false, 'erro', 'senha inválida'); end if;
  if p_ext not in ('webp','jpg','png') then return json_build_object('ok', false, 'erro', 'formato não aceito'); end if;
  if (select count(*) from site_envios where site = p_site) >= 80 then return json_build_object('ok', false, 'erro', 'limite de fotos deste site atingido'); end if;
  if (select count(*) from site_envios) >= 3000 then return json_build_object('ok', false, 'erro', 'espaço de fotos cheio, fale com a Nexo'); end if;
  c := p_site || '/' || gen_random_uuid() || '.' || p_ext;
  insert into site_envios(caminho, site) values (c, p_site);
  return json_build_object('ok', true, 'caminho', c);
end $$;
create or replace function public.site_envio_ok(p_nome text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from site_envios where caminho = p_nome and criado > now() - interval '10 minutes');
$$;
drop policy if exists sites_envio on storage.objects;
create policy sites_envio on storage.objects for insert to anon with check (bucket_id = 'sites' and public.site_envio_ok(name));

revoke all on function public.painel_dados(text, text, int), public.site_envio_novo(text, text, text), public.site_envio_ok(text) from public;
grant execute on function public.painel_dados(text, text, int), public.site_envio_novo(text, text, text), public.site_envio_ok(text) to anon;
notify pgrst, 'reload schema';
