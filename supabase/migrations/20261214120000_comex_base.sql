-- Base de comex do app Empresa de especialistas (NCM, TEC, alíquota aplicada, IPI, listas de exceção)
create table public.comex_fontes (
  id text primary key default 'atual',
  gerado text not null,
  fontes jsonb not null,
  carregado_em timestamptz not null default now()
);
create table public.ncm_arvore (
  codigo text primary key,
  descricao text not null
);
create table public.ncm_itens (
  ncm text primary key,
  tec numeric,
  aplicada numeric,
  ipi text,
  dados jsonb not null
);
comment on table public.ncm_itens is 'Por NCM de 8 dígitos: tec, aplicada, ipi e o item completo do app em dados (t, a, i, k, x, ie, f).';

do $$ declare t text; begin
  foreach t in array array['comex_fontes','ncm_arvore','ncm_itens'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('create policy "leitura publica" on public.%I for select to anon, authenticated using (true)', t);
  end loop;
end $$;

-- Base inteira num objeto só, no formato que o app usa: {gerado, fontes, arvore, itens}
create or replace function public.comex_base()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select jsonb_build_object(
    'gerado', (select f.gerado from public.comex_fontes f where f.id = 'atual'),
    'fontes', (select f.fontes from public.comex_fontes f where f.id = 'atual'),
    'arvore', (select coalesce(jsonb_object_agg(a.codigo, a.descricao), '{}'::jsonb) from public.ncm_arvore a),
    'itens',  (select coalesce(jsonb_object_agg(i.ncm, i.dados), '{}'::jsonb) from public.ncm_itens i)
  );
$$;
revoke all on function public.comex_base() from public;
grant execute on function public.comex_base() to anon, authenticated;
