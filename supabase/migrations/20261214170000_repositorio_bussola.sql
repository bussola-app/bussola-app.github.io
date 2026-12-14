-- O repositório mudou para bussola-app/bussola-app.github.io: a carga passa a aceitar só o endereço novo
create or replace function privado.comex_carregar(url text default 'https://raw.githubusercontent.com/bussola-app/bussola-app.github.io/main/dados-comex.json')
returns text
language plpgsql
set search_path = ''
as $$
declare
  st int; ct text;
  d jsonb;
  n_arv int; n_it int;
begin
  if url !~ '^https://(raw\.githubusercontent\.com/bussola-app/bussola-app\.github\.io/|bussola-app\.github\.io/)' then
    raise exception 'URL fora do repositório do Bússola: %', url;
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
