-- Auditoria de segurança de 14/12/2026
-- 1) Tirar da chave pública e dos usuários logados privilégios que a API não usa e que passam por cima do RLS
do $$ declare t record; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('revoke truncate, trigger, references on public.%I from anon, authenticated', t.tablename);
  end loop;
end $$;
alter default privileges in schema public revoke truncate, trigger, references on tables from anon, authenticated;

-- 2) Base de comex pré-montada (a API entrega um valor pronto em vez de agregar 25 mil linhas a cada visita)
alter table public.comex_fontes add column if not exists base jsonb;
update public.comex_fontes set base = jsonb_build_object(
    'gerado', gerado, 'fontes', fontes,
    'arvore', (select coalesce(jsonb_object_agg(a.codigo, a.descricao), '{}'::jsonb) from public.ncm_arvore a),
    'itens',  (select coalesce(jsonb_object_agg(i.ncm, i.dados), '{}'::jsonb) from public.ncm_itens i))
  where id = 'atual';
revoke select on public.comex_fontes from anon, authenticated;
grant select (id, gerado, fontes, carregado_em) on public.comex_fontes to anon, authenticated;

create or replace function public.comex_base()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$ select f.base from public.comex_fontes f where f.id = 'atual' $$;
comment on function public.comex_base() is 'Base de comex pronta (definer só para ler a coluna base, que não tem grant direto; não recebe parâmetros).';
revoke all on function public.comex_base() from public;
grant execute on function public.comex_base() to anon, authenticated;

-- 3) A extensão http vem com EXECUTE para PUBLIC dado pelo supabase_admin (não dá para revogar como postgres).
--    Ela passa a existir só durante a carga: a função cria, baixa o arquivo e remove.
create or replace function privado.comex_carregar(url text default 'https://raw.githubusercontent.com/cesartrebil/empresa-especialistas/main/dados-comex.json')
returns text
language plpgsql
set search_path = ''
as $$
declare
  st int; ct text;
  d jsonb;
  n_arv int; n_it int;
begin
  if url !~ '^https://(raw\.githubusercontent\.com/cesartrebil/empresa-especialistas/|cesartrebil\.github\.io/empresa-especialistas/)' then
    raise exception 'URL fora do repositório empresa-especialistas: %', url;
  end if;
  execute 'create extension if not exists http with schema extensions';
  begin
    execute 'select status, content from extensions.http_get($1)' into st, ct using url;
  exception when others then
    execute 'drop extension if exists http';
    raise;
  end;
  execute 'drop extension if exists http';
  if st <> 200 then raise exception 'HTTP % ao baixar %', st, url; end if;
  d := ct::jsonb;
  if jsonb_typeof(d->'arvore') <> 'object' or jsonb_typeof(d->'itens') <> 'object' or (select count(*) from jsonb_object_keys(d->'itens')) < 5000 then
    raise exception 'Arquivo sem a estrutura esperada (arvore, itens)';
  end if;
  delete from public.ncm_itens;
  delete from public.ncm_arvore;
  insert into public.ncm_arvore (codigo, descricao)
    select k, v from jsonb_each_text(d->'arvore') as e(k, v);
  insert into public.ncm_itens (ncm, tec, aplicada, ipi, dados)
    select k, nullif(v->>'t','')::numeric, nullif(v->>'a','')::numeric, v->>'i', v from jsonb_each(d->'itens') as e(k, v);
  insert into public.comex_fontes (id, gerado, fontes, carregado_em, base)
    values ('atual', d->>'gerado', d->'fontes', now(),
            jsonb_build_object('gerado', d->'gerado', 'fontes', d->'fontes', 'arvore', d->'arvore', 'itens', d->'itens'))
    on conflict (id) do update set gerado = excluded.gerado, fontes = excluded.fontes, carregado_em = excluded.carregado_em, base = excluded.base;
  select count(*) into n_arv from public.ncm_arvore;
  select count(*) into n_it from public.ncm_itens;
  return format('%s descrições, %s NCMs, base de %s', n_arv, n_it, d->>'gerado');
end $$;
revoke all on function privado.comex_carregar(text) from public, anon, authenticated;
drop extension if exists http;
