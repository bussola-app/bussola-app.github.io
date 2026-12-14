create extension if not exists http with schema extensions;
create schema if not exists privado;
revoke all on schema privado from public, anon, authenticated;

-- Recarrega a base de comex a partir do dados-comex.json publicado no GitHub (só o dono do banco roda)
create or replace function privado.comex_carregar(url text default 'https://raw.githubusercontent.com/cesartrebil/empresa-especialistas/main/dados-comex.json')
returns text
language plpgsql
set search_path = ''
as $$
declare
  r extensions.http_response;
  d jsonb;
  n_arv int; n_it int;
begin
  if url !~ '^https://(raw\.githubusercontent\.com/cesartrebil/empresa-especialistas/|cesartrebil\.github\.io/empresa-especialistas/)' then
    raise exception 'URL fora do repositório empresa-especialistas: %', url;
  end if;
  r := extensions.http_get(url);
  if r.status <> 200 then raise exception 'HTTP % ao baixar %', r.status, url; end if;
  d := r.content::jsonb;
  if jsonb_typeof(d->'arvore') <> 'object' or jsonb_typeof(d->'itens') <> 'object' or (select count(*) from jsonb_object_keys(d->'itens')) < 5000 then
    raise exception 'Arquivo sem a estrutura esperada (arvore, itens)';
  end if;
  delete from public.ncm_itens;
  delete from public.ncm_arvore;
  insert into public.ncm_arvore (codigo, descricao)
    select k, v from jsonb_each_text(d->'arvore') as e(k, v);
  insert into public.ncm_itens (ncm, tec, aplicada, ipi, dados)
    select k, nullif(v->>'t','')::numeric, nullif(v->>'a','')::numeric, v->>'i', v from jsonb_each(d->'itens') as e(k, v);
  insert into public.comex_fontes (id, gerado, fontes, carregado_em) values ('atual', d->>'gerado', d->'fontes', now())
    on conflict (id) do update set gerado = excluded.gerado, fontes = excluded.fontes, carregado_em = excluded.carregado_em;
  get diagnostics n_it = row_count;
  select count(*) into n_arv from public.ncm_arvore;
  select count(*) into n_it from public.ncm_itens;
  return format('%s descrições, %s NCMs, base de %s', n_arv, n_it, d->>'gerado');
end $$;
revoke all on function privado.comex_carregar(text) from public, anon, authenticated;
