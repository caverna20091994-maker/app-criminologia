-- 01_estrutura.sql — rode uma vez no SQL Editor do Supabase.
-- Cria as tabelas do app e as regras de quem pode ver o quê (RLS).

-- 1) Questões: cada linha guarda uma questão inteira em JSON (a mesma ficha do banco.json).
create table if not exists public.questoes (
  id      text primary key,          -- ex.: C3-Q07
  tema    text not null,             -- T1 a T10
  amostra boolean not null default false,
  dados   jsonb not null
);

-- 2) Alunos com acesso: o webhook da Kiwify liga e desliga o "ativo".
create table if not exists public.alunos (
  email          text primary key,   -- sempre em minúsculas
  ativo          boolean not null default false,
  ultimo_evento  text,
  pedido_kiwify  text,
  atualizado_em  timestamptz not null default now()
);

-- 3) Registro dos avisos recebidos da Kiwify (para conferência; apague os antigos de vez em quando).
create table if not exists public.eventos_kiwify (
  id          bigint generated always as identity primary key,
  recebido_em timestamptz not null default now(),
  evento      text,
  email       text,
  pedido      text,
  bruto       jsonb
);

-- Liga o RLS: sem uma regra explícita, ninguém lê nada.
alter table public.questoes       enable row level security;
alter table public.alunos         enable row level security;
alter table public.eventos_kiwify enable row level security;

-- Função auxiliar: o e-mail de quem fez login está ativo?
create or replace function public.aluno_ativo() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.alunos
    where email = lower(auth.jwt() ->> 'email') and ativo
  );
$$;

-- Regra 1: qualquer pessoa vê as questões da amostra.
drop policy if exists "amostra aberta" on public.questoes;
create policy "amostra aberta" on public.questoes
  for select to anon, authenticated using (amostra);

-- Regra 2: aluno logado e ativo vê todas.
drop policy if exists "banco completo para alunos ativos" on public.questoes;
create policy "banco completo para alunos ativos" on public.questoes
  for select to authenticated using (public.aluno_ativo());

-- Regra 3: o aluno logado pode ver só a própria linha em "alunos" (para o app saber se está ativo).
drop policy if exists "aluno ve a si mesmo" on public.alunos;
create policy "aluno ve a si mesmo" on public.alunos
  for select to authenticated using (email = lower(auth.jwt() ->> 'email'));

-- eventos_kiwify: nenhuma regra = só a função do webhook (chave de serviço) escreve e lê.

-- Permissões explícitas (projetos novos do Supabase podem não conceder por padrão).
grant select on public.questoes to anon, authenticated;
grant select on public.alunos to authenticated;
grant all on public.questoes, public.alunos, public.eventos_kiwify to service_role;
grant usage, select on all sequences in schema public to service_role;
