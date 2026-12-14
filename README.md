# Empresa de especialistas

App da equipe de especialistas (finanças, controladoria, fiscal, comex, custos, jurídico e outras áreas): apresentação, recepção, abas de especialistas, módulos e calculadora de importação com NCM, TEC, listas Gecex e TIPI.

- **Página:** https://cesartrebil.github.io/empresa-especialistas/
- **No Claude** (com respostas dos especialistas): https://claude.ai/artifact/X7CfXBf4qaxJYAnXJ25gwp

## Onde fica cada coisa
| O quê | Onde |
|---|---|
| Código do app | `index.html` (este repositório, publicado pelo GitHub Pages) |
| Base de comex | Supabase: `ncm_arvore`, `ncm_itens`, `comex_fontes` (lida por `rpc/comex_base`) |
| Painel de cotações e notícias | Supabase: `app_painel` |
| Estrutura do banco | `supabase/migrations/` |
| Scripts | `scripts/tabelas-comex.py` (monta a base a partir das tabelas oficiais), `scripts/painel-mercado.py` (coleta o painel) |

O banco só aceita leitura pela chave pública (RLS); a gravação é feita pelo dono do projeto.

## Atualizar a base de comex (resolução Gecex nova, TIPI nova)
1. Baixe as tabelas oficiais e rode `python3 scripts/tabelas-comex.py --ncm ... --tec ... --tipi ...` (gera `dados-comex.json`).
2. Commit e push.
3. No Supabase: `select privado.comex_carregar();` (`supabase/carregar-comex.sql`).

O `dados-comex.json` fica no repositório porque a versão do claude.ai não consegue ler bancos externos: lá o app usa o arquivo.

## Painel
Uma tarefa agendada roda `scripts/painel-mercado.py --sql` nos dias úteis, de hora em hora, e grava em `app_painel` e no banco do app no claude.ai.

## Respostas dos especialistas
Usam o Claude: só funcionam com o app aberto no claude.ai.

Valores e manchetes são informativos, com atraso; não são recomendação de investimento.
