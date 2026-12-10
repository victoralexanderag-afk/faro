-- Faro (nome provisório) — banco de dados
-- Rodar inteiro no SQL Editor do Supabase. Pode rodar de novo sem quebrar.

create extension if not exists pgcrypto;
create schema if not exists privado;

-- Organizações e membros ---------------------------------------------------
create table if not exists public.orgs (
  id uuid primary key default gen_random_uuid(),
  nome text not null default 'Minha agência',
  meta_diaria int not null default 5,
  assinatura text not null default '',
  criado timestamptz not null default now()
);

create table if not exists public.membros (
  org_id uuid not null references public.orgs(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  papel text not null default 'dono',
  criado timestamptz not null default now(),
  primary key (org_id, user_id)
);

-- Org do usuário logado (security definer evita recursão nas políticas)
create or replace function privado.meu_org() returns uuid
language sql stable security definer set search_path = public as $$
  select org_id from public.membros where user_id = auth.uid() order by criado limit 1
$$;
grant usage on schema privado to authenticated;
grant execute on function privado.meu_org() to authenticated;

-- Serviços que a agência vende -------------------------------------------
create table if not exists public.servicos (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.orgs(id) on delete cascade default privado.meu_org(),
  nome text not null,
  descricao text not null default '',
  preco_min numeric not null default 0,
  preco_max numeric not null default 0,
  recorrente boolean not null default false,
  sinais jsonb not null default '{}'::jsonb,   -- peso 1 a 3 por sinal: 3 = sozinho já justifica o serviço
  ativo boolean not null default true,
  ordem int not null default 0,
  criado timestamptz not null default now()
);

-- Varreduras ---------------------------------------------------------------
create table if not exists public.varreduras (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.orgs(id) on delete cascade default privado.meu_org(),
  nicho text not null,
  cidade text not null,
  uf text not null default '',
  raio_km int not null default 12,
  volume int not null default 20,
  status text not null default 'fila',  -- fila | buscando | auditando | pronta | erro
  etapa text not null default '',
  total int not null default 0,
  auditadas int not null default 0,
  quentes int not null default 0,
  erro text,
  criado timestamptz not null default now(),
  concluido timestamptz
);

-- Leads --------------------------------------------------------------------
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.orgs(id) on delete cascade default privado.meu_org(),
  varredura_id uuid references public.varreduras(id) on delete set null,
  place_id text not null,
  nome text not null,
  categoria text not null default '',
  nicho text not null default '',
  endereco text not null default '',
  cidade text not null default '',
  uf text not null default '',
  telefone text not null default '',
  site text not null default '',
  maps_url text not null default '',
  nota_google numeric,
  avaliacoes int not null default 0,
  lat double precision,
  lng double precision,
  auditoria jsonb not null default '{}'::jsonb,
  sinais text[] not null default '{}',
  situacao text not null default 'sem_site', -- sem_site | so_rede | fora_do_ar | refazer | ok
  score int not null default 0,
  etapa text not null default 'nova',         -- nova | contatada | reuniao | proposta | ganha | perdida
  valor numeric,
  notas text not null default '',
  pulado_em timestamptz,
  contatado_em timestamptz,
  criado timestamptz not null default now(),
  atualizado timestamptz not null default now(),
  unique (org_id, place_id)
);
create index if not exists leads_org_score on public.leads (org_id, score desc);

-- Histórico (contatos, mudanças de etapa) ----------------------------------
create table if not exists public.eventos (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.orgs(id) on delete cascade default privado.meu_org(),
  lead_id uuid references public.leads(id) on delete cascade,
  tipo text not null,          -- whatsapp | etapa | nota | pulo
  texto text not null default '',
  criado timestamptz not null default now()
);
create index if not exists eventos_org_dia on public.eventos (org_id, criado desc);

-- RLS: cada um só vê a própria org ----------------------------------------
alter table public.orgs enable row level security;
alter table public.membros enable row level security;
alter table public.servicos enable row level security;
alter table public.varreduras enable row level security;
alter table public.leads enable row level security;
alter table public.eventos enable row level security;

