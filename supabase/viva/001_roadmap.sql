-- VIVA 001 — Roadmap do projeto, por cima de Tarefas e Planos de tarefa.
--
-- CAMADA DA VIVA FILMS. Este arquivo NÃO é uma migration do DeskcommCRM e não
-- entra em `supabase/migrations/` nem no `baseline.sql`: ele é aplicado pelo
-- `update.sh` (hostgator-setup-kit/_viva.sh), logo depois do `baseline.sql` oficial.
-- Idempotente: pode rodar quantas vezes for preciso.
--
-- REGRA DE OURO: nada aqui altera tabela, função, trigger ou policy do CRM.
-- Só tabelas novas com prefixo `viva_`. As tarefas (`crm_tasks`) são LIDAS pela
-- aplicação; nenhuma linha delas é escrita por esta camada.

-- ─────────────────────────────────────────────────────────────────────────────
-- O MOLDE: como um Plano de tarefa aparece no roadmap (uma vez por plano).
--   fases:  [{ "id": "pre", "nome": "Pré-produção" }, ...]           (ordem = ordem do array)
--   passos: [{ "passo": 1, "fase_id": "pre", "visivel": true,
--              "titulo_cliente": "Briefing aprovado", "entrega": false }, ...]
-- `passo` é o `crm_tasks.plan_step` que o CRM grava ao aplicar o plano.
create table if not exists public.viva_roadmap_moldes (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  plano_id text not null,
  fases jsonb not null default '[]'::jsonb,
  passos jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (organization_id, plano_id),
  constraint viva_roadmap_moldes_fases_array check (jsonb_typeof(fases) = 'array'),
  constraint viva_roadmap_moldes_passos_array check (jsonb_typeof(passos) = 'array')
);

-- ─────────────────────────────────────────────────────────────────────────────
-- O ROADMAP: um por negócio (um negócio do CRM = um projeto da Viva).
create table if not exists public.viva_roadmaps (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  lead_id uuid not null references public.crm_leads(id) on delete cascade,
  plano_id text,
  titulo text,
  -- O endereço que o cliente abre, sem login. 36 caracteres hex = 144 bits.
  token text not null default encode(gen_random_bytes(18), 'hex'),
  ativo boolean not null default true,
  avisar_email boolean not null default true,
  avisar_whatsapp boolean not null default true,
  avisar_contato boolean not null default true,
  lembrar_dias integer not null default 2,
  -- Pessoas além do contato do negócio: [{ "nome": "", "email": "", "telefone": "" }]
  destinatarios jsonb not null default '[]'::jsonb,
  -- Pacote mensal: quantas entregas por mês (null = projeto comum).
  meta_entregas integer,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint viva_roadmaps_lead_unico unique (organization_id, lead_id),
  constraint viva_roadmaps_token_unico unique (token),
  constraint viva_roadmaps_lembrar_dias check (lembrar_dias between 0 and 30),
  constraint viva_roadmaps_meta check (meta_entregas is null or meta_entregas between 1 and 500),
  constraint viva_roadmaps_destinatarios_array check (jsonb_typeof(destinatarios) = 'array')
);

-- ─────────────────────────────────────────────────────────────────────────────
-- AJUSTE POR TAREFA: só quando a tarefa foge do molde (ou não veio de plano).
-- Sem linha aqui, vale o molde; sem molde, a tarefa é interna.
create table if not exists public.viva_roadmap_tarefas (
  task_id uuid primary key references public.crm_tasks(id) on delete cascade,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  visivel boolean,
  titulo_cliente text,
  fase_id text,
  entrega boolean,
  updated_at timestamptz not null default now()
);

-- ─────────────────────────────────────────────────────────────────────────────
-- AVISOS: o registro de cada e-mail/WhatsApp. `chave` única = nunca duplica.
create table if not exists public.viva_roadmap_avisos (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  roadmap_id uuid not null references public.viva_roadmaps(id) on delete cascade,
  task_id uuid references public.crm_tasks(id) on delete set null,
  motivo text not null,
  canal text not null,
  destino text not null,
  status text not null,
  detalhe text,
  chave text,
  created_at timestamptz not null default now(),
  constraint viva_roadmap_avisos_motivo check (motivo in ('concluido','lembrete','atraso','manual')),
  constraint viva_roadmap_avisos_canal check (canal in ('email','whatsapp')),
  constraint viva_roadmap_avisos_status check (status in ('enviado','falhou','simulado'))
);
create unique index if not exists viva_roadmap_avisos_chave_uidx
  on public.viva_roadmap_avisos (chave) where chave is not null;
create index if not exists viva_roadmap_avisos_roadmap_idx
  on public.viva_roadmap_avisos (roadmap_id, created_at desc);

create index if not exists viva_roadmaps_org_idx on public.viva_roadmaps (organization_id, ativo);

-- ─────────────────────────────────────────────────────────────────────────────
-- RLS: mesma régua do CRM (membro lê; agent+ escreve). O link do cliente é lido
-- pelo servidor com service role, filtrando pelo token.
do $$
declare t text;
begin
  foreach t in array array['viva_roadmap_moldes','viva_roadmaps','viva_roadmap_tarefas','viva_roadmap_avisos'] loop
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

drop trigger if exists trg_viva_roadmaps_updated_at on public.viva_roadmaps;
create trigger trg_viva_roadmaps_updated_at before update on public.viva_roadmaps
  for each row execute function public.fn_set_updated_at();
drop trigger if exists trg_viva_roadmap_moldes_updated_at on public.viva_roadmap_moldes;
create trigger trg_viva_roadmap_moldes_updated_at before update on public.viva_roadmap_moldes
  for each row execute function public.fn_set_updated_at();
drop trigger if exists trg_viva_roadmap_tarefas_updated_at on public.viva_roadmap_tarefas;
create trigger trg_viva_roadmap_tarefas_updated_at before update on public.viva_roadmap_tarefas
  for each row execute function public.fn_set_updated_at();

notify pgrst, 'reload schema';
