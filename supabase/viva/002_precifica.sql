-- VIVA 002 — Orçamentos e Contratos (o Precifica Viva dentro do CRM).
--
-- CAMADA DA VIVA FILMS, como o 001: aplicado pelo `update.sh` (_viva.sh) depois do
-- `baseline.sql`, fora de `supabase/migrations/` e do próprio baseline.
-- Idempotente. Nada aqui altera tabela, função, trigger ou policy do CRM.
--
-- O Precifica guarda tudo num documento só (orçamentos, contratos, clientes,
-- catálogo, câmbio, ajustes). Ele continua assim: uma linha por organização,
-- com a revisão contada a cada gravação e uma cópia por dia (30 dias).

create table if not exists public.viva_precifica (
  organization_id uuid primary key references public.organizations(id) on delete cascade,
  dados jsonb not null default '{}'::jsonb,
  revisao integer not null default 0,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.viva_precifica_backups (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  dia date not null,
  dados jsonb not null,
  revisao integer not null,
  created_at timestamptz not null default now(),
  primary key (organization_id, dia)
);

-- Imagens do orçamento (fotos de referência, logos). Guardadas como vieram, em
-- base64, porque são poucas e pequenas; até 12 MB cada (a rota recusa acima).
create table if not exists public.viva_precifica_imagens (
  id text primary key check (id ~ '^[a-z0-9]{8,40}$'),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  nome text not null default '',
  tipo text not null check (tipo in ('image/png','image/jpeg','image/webp','image/gif')),
  base64 text not null,
  bytes integer not null check (bytes > 0 and bytes <= 12582912),
  created_at timestamptz not null default now()
);
create index if not exists viva_precifica_imagens_org_idx on public.viva_precifica_imagens (organization_id);

do $$
declare t text;
begin
  foreach t in array array['viva_precifica','viva_precifica_backups','viva_precifica_imagens'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I on public.%I', t || '_select', t);
    execute format($f$create policy %I on public.%I for select using (
        (organization_id in (select public.fn_user_org_ids())) or public.fn_is_platform_admin())$f$, t || '_select', t);
    execute format('drop policy if exists %I on public.%I', t || '_write', t);
    execute format($f$create policy %I on public.%I using (
        public.fn_is_platform_admin() or ((organization_id in (select public.fn_user_org_ids()))
          and public.fn_role_at_least(organization_id, 'agent')))
      with check (
        public.fn_is_platform_admin() or ((organization_id in (select public.fn_user_org_ids()))
          and public.fn_role_at_least(organization_id, 'agent')))$f$, t || '_write', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end $$;

drop trigger if exists trg_viva_precifica_updated_at on public.viva_precifica;
create trigger trg_viva_precifica_updated_at before update on public.viva_precifica
  for each row execute function public.fn_set_updated_at();

notify pgrst, 'reload schema';
