-- Painel do dono (Nexo Digital): visitas e cliques reais dos sites efetivados.
-- Cole TUDO no Supabase > SQL Editor > Run (uma vez só).

create table if not exists public.sites (
  site   text primary key,          -- id do site (slug do lead)
  nome   text,
  token  text not null,             -- senha do link do painel do dono
  criado timestamptz default now()
);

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
    and exists (select 1 from public.sites s where s.site = eventos.site)
  );

-- o dono lê os próprios números só com site + token (função segura, sem acesso direto às tabelas)
create or replace function public.painel(p_site text, p_token text)
returns json language plpgsql security definer set search_path = public as $$
declare ok boolean; r json;
begin
  select exists (select 1 from sites where site = p_site and token = p_token) into ok;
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
