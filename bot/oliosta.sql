-- Integração LeadSite V2 ⇄ Oliosta (agente de IA que PROSPECTA no WhatsApp; quem vende o site é a Nexo).
-- Cole no Supabase > SQL Editor > Run (uma vez). Só o servidor (chave secret) lê/escreve: sem acesso pelo navegador.
--
-- Fluxo: LeadSite enche a fila (status 'fila') → Oliosta envia mensagem_1 (e mensagem_2 se responder)
--        e grava status/resposta → LeadSite puxa quem respondeu e a gente vende o site (R$500 → R$250 → pergunta sincera).

create table if not exists public.prospeccao (
  lead_id      text primary key,
  nome         text not null,
  telefone     text not null,            -- só dígitos, com 55 (ex.: 5545999990000)
  categoria    text,
  cidade       text,
  nota         numeric,
  avaliacoes   integer,
  mensagem_1   text not null,            -- abertura: elogio às avaliações + dor (sem preço)
  mensagem_2   text,                     -- se responder: prévia pronta + "só paga se gostar"
  link_previa  text,
  status       text not null default 'fila',  -- fila | enviado | respondeu | interessado | sem_interesse | invalido
  resposta     text,                     -- última resposta do lead (o Oliosta grava)
  enviado_em   timestamptz,
  resposta_em  timestamptz,
  criado       timestamptz default now(),
  atualizado   timestamptz default now(),
  constraint prospeccao_status_ok check (status in ('fila','enviado','respondeu','interessado','sem_interesse','invalido'))
);
create index if not exists prospeccao_status on public.prospeccao (status, criado);
alter table public.prospeccao enable row level security;   -- sem políticas = navegador não acessa; secret ignora RLS