drop policy if exists org_ver on public.orgs;
create policy org_ver on public.orgs for select to authenticated using (id = privado.meu_org());
drop policy if exists org_editar on public.orgs;
create policy org_editar on public.orgs for update to authenticated using (id = privado.meu_org()) with check (id = privado.meu_org());

drop policy if exists membro_ver on public.membros;
create policy membro_ver on public.membros for select to authenticated using (org_id = privado.meu_org());

do $$
declare t text;
begin
  foreach t in array array['servicos','varreduras','leads','eventos'] loop
    execute format('drop policy if exists tudo_da_org on public.%I', t);
    execute format('create policy tudo_da_org on public.%I for all to authenticated using (org_id = privado.meu_org()) with check (org_id = privado.meu_org())', t);
  end loop;
end $$;

revoke all on all tables in schema public from anon;
grant usage on schema public to authenticated, service_role;
grant all on all tables in schema public to service_role;
grant select, update on public.orgs to authenticated;
grant select on public.membros to authenticated;
grant select, insert, update, delete on public.servicos, public.leads, public.eventos to authenticated;
grant select, delete on public.varreduras to authenticated;  -- quem cria varredura é a função do servidor

-- Atualiza "atualizado" sozinho
create or replace function privado.toca() returns trigger language plpgsql as $$
begin new.atualizado = now(); return new; end $$;
drop trigger if exists leads_toca on public.leads;
create trigger leads_toca before update on public.leads for each row execute function privado.toca();

-- Primeiro acesso: cria a org e a cesta de serviços padrão ------------------
create or replace function public.primeiro_acesso() returns uuid
language plpgsql security definer set search_path = public as $$
declare o uuid;
begin
  if auth.uid() is null then raise exception 'sem login'; end if;
  select privado.meu_org() into o;
  if o is not null then return o; end if;
  insert into public.orgs default values returning id into o;
  insert into public.membros (org_id, user_id) values (o, auth.uid());
  insert into public.servicos (org_id, nome, descricao, preco_min, preco_max, recorrente, sinais, ordem) values
   (o,'Site profissional','Site completo, rápido no celular, com WhatsApp e mapa.',1500,3500,false,
      '{"SEM_SITE":3,"SO_REDE_SOCIAL":3,"SITE_FORA_DO_AR":3,"SITE_DESATUALIZADO":2,"SEM_MOBILE":2,"SITE_LENTO":1,"SEM_HTTPS":1}',1),
   (o,'Landing page de conversão','Uma página focada em transformar visita em conversa no WhatsApp.',800,1800,false,
      '{"SEM_SITE":2,"SO_REDE_SOCIAL":2,"SEM_WHATSAPP":2,"SEM_FORMULARIO":1,"BOA_REPUTACAO":1}',2),
   (o,'Gestão de tráfego pago','Campanhas no Google e no Instagram trazendo clientes todo mês.',900,2500,true,
      '{"SEM_PIXEL":1,"SEM_GOOGLE_ADS":1,"BOA_REPUTACAO":2,"MUITAS_AVALIACOES":2}',3),
   (o,'Agendamento online','Cliente marca horário sozinho, direto do site ou do Google.',600,1500,false,
      '{"SEM_AGENDAMENTO":3,"NICHO_AGENDA":2}',4),
   (o,'Rastreamento e pixel','Pixel da Meta, tag do Google e conversões medidas direito.',400,900,false,
      '{"SEM_PIXEL":2,"SEM_ANALYTICS":1}',5),
   (o,'Botão e atendimento WhatsApp','Botão flutuante, mensagem pronta e link no Google.',200,600,false,
      '{"SEM_WHATSAPP":3}',6);
  return o;
end $$;
revoke all on function public.primeiro_acesso() from public, anon;
grant execute on function public.primeiro_acesso() to authenticated;

-- Contatos de hoje (para a rotina diária)
create or replace function public.contatos_hoje() returns int
language sql stable security invoker as $$
  select count(*)::int from public.eventos
  where org_id = privado.meu_org() and tipo = 'whatsapp'
    and criado >= (date_trunc('day', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo')
$$;
grant execute on function public.contatos_hoje() to authenticated;
