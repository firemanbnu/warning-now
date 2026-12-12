-- WARNING NOW (OperatON) na Neon · esquema inicial
create schema if not exists app;

create or replace function app.current_email() returns text
language sql stable security definer set search_path = public, neon_auth, auth as $$
  select lower(u.email) from neon_auth."user" u where u.id = auth.uid()
$$;

create or replace function app.touch_updated() returns trigger
language plpgsql as $$ begin new.updated_date := now(); return new; end $$;

-- Usuários do app (entidade "User" do Base44)
create table public.profiles (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by text default app.current_email(),
  email text not null unique,
  full_name text,
  role text not null default 'user' check (role in ('admin', 'user')),
  is_maquina_principal boolean not null default false,
  is_supervisor boolean not null default false
);

create or replace function app.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(exists (select 1 from public.profiles p where p.email = app.current_email() and p.role = 'admin'), false)
$$;

create table public.cadastro_efetivo (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by text default app.current_email(),
  nome_militar text not null,
  status_ativo boolean not null default true
);

create table public.sons_sistema (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by text default app.current_email(),
  identificador_botao text not null,
  arquivo_audio text
);

create table public.configuracao (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by text default app.current_email(),
  chave text not null,
  latitude numeric,
  longitude numeric,
  raio_metros numeric default 500
);

create table public.comando_remoto (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by text default app.current_email(),
  tipo text not null,
  texto_tts text,
  enviado_por text,
  status text not null default 'pendente' check (status in ('pendente', 'executado')),
  maquina_alvo_email text not null
);
create index comando_remoto_status_idx on public.comando_remoto (status, created_date desc);

create table public.historico_acionamentos (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by text default app.current_email(),
  tipo_comando text not null,
  usuario_email text not null,
  usuario_nome text,
  is_supervisor boolean not null default false,
  data_hora timestamptz not null,
  texto_tts text
);

do $$ declare t text; begin
  for t in select unnest(array['profiles','cadastro_efetivo','sons_sistema','configuracao','comando_remoto','historico_acionamentos']) loop
    execute format('create trigger touch before update on public.%I for each row execute function app.touch_updated()', t);
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- O primeiro usuário a entrar vira administrador; depois ninguém se promove sozinho
create or replace function app.guard_profiles() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if app.current_email() is not null then new.email := app.current_email(); end if;
    if not exists (select 1 from public.profiles) then new.role := 'admin';
    else new.role := 'user'; new.is_maquina_principal := false; new.is_supervisor := false; end if;
    return new;
  end if;
  if current_user in ('authenticated', 'anonymous') and not app.is_admin() then
    new.role := old.role; new.is_maquina_principal := old.is_maquina_principal; new.is_supervisor := old.is_supervisor; new.email := old.email;
  end if;
  return new;
end $$;
create trigger guard before insert or update on public.profiles for each row execute function app.guard_profiles();

-- profiles: cada um vê o próprio; admin vê e altera todos
create policy profiles_ler on public.profiles for select to authenticated using (email = app.current_email() or app.is_admin());
create policy profiles_criar on public.profiles for insert to authenticated with check (email = app.current_email());
create policy profiles_alterar on public.profiles for update to authenticated using (email = app.current_email() or app.is_admin()) with check (email = app.current_email() or app.is_admin());
create policy profiles_apagar on public.profiles for delete to authenticated using (email = app.current_email() or app.is_admin());

-- leitura para quem está logado; escrita só admin
create policy efetivo_ler on public.cadastro_efetivo for select to authenticated using (true);
create policy efetivo_escrever on public.cadastro_efetivo for all to authenticated using (app.is_admin()) with check (app.is_admin());
create policy sons_ler on public.sons_sistema for select to authenticated using (true);
create policy sons_escrever on public.sons_sistema for all to authenticated using (app.is_admin()) with check (app.is_admin());
create policy config_ler on public.configuracao for select to authenticated using (true);
create policy config_escrever on public.configuracao for all to authenticated using (app.is_admin()) with check (app.is_admin());

-- comandos: qualquer logado cria, vê e marca como executado; só admin apaga
create policy cmd_ler on public.comando_remoto for select to authenticated using (true);
create policy cmd_criar on public.comando_remoto for insert to authenticated with check (true);
create policy cmd_atualizar on public.comando_remoto for update to authenticated using (true) with check (status in ('pendente', 'executado'));
create policy cmd_apagar on public.comando_remoto for delete to authenticated using (app.is_admin());

-- histórico: qualquer logado registra; admin consulta
create policy hist_criar on public.historico_acionamentos for insert to authenticated with check (true);
create policy hist_ler on public.historico_acionamentos for select to authenticated using (app.is_admin() or usuario_email = app.current_email());

-- Troca de turno automática (chamada pela função agendada, não pelo navegador)
create or replace function public.trigger_troca_de_turno() returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if current_user in ('authenticated', 'anonymous') then raise exception 'Somente o servidor'; end if;
  insert into public.comando_remoto (tipo, enviado_por, status, maquina_alvo_email) values ('Troca_de_Turno', 'SISTEMA_AUTOMÁTICO', 'pendente', 'BROADCAST');
  return jsonb_build_object('success', true);
end $$;
revoke all on function public.trigger_troca_de_turno() from public, anonymous, authenticated;
