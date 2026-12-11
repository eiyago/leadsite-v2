-- LeadSite V2: mesmos dados do painel em qualquer aparelho (CRM, configurações, metas).
-- Como usar (uma vez só):
--   1. Troque TROQUE_ESTA_SENHA (no fim do arquivo) por uma senha só sua.
--   2. Cole TUDO no Supabase > SQL Editor > Run.
--   3. No painel, em Configurações > "Mesmos dados em todos os aparelhos", digite a mesma senha em cada aparelho.
-- As tabelas ficam fechadas: só as funções abaixo leem e gravam, e todas conferem a senha.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.app_dados (
  chave      text primary key,              -- ex.: 'cfg', 'metas', 'crm:<id do lead>'
  valor      jsonb,                         -- null = apagado
  atualizado bigint not null default 0,     -- hora da mudança no aparelho (ms) — a mais nova vence
  recebido   timestamptz not null default now()  -- hora em que o servidor recebeu (para buscar só o que mudou)
);
create index if not exists app_dados_recebido on public.app_dados (recebido);

create table if not exists public.app_senha (id int primary key default 1 check (id = 1), hash text not null);

alter table public.app_dados enable row level security;
alter table public.app_senha enable row level security;
revoke all on public.app_dados, public.app_senha from anon, authenticated;

create or replace function public.app_ok(p_senha text) returns boolean
language sql stable security definer set search_path = public, extensions as $$
  select exists (select 1 from app_senha where hash = crypt(coalesce(p_senha, ''), hash));
$$;

-- confere a senha (tela de entrada)
create or replace function public.app_entrar(p_senha text) returns boolean
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not app_ok(p_senha) then perform pg_sleep(1); return false; end if;
  return true;
end $$;

-- tudo o que mudou desde p_desde (null = tudo)
create or replace function public.app_ler(p_senha text, p_desde timestamptz default null)
returns table (chave text, valor jsonb, atualizado bigint, recebido timestamptz)
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not app_ok(p_senha) then perform pg_sleep(1); raise exception 'senha'; end if;
  return query select d.chave, d.valor, d.atualizado, d.recebido from app_dados d
    where p_desde is null or d.recebido > p_desde order by d.recebido;
end $$;

-- grava uma lista [{chave, valor, atualizado}]; só substitui quando a mudança é mais nova
create or replace function public.app_gravar(p_senha text, p_itens jsonb) returns int
language plpgsql security definer set search_path = public, extensions as $$
declare n int;
begin
  if not app_ok(p_senha) then perform pg_sleep(1); raise exception 'senha'; end if;
  if jsonb_array_length(p_itens) > 500 then raise exception 'lote grande demais'; end if;
  insert into app_dados as d (chave, valor, atualizado, recebido)
    select i->>'chave', i->'valor', (i->>'atualizado')::bigint, clock_timestamp()
    from jsonb_array_elements(p_itens) i where length(i->>'chave') between 1 and 200
  on conflict (chave) do update set valor = excluded.valor, atualizado = excluded.atualizado, recebido = excluded.recebido
    where d.atualizado < excluded.atualizado;
  get diagnostics n = row_count;
  return n;
end $$;

revoke all on function public.app_ok(text) from public, anon, authenticated;
grant execute on function public.app_entrar(text), public.app_ler(text, timestamptz), public.app_gravar(text, jsonb) to anon, authenticated;

-- senha (troque antes de rodar; para trocar depois, rode só esta linha de novo com a senha nova)
insert into public.app_senha (id, hash) values (1, crypt('TROQUE_ESTA_SENHA', gen_salt('bf', 10)))
  on conflict (id) do update set hash = excluded.hash;
