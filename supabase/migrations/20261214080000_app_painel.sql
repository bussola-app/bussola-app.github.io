-- Painel de cotações e notícias (gravado pela tarefa agendada; leitura pública)
create table public.app_painel (
  id text primary key,
  dados jsonb not null,
  atualizado_em timestamptz not null default now()
);
comment on table public.app_painel is 'Painel de cotações e notícias do app Empresa de especialistas (leitura pública).';
alter table public.app_painel enable row level security;
revoke all on public.app_painel from anon, authenticated;
grant select on public.app_painel to anon, authenticated;
create policy "leitura publica do painel" on public.app_painel for select to anon, authenticated using (true);
