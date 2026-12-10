-- Zeus — Fase 1: buscas automáticas e prévias. Pode rodar de novo sem quebrar.

-- Contato da agência (aparece na prévia)
alter table public.orgs add column if not exists whatsapp text not null default '';

-- Buscas automáticas ---------------------------------------------------------
create table if not exists public.cacadas (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.orgs(id) on delete cascade default privado.meu_org(),
  nicho text not null,
  cidades jsonb not null default '[]'::jsonb,   -- [{"cidade":"Macapá","uf":"AP"}, ...]
  volume int not null default 40,               -- por cidade: 20 ou 40
  por_dia int not null default 9,               -- quantas cidades por rodada
  hora int not null default 5,                  -- hora de Brasília em que roda
  ativa boolean not null default true,
  indice int not null default 0,                -- próxima cidade da fila
  dia_rodada date,
  feitas_hoje int not null default 0,
  ultimo_status text not null default '',
  criado timestamptz not null default now()
);
alter table public.cacadas enable row level security;
drop policy if exists tudo_da_org on public.cacadas;
create policy tudo_da_org on public.cacadas for all to authenticated using (org_id = privado.meu_org()) with check (org_id = privado.meu_org());
grant select, insert, update, delete on public.cacadas to authenticated;
grant all on public.cacadas to service_role;

-- Centros das cidades (economiza uma busca por cidade)
create table if not exists public.centros (
  chave text primary key,  -- "macapá|AP"
  lat double precision not null,
  lng double precision not null
);
alter table public.centros enable row level security;
grant all on public.centros to service_role;

-- Uso diário do Google (trava de segurança além da cota do Google)
create table if not exists public.uso_google (
  dia date primary key,
  buscas int not null default 0
);
alter table public.uso_google enable row level security;
grant all on public.uso_google to service_role;
create or replace function public.gastar_busca(limite int) returns boolean
language plpgsql security definer set search_path = public as $$
declare hoje date := (now() at time zone 'America/Sao_Paulo')::date; n int;
begin
  insert into uso_google(dia, buscas) values (hoje, 0) on conflict (dia) do nothing;
  update uso_google set buscas = buscas + 1 where dia = hoje and buscas < limite returning buscas into n;
  return n is not null;
end $$;
revoke all on function public.gastar_busca(int) from public, anon, authenticated;
grant execute on function public.gastar_busca(int) to service_role;

create or replace function public.uso_hoje() returns int
language sql security definer set search_path = public stable as $$
  select coalesce((select buscas from uso_google where dia = (now() at time zone 'America/Sao_Paulo')::date), 0)
$$;
revoke all on function public.uso_hoje() from public, anon;
grant execute on function public.uso_hoje() to authenticated;

-- Prévias de site -------------------------------------------------------------
create table if not exists public.previas (
  slug text primary key,
  org_id uuid not null references public.orgs(id) on delete cascade default privado.meu_org(),
  lead_id uuid references public.leads(id) on delete cascade,
  dados jsonb not null default '{}'::jsonb,
  vistas int not null default 0,
  vista_em timestamptz,
  criado timestamptz not null default now(),
  unique (lead_id)
);
alter table public.previas enable row level security;
drop policy if exists tudo_da_org on public.previas;
create policy tudo_da_org on public.previas for all to authenticated using (org_id = privado.meu_org()) with check (org_id = privado.meu_org());
grant select, insert, update, delete on public.previas to authenticated;
grant all on public.previas to service_role;

-- Leitura pública de UMA prévia pelo código (não dá pra listar as outras) e conta a visita
create or replace function public.abrir_previa(codigo text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare d jsonb; oid uuid; a record;
begin
  update previas set vistas = vistas + 1, vista_em = now() where slug = codigo returning dados, org_id into d, oid;
  if d is null then return null; end if;
  select nome, assinatura, whatsapp into a from orgs where id = oid;
  return d || jsonb_build_object('agencia', a.nome, 'assinatura', a.assinatura, 'whatsapp_agencia', a.whatsapp);
end $$;
revoke all on function public.abrir_previa(text) from public;
grant execute on function public.abrir_previa(text) to anon, authenticated;

-- Relógio: de hora em hora chama a função "varrer" no modo agendado.
create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Fichas de uso único: o relógio cria uma e a função só aceita chamadas com ficha válida
create table if not exists public.cron_fichas (
  ficha uuid primary key default gen_random_uuid(),
  criado timestamptz not null default now()
);
alter table public.cron_fichas enable row level security;
grant all on public.cron_fichas to service_role;

-- A cada 4 minutos: uma cidade de cada busca automática que estiver no horário
select cron.unschedule('zeus-cacadas') where exists (select 1 from cron.job where jobname = 'zeus-cacadas');
select cron.schedule('zeus-cacadas', '*/4 * * * *', $cron$
  with t as (insert into public.cron_fichas default values returning ficha)
  select net.http_post(
    url := 'https://ptrlomnvbrwkijwlfebp.supabase.co/functions/v1/varrer',
    headers := jsonb_build_object('content-type', 'application/json'),
    body := jsonb_build_object('modo', 'agendado', 'ficha', (select ficha from t)),
    timeout_milliseconds := 30000
  );
  delete from public.cron_fichas where criado < now() - interval '1 hour';
$cron$);

-- Prévia v2: fotos e avaliações do Google, com teto mensal
alter table public.previas add column if not exists extra jsonb;
alter table public.previas add column if not exists extra_em timestamptz;
create table if not exists public.uso_google_mes (
  mes text not null, sku text not null, n int not null default 0, primary key (mes, sku)
);
alter table public.uso_google_mes enable row level security;
grant all on public.uso_google_mes to service_role;
create or replace function public.gastar_mes(sku text, qtd int, limite int) returns boolean
language plpgsql security definer set search_path = public as $$
declare m text := to_char(now() at time zone 'America/Sao_Paulo', 'YYYY-MM'); n int;
begin
  insert into uso_google_mes(mes, sku, n) values (m, sku, 0) on conflict do nothing;
  update uso_google_mes u set n = u.n + qtd where u.mes = m and u.sku = gastar_mes.sku and u.n + qtd <= limite returning u.n into n;
  return n is not null;
end $$;
revoke all on function public.gastar_mes(text, int, int) from public, anon, authenticated;
grant execute on function public.gastar_mes(text, int, int) to service_role;
